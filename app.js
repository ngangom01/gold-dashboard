'use strict';
const OZ = 31.1034768, SAN = 2.915953;

/* ---------- market definitions ---------- */
const MARKETS = [
  { id:'SHA', city:'Shanghai', venue:'Shanghai Gold Exchange · Au99.99', ccy:'CNY', tz:'Asia/Shanghai',
    sessions:[{d:[1,2,3,4,5],s:'09:00',e:'15:30'},{d:[1,2,3,4,5],s:'20:00',e:'02:30'}], hoursTxt:'09:00–15:30 · 20:00–02:30 CST',
    def:{localPrem:0.5, duty:0, vat:0, premSmall:4, prem10:2.5, prem20:2, sellDisc:1}},
  { id:'BOM', city:'Mumbai', venue:'MCX / IBJA · 999 fine', ccy:'INR', tz:'Asia/Kolkata',
    sessions:[{d:[1,2,3,4,5],s:'09:00',e:'23:30'}], hoursTxt:'09:00–23:30 IST',
    def:{localPrem:0, duty:15, vat:3, premSmall:2, prem10:1, prem20:0.8, sellDisc:2}},
  { id:'FRA', city:'Frankfurt', venue:'Börse Frankfurt · Xetra-Gold', ccy:'EUR', tz:'Europe/Berlin',
    sessions:[{d:[1,2,3,4,5],s:'08:00',e:'22:00'}], hoursTxt:'08:00–22:00 CET',
    def:{localPrem:0, duty:0, vat:0, premSmall:8, prem10:4.5, prem20:3.5, sellDisc:1.5}},
  { id:'LON', city:'London', venue:'LBMA OTC · fixes 10:30 & 15:00', ccy:'GBP', tz:'Europe/London',
    sessions:[{d:[1,2,3,4,5],s:'08:00',e:'17:00'}], hoursTxt:'08:00–17:00 GMT',
    def:{localPrem:0, duty:0, vat:0, premSmall:8, prem10:5, prem20:4, sellDisc:1.5}},
  { id:'NYC', city:'New York', venue:'COMEX (CME Globex)', ccy:'USD', tz:'America/New_York',
    sessions:[{d:[0,1,2,3,4],s:'18:00',e:'17:00'}], hoursTxt:'Sun–Fri 18:00–17:00 ET',
    def:{localPrem:0, duty:0, vat:0, premSmall:8, prem10:5, prem20:4, sellDisc:1}},
];
const FIELDS = [['localPrem','Local premium'],['duty','Import duty'],['vat','VAT / GST on buy'],['premSmall','Dealer prem. San'],['prem10','Dealer prem. 10 g'],['prem20','Dealer prem. 20 g'],['sellDisc','Buy-back discount']];
const PRODUCTS = [['1 San','2.916 g',SAN],['10 g bar','',10],['20 g bar','',20]];

/* ---------- state ---------- */
const S = {
  spot:null, spotSrc:'', spotTs:null, prevSpot:null,
  fx:{EUR:null, INR:null, CNY:null, GBP:null, USD:1}, fxSrc:'',
  changePct:null, latest:null, hist:null,
  ccy: load('ccy','LOCAL'), range: load('range','1D'), chartCcy: load('chartCcy','EUR'), chartUnit: +load('chartUnit','1'), theme: load('theme','gold'), lang: load('lang','en'),
  cfg: Object.assign({}, ...MARKETS.map(m=>({[m.id]:Object.assign({},m.def,(load('cfg',{})||{})[m.id]||{})}))),
  errors:{},
};
function load(k,d){try{const v=localStorage.getItem('aurum.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}}
function save(k,v){try{localStorage.setItem('aurum.'+k,JSON.stringify(v))}catch(e){}}
if(![1,10,2.915953].includes(S.chartUnit)){ S.chartUnit=S.chartUnit<5&&S.chartUnit>1?2.915953:1; save('chartUnit',S.chartUnit); }
const primary=()=>S.ccy==='LOCAL'?'EUR':S.ccy;
const LOC=()=>S.lang==='de'?'de-DE':[];
S.cfgUpdated=load('cfgUpdated',0);
function applyCfg(cfg,updated){ MARKETS.forEach(m=>{ if(cfg&&cfg[m.id]) S.cfg[m.id]=Object.assign({},m.def,cfg[m.id]); }); S.cfgUpdated=updated; save('cfg',S.cfg); save('cfgUpdated',updated); }
function cfgChanged(){ S.cfgUpdated=Date.now(); save('cfg',S.cfg); save('cfgUpdated',S.cfgUpdated); if(typeof syncSoon==='function') syncSoon(); }
const dpOf=(v,c)=>c==='INR'&&Math.abs(v)>=1000?0:2;

/* ---------- formatting ---------- */
const SYM={USD:'$',EUR:'€',INR:'₹',CNY:'¥',GBP:'£'};
const fmtCache={};
function fmt(v,ccy,dp){
  if(v==null||!isFinite(v)) return '—';
  if(dp==null) dp = Math.abs(v)>=100000?0:2;
  const key=ccy+dp+S.lang;
  if(!fmtCache[key]) fmtCache[key]=new Intl.NumberFormat(ccy==='INR'?'en-IN':S.lang==='de'?'de-DE':ccy==='USD'?'en-US':'en-GB',{style:'currency',currency:ccy,minimumFractionDigits:dp,maximumFractionDigits:dp});
  return fmtCache[key].format(v).replace('CN¥','¥');
}
const pct=(v,dp=2)=>{ const t=(v>0?'+':'')+v.toFixed(dp); return S.lang==='de'?t.replace('.',',')+' %':t+'%'; };
const $=id=>document.getElementById(id);

/* ---------- conversion ---------- */
const rate = c => c==='USD'?1:S.fx[c];             // units of c per 1 USD
const conv = (amount, from, to) => (rate(from)&&rate(to)) ? amount/rate(from)*rate(to) : null;
const usdPerGram = () => S.spot ? S.spot/OZ : null;

function marketPrices(m){
  const c=S.cfg[m.id], fx=rate(m.ccy), g=usdPerGram();
  if(!fx||!g) return null;
  const ref = g*fx*(1+c.localPrem/100)*(1+c.duty/100);
  const prem = w => w<=5?c.premSmall:(w<=10?c.prem10:c.prem20);
  return { ref, rows: PRODUCTS.map(([n,sub,w])=>({n,sub,w,
      buy: ref*w*(1+prem(w)/100)*(1+c.vat/100),
      sell: ref*w*(1-c.sellDisc/100)})) };
}

/* ---------- market hours ---------- */
const dtfCache={};
function parts(tz,date){
  if(!dtfCache[tz]) dtfCache[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const p={}; for(const x of dtfCache[tz].formatToParts(date)) p[x.type]=x.value;
  return { wd:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday), min:(+p.hour%24)*60+(+p.minute), hm:`${p.hour}:${p.minute}` };
}
const toMin = s => { const [h,m]=s.split(':').map(Number); return h*60+m; };
function isOpen(m,date){
  const {wd,min}=parts(m.tz,date);
  return m.sessions.some(se=>{
    const s=toMin(se.s), e=toMin(se.e);
    if(e>s) return se.d.includes(wd) && min>=s && min<e;
    return (se.d.includes(wd) && min>=s) || (se.d.includes((wd+6)%7) && min<e);
  });
}
function nextChange(m,now){
  const open=isOpen(m,now); let t=new Date(Math.ceil(now.getTime()/300000)*300000);
  for(let i=0;i<4*288;i++,t=new Date(t.getTime()+300000)) if(isOpen(m,t)!==open) return t;
  return null;
}
function dur(ms){const m=Math.round(ms/60000);if(m<60)return m+'m';const h=Math.floor(m/60);if(h<48)return h+'h '+String(m%60).padStart(2,'0')+'m';return Math.floor(h/24)+'d '+(h%24)+'h'}

/* ---------- data fetching ---------- */
async function getJSON(url,ms=9000){
  const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),ms);
  try{ const r=await fetch(url,{signal:ctl.signal,cache:'no-store'}); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); }
  finally{ clearTimeout(t); }
}
async function fetchSpot(){
  const tries=[
    ['gold-api.com', async()=>{const j=await getJSON('https://api.gold-api.com/price/XAU'); return +j.price;}],
    ['Coinbase', async()=>{const j=await getJSON('https://api.coinbase.com/v2/exchange-rates?currency=XAU'); return +j.data.rates.USD;}],
    ['site feed', async()=>{const j=await getJSON('data/latest.json?t='+Date.now()); S.latest=j; return +j.xau;}],
  ];
  for(const [src,fn] of tries){
    try{ const v=await fn(); if(v>100){ S.prevSpot=S.spot; S.spot=v; S.spotSrc=src; S.spotTs=new Date(); delete S.errors.spot; save('quote',{spot:v,src,ts:Date.now()}); return true; } }
    catch(e){ S.errors['spot:'+src]=e.message; }
  }
  S.errors.spot='All gold price sources failed'; return false;
}
async function fetchFX(){
  try{
    const j=await getJSON('https://api.coinbase.com/v2/exchange-rates?currency=USD'); const r=j.data.rates;
    ['EUR','INR','CNY','GBP'].forEach(c=>S.fx[c]=+r[c]); S.fxSrc='Coinbase'; delete S.errors.fx; save('fxq',{fx:{EUR:S.fx.EUR,INR:S.fx.INR,CNY:S.fx.CNY,GBP:S.fx.GBP},src:'Coinbase',ts:Date.now()}); return;
  }catch(e){ S.errors['fx:coinbase']=e.message; }
  try{
    const j=S.latest||await getJSON('data/latest.json?t='+Date.now());
    if(j.eurusd){ S.fx.EUR=1/j.eurusd; S.fx.INR=j.usdinr; S.fx.CNY=j.usdcny; S.fx.GBP=1/j.gbpusd; S.fxSrc='Yahoo (15 min)'; return; }
  }catch(e){ S.errors['fx:site']=e.message; }
  try{
    const j=await getJSON('https://open.er-api.com/v6/latest/USD');
    ['EUR','INR','CNY','GBP'].forEach(c=>S.fx[c]=+j.rates[c]); S.fxSrc='open.er-api (daily)';
  }catch(e){ S.errors.fx='All FX sources failed'; }
}
async function fetchLatest(){
  try{ S.latest=await getJSON('data/latest.json?t='+Date.now());
    const cur=S.latest.xauFut||S.latest.xau; if(cur&&S.latest.xauPrevClose) S.changePct=(cur/S.latest.xauPrevClose-1)*100;
  }catch(e){ S.errors.latest='Site feed not available yet'; }
}
async function fetchCB(){
  try{ S.cb=await getJSON('data/commerzbank.json?t='+Date.now()); }catch(e){ S.cb=null; }
  renderCB();
}
async function fetchHistory(){
  try{ S.hist=await getJSON('data/history.json?t='+Date.now(),15000); delete S.errors.hist;
    if(S.changePct==null){ const d=S.hist.ranges['1D']; if(d&&d.xau.length>1) S.changePct=(d.xau.at(-1)/d.xau[0]-1)*100; }
  }catch(e){ S.errors.hist='History not available yet: '+e.message; }
  drawChart(); renderReactor(0); renderPortfolio();
}

/* ---------- render: hero / fx ---------- */
function setFlash(el,dir){ if(!dir) return; el.classList.remove('flash-up','flash-down'); void el.offsetWidth; el.classList.add(dir>0?'flash-up':'flash-down'); }
function dayInfo(c){ // today's change, high, low per ounce in currency c, using spot only
  const d=S.latest&&S.latest.day, cur=S.spot?conv(S.spot,'USD',c):null;
  if(!d||!d.prevClose||cur==null) return {chg:S.changePct, hi:null, lo:null};
  const hi=Math.max(cur, d.hi?d.hi[c]:cur), lo=Math.min(cur, d.lo?d.lo[c]:cur);
  return {chg:(cur/d.prevClose[c]-1)*100, abs:cur-d.prevClose[c], hi, lo};
}
function chgHTML(el,c){
  const p=dayInfo(c).chg;
  if(p==null){ el.textContent=''; return; } el.className='chg num '+(p>0.005?'up':p<-0.005?'down':'flat');
  el.textContent=(p>0?'▲ ':p<0?'▼ ':'')+pct(p)+' today';
}
function renderHero(){
  const g=usdPerGram(); if(!g) return;
  const P=primary(), dir=S.prevSpot?Math.sign(S.spot-S.prevSpot):0;
  document.querySelectorAll('.trio .cur').forEach(el=>{ const on=el.dataset.c===P; el.classList.toggle('primary',on); el.style.order=on?-1:0; });
  [['USD','hUSD','hChgUSD'],['EUR','hEUR','hChgEUR'],['INR','hINR','hChgINR']].forEach(([c,v,ch])=>{
    const val=conv(g,'USD',c); $(v).textContent=fmt(val,c); setFlash($(v).parentElement,dir); chgHTML($(ch),c);
  });
  const alt=P==='EUR'?'INR':'EUR';
  $('hOz').textContent=fmt(conv(S.spot,'USD',P),P,P==='INR'?0:2)+' · '+fmt(conv(S.spot,'USD',P==='USD'?'EUR':'USD'),P==='USD'?'EUR':'USD');
  $('h10').textContent=fmt(conv(g*10,'USD',P),P,P==='INR'?0:2)+' · '+fmt(conv(g*10,'USD',alt),alt,alt==='INR'?0:2);
  { const di=dayInfo(P); $('hHL').textContent=di.hi?fmt(di.hi/OZ,P,P==='INR'?0:2)+' / '+fmt(di.lo/OZ,P,P==='INR'?0:2):'—'; }
  $('hSrc').textContent=S.spotSrc; $('hTime').textContent=S.spotTs.toLocaleTimeString(LOC(), {hour:'2-digit',minute:'2-digit',second:'2-digit'});
  const san=g*SAN;
  $('sanMain').textContent=fmt(conv(san,'USD',P),P,P==='INR'?0:2);
  $('sanUSD').textContent=fmt(san,'USD'); $('sanEUR').textContent=fmt(conv(san,'USD','EUR'),'EUR'); $('sanINR').textContent=fmt(conv(san,'USD','INR'),'INR');
  renderCalc(); renderReactor(dir);
}
/* ---------- JARVIS reactor ---------- */
function polar(r,deg){ const a=(deg-90)*Math.PI/180; return [130+r*Math.cos(a),130+r*Math.sin(a)]; }
function arc(r,a0,a1){ const [x0,y0]=polar(r,a0),[x1,y1]=polar(r,a1); return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; }
function dayRange(){
  const d=S.hist&&S.hist.ranges&&S.hist.ranges['1D']; let lo=S.spot, hi=S.spot;
  if(d&&d.xau.length){ lo=Math.min(lo,...d.xau); hi=Math.max(hi,...d.xau); }
  return {lo,hi,f:hi>lo?(S.spot-lo)/(hi-lo):.5};
}
function renderReactor(dir){
  const el=$('reactor'); if(!el||S.theme!=='jarvis'||!S.spot) return;
  const P=primary(), g=usdPerGram(), v=conv(g,'USD',P), di=dayInfo(P), ch=di.chg, now=new Date();
  const col=ch==null?'#7fe6ff':ch>=0?'var(--up)':'var(--down)';
  let {lo,hi,f}=dayRange(); if(di.hi){ lo=conv(di.lo,P,'USD'); hi=conv(di.hi,P,'USD'); f=hi>lo?(S.spot-lo)/(hi-lo):.5; }
  const segs=MARKETS.map((m,i)=>{ const a0=i*72+4, a1=a0+64, open=isOpen(m,now), [lx,ly]=polar(77,a0+32);
    return `<path d="${arc(90,a0,a1)}" stroke="${open?'#5fe3ff':'rgba(127,230,255,.18)'}" stroke-width="7" fill="none" ${open?'class="glow"':''}/>
      <text x="${lx.toFixed(1)}" y="${(ly+3).toFixed(1)}" text-anchor="middle" font-size="9" font-family="Rajdhani,Inter,sans-serif" font-weight="700" letter-spacing="1" fill="${open?'#bff3ff':'#4a6a7a'}">${m.id}</text>`; }).join('');
  const gEnd=135+270*Math.max(0.001,Math.min(1,f)), [mx,my]=polar(62,gEnd);
  const ticks=Array.from({length:72},(_,i)=>{const [x0,y0]=polar(118,i*5),[x1,y1]=polar(i%6?114:110,i*5);return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"/>`}).join('');
  el.innerHTML=`<svg viewBox="0 0 260 260" role="img" aria-label="Live gold price ${fmt(v,P)} per gram">
    <circle cx="130" cy="130" r="124" fill="none" stroke="rgba(127,230,255,.25)" stroke-width="1"/>
    <g class="spin" stroke="rgba(127,230,255,.55)" stroke-width="1">${ticks}</g>
    <g class="spin2"><circle cx="130" cy="130" r="103" fill="none" stroke="#1fc4ef" stroke-width="2" stroke-dasharray="46 10 6 10" class="glow" opacity=".85"/></g>
    ${segs}
    <path d="${arc(62,135,405)}" stroke="rgba(127,230,255,.14)" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="${arc(62,135,gEnd)}" stroke="${col}" stroke-width="5" fill="none" stroke-linecap="round" style="filter:drop-shadow(0 0 5px ${ch!=null&&ch<0?'rgba(229,120,111,.9)':'rgba(108,196,151,.9)'})"/>
    <circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="4.5" fill="#e9fbff" class="glow"/>
    <g class="spin3"><path d="${arc(52,0,50)}" stroke="#7fe6ff" stroke-width="1.5" fill="none" opacity=".7"/><path d="${arc(52,180,230)}" stroke="#7fe6ff" stroke-width="1.5" fill="none" opacity=".7"/></g>
    <circle class="pulse" cx="130" cy="130" r="48" fill="none" stroke="#1fc4ef" stroke-width="1.5"/>
    ${dir?`<circle class="ping" cx="130" cy="130" r="54" fill="none" stroke="${dir>0?'var(--up)':'var(--down)'}" stroke-width="3"/>`:''}
    <text x="130" y="110" text-anchor="middle" font-size="9" font-family="Rajdhani,Inter,sans-serif" letter-spacing="3" fill="#79a2b4">24K · PER GRAM</text>
    <text x="130" y="138" text-anchor="middle" font-size="${P==='INR'?24:28}" font-family="Rajdhani,Inter,sans-serif" font-weight="700" fill="#e9fbff" style="filter:drop-shadow(0 0 8px rgba(31,196,239,.8))">${fmt(v,P)}</text>
    <text x="130" y="158" text-anchor="middle" font-size="12" font-family="Rajdhani,Inter,sans-serif" font-weight="700" fill="${col}">${ch==null?'':(ch>=0?'▲ ':'▼ ')+pct(ch)}</text>
    <text x="130" y="184" text-anchor="middle" font-size="8" font-family="Rajdhani,Inter,sans-serif" letter-spacing="1.5" fill="#79a2b4">L ${fmt(conv(lo/OZ,'USD',P),P,0)} · H ${fmt(conv(hi/OZ,'USD',P),P,0)}</text>
  </svg>`;
}
function renderCalc(){
  const g=usdPerGram(); if(!g) return;
  const grams=(num($('calcQty').value)||0)*(+$('calcUnit').value);
  const usd=grams*g, P=primary(), order=[P,...['INR','EUR','USD'].filter(c=>c!==P)];
  $('calcOut').textContent=order.map(c=>fmt(conv(usd,'USD',c),c,c==='INR'?0:2)).join(' · ');
}
function renderFX(){
  const f=S.fx; if(!f.EUR) return;
  const items=[['EUR/USD',1/f.EUR,4],['USD/INR',f.INR,2],['EUR/INR',f.INR/f.EUR,2],['USD/CNY',f.CNY,4],['GBP/USD',1/f.GBP,4],['EUR/GBP',f.GBP/f.EUR,4]];
  $('fxStrip').innerHTML=items.map(([p,v,d])=>`<div class="card"><div class="pair">${p}</div><div class="rate num">${v.toFixed(d)}</div></div>`).join('');
}

/* ---------- render: sessions timeline ---------- */
function renderTimeline(){
  const now=new Date(); const start=new Date(now); start.setHours(0,0,0,0);
  const SL=96, step=86400000/SL;
  const nowPos=(now-start)/864000;
  let html='';
  for(const m of MARKETS){
    let segs='', runStart=null;
    for(let i=0;i<=SL;i++){
      const o = i<SL && isOpen(m,new Date(start.getTime()+i*step+60000));
      if(o&&runStart==null) runStart=i;
      if(!o&&runStart!=null){ segs+=`<i style="left:${runStart/SL*100}%;width:${(i-runStart)/SL*100}%"></i>`; runStart=null; }
    }
    const open=isOpen(m,now), nc=nextChange(m,now);
    html+=`<div class="tl-row"><div class="tl-name">${m.city}<small>${parts(m.tz,now).hm} local</small></div>
      <div class="bar">${segs}<span class="now" style="left:${nowPos}%"></span></div>
      <div class="tl-st"><span class="badge ${open?'open':'closed'}">${open?'Open':'Closed'}</span><br>${nc?(open?'closes in ':'opens in ')+dur(nc-now):''}</div></div>`;
  }
  html+=`<div class="tl-axis"><div></div><div><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div><div></div></div>`;
  $('timeline').innerHTML=html;
  $('tlNote').textContent='Today in your time zone ('+Intl.DateTimeFormat().resolvedOptions().timeZone+')';
}
const anyOpen=()=>MARKETS.some(m=>isOpen(m,new Date()));

/* ---------- render: markets ---------- */
function dispCcy(m){ return S.ccy==='LOCAL'?m.ccy:S.ccy; }
function second(m,v){ // secondary line: euro equivalent (or local if showing EUR)
  const d=dispCcy(m);
  if(d!=='EUR') return '≈ '+fmt(conv(v,m.ccy,'EUR'),'EUR');
  return m.ccy!=='EUR' ? fmt(v,m.ccy) : '≈ '+fmt(conv(v,'EUR','INR'),'INR',0);
}
function renderMarkets(){
  const now=new Date();
  $('markets').innerHTML=MARKETS.map(m=>{
    const p=marketPrices(m); const d=dispCcy(m); const open=isOpen(m,now); const nc=nextChange(m,now);
    if(!p) return `<div class="card"><h3>${m.city}</h3><p class="note">Waiting for prices…</p></div>`;
    const c=S.cfg[m.id];
    const rows=p.rows.map(r=>`<tr><td><div class="m">${r.n}</div><div class="s">${r.sub||r.w+' g'}</div></td>
      <td><div class="m num">${fmt(conv(r.buy,m.ccy,d),d)}</div><div class="s num">${second(m,r.buy)}</div></td>
      <td><div class="m num">${fmt(conv(r.sell,m.ccy,d),d)}</div><div class="s num">${second(m,r.sell)}</div></td></tr>`).join('');
    const spread=(p.rows[1].buy/p.rows[1].sell-1)*100;
    const taxes=[c.duty?`duty ${c.duty}%`:'',c.vat?`${m.id==='BOM'?'GST':'VAT'} ${c.vat}%`:'',c.localPrem?`local prem. ${c.localPrem}%`:''].filter(Boolean).join(' · ')||'VAT-free investment gold';
    return `<article class="card" id="mk-${m.id}">
      <div class="mk-head"><div><h3>${m.city}</h3><div class="meta">${m.venue}</div><div class="meta">${parts(m.tz,now).hm} local · ${m.hoursTxt}</div></div>
        <span class="badge ${open?'open':'closed'}">${open?'Open':'Closed'}</span></div>
      <div class="mk-ref"><span class="v num">${fmt(conv(p.ref,m.ccy,d),d)}</span><span class="u">/ g reference</span>
        <span class="eq num">${second(m,p.ref)} · ${taxes}</span></div>
      <table class="px"><thead><tr><th>Product</th><th>Buy</th><th>Sell</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="mk-foot"><span>10 g buy/sell spread ${spread.toFixed(1)}%</span><span>${nc?(open?'Closes in ':'Opens in ')+dur(nc-now):''}</span></div>
    </article>`;
  }).join('');
}
function renderCompare(){
  const rows=MARKETS.map(m=>{const p=marketPrices(m); return p&&{m, eur:conv(p.rows[1].buy,m.ccy,'EUR'), inr:conv(p.rows[1].buy,m.ccy,'INR')};}).filter(Boolean);
  if(!rows.length) return;
  rows.sort((a,b)=>a.eur-b.eur);
  const P=primary(), alt=P==='EUR'?'INR':'EUR';
  const max=rows.at(-1).eur, min=rows[0].eur, floor=min*0.9;
  $('cmpNote').textContent='Buy price in '+P+(P!=='EUR'?', with euro equivalent':', with rupee equivalent');
  $('compare').innerHTML=rows.map((r,i)=>{ const pv=conv(r.eur,'EUR',P), av=conv(r.eur,'EUR',alt);
    return `<div class="cmp-row ${i===0?'best':''}"><div>${r.m.city}${i===0?'<span class="tag">Best</span>':''}</div>
    <div><div class="cmp-bar" style="width:${Math.max(4,(r.eur-floor)/(max-floor)*100)}%"></div></div>
    <div class="cmp-v num">${fmt(pv,P,P==='INR'?0:2)}<small>${i===0?'lowest · ':'+'+((r.eur/min-1)*100).toFixed(1)+'% · '}${fmt(av,alt,alt==='INR'?0:2)}</small></div></div>`; }).join('');
}

/* ---------- commerzbank ---------- */
const CB_ORDER=['1 g','5 g','10 g','20 g','1 oz','50 g','100 g','250 g','500 g','1000 g'];
const CB_W={'1 g':1,'5 g':5,'10 g':10,'20 g':20,'1 oz':OZ,'50 g':50,'100 g':100,'250 g':250,'500 g':500,'1000 g':1000};
function cbPrem(e,k){ const b=e.bars[k]; if(!b||!e.spotEurG) return null; const v=e.spotEurG*CB_W[k]; return {buy:(b[1]/v-1)*100, sell:(b[0]/v-1)*100}; }
function cbAverages(list){
  const keys=['10 g','20 g','1 g','5 g'], avg={};
  for(const k of keys){ const ps=list.map(e=>cbPrem(e,k)).filter(Boolean); if(ps.length) avg[k]={buy:ps.reduce((a,p)=>a+p.buy,0)/ps.length, sell:ps.reduce((a,p)=>a+p.sell,0)/ps.length, n:ps.length}; }
  return avg;
}
function renderCB(){
  const el=$('cb'); const list=(S.cb||[]).filter(e=>e.bars);
  if(!list.length){ $('cbMeta').textContent='No Commerzbank list collected yet'; return; }
  const e=list.at(-1), c=S.cfg.FRA, sp=e.spotEurG;
  const when=new Date(e.stand).toLocaleString(LOC(), {weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  $('cbMeta').textContent=`${list.length} list${list.length>1?'s':''} collected · latest ${when}`;
  const fp=w=>w<=5?c.premSmall:(w<=10?c.prem10:c.prem20);
  let rows='';
  for(const k of CB_ORDER){ const b=e.bars[k]; if(!b) continue; const p=cbPrem(e,k), w=CB_W[k];
    let model='';
    if(sp&&(k==='10 g'||k==='20 g')){ const mb=sp*w*(1+fp(w)/100)*(1+c.vat/100), ms=sp*w*(1-c.sellDisc/100);
      model=`<div class="s">Dashboard ${fmt(mb,'EUR')} (${pct((mb/b[1]-1)*100,1)}) / ${fmt(ms,'EUR')} (${pct((ms/b[0]-1)*100,1)})</div>`; }
    rows+=`<tr><td>${k==='1000 g'?'1 kg':k}</td><td class="num">${fmt(b[1],'EUR')}${model}</td><td class="num">${fmt(b[0],'EUR')}</td>
      <td class="num">${p?`<div>${pct(p.buy,1)}</div><div class="s">${pct(p.sell,1)}</div>`:'—'}</td></tr>`; }
  const recent=list.slice(-14).reverse(); const avg=cbAverages(list.slice(-14));
  const cell=(e,k)=>{const p=cbPrem(e,k); return p?`<div>${pct(p.buy,1)}</div><div class="s">${pct(p.sell,1)}</div>`:'—';};
  const pat=recent.map(x=>`<tr><td>${new Date(x.stand).toLocaleDateString(LOC(), {weekday:'short',day:'numeric',month:'short'})}<div class="s">${x.spotEurG?fmt(x.spotEurG,'EUR')+'/g spot':''}</div></td><td class="num">${cell(x,'10 g')}</td><td class="num">${cell(x,'20 g')}</td><td class="num">${cell(x,'1 g')}</td></tr>`).join('');
  const a=k=>avg[k]?`<div>${pct(avg[k].buy,1)}</div><div class="s">${pct(avg[k].sell,1)}</div>`:'—';
  // buy signal: latest premium vs the average of the previous 14 lists
  const prevL=list.slice(-15,-1), sigRow=k=>{ const now=cbPrem(e,k), ps=prevL.map(x=>cbPrem(x,k)).filter(Boolean); if(!now||ps.length<3) return '';
    const ab=ps.reduce((a,p)=>a+p.buy,0)/ps.length, as=ps.reduce((a,p)=>a+p.sell,0)/ps.length, db=now.buy-ab, ds=now.sell-as;
    const v=db<-0.3?['up','Cheaper than usual']:db>0.3?['down','Dearer than usual']:['','About usual'];
    return `<div class="sig"><div class="sig-k">${k}</div><div><b class="${v[0]}">${v[1]}</b><div class="s num">Buy ${pct(now.buy,1)} vs ${pct(ab,1)} average (${db>=0?'+':''}${db.toFixed(2)} pts) · buy-back ${pct(now.sell,1)} vs ${pct(as,1)} (${ds>=0?'+':''}${ds.toFixed(2)} pts)</div></div></div>`; };
  const sigHTML=prevL.length>=3?`<div class="sigbox"><div class="eyebrow">Buy signal · Commerzbank vs its last ${prevL.length} lists</div>${sigRow('10 g')}${sigRow('20 g')}${sigRow('1 oz')}<p class="note">Green means Commerzbank's markup over spot is lower than usual right now. It says nothing about where the gold price itself will go.</p></div>`:'';
  el.innerHTML=sigHTML+`<p class="note" style="margin-top:0">"You buy" is Commerzbank's Verkauf (bank sells), "You sell" is its Ankauf (bank buys back). Premiums are measured against the dashboard's spot price at the moment Commerzbank set its list${sp?` (${fmt(sp,'EUR')}/g)`:''}.</p>
    <table class="cb"><thead><tr><th>Bar</th><th>You buy</th><th>You sell</th><th>vs spot</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="cb-h">Pattern over time</div><p class="note" style="margin-top:0">Top: premium over spot when you buy. Below: discount when you sell back.</p>
    <table class="cb"><thead><tr><th>List</th><th>10 g</th><th>20 g</th><th>1 g</th></tr></thead><tbody>${pat}
      <tr class="avg"><td>Average${list.length>1?` (${Math.min(list.length,14)})`:''}</td><td class="num">${a('10 g')}</td><td class="num">${a('20 g')}</td><td class="num">${a('1 g')}</td></tr></tbody></table>
    <div class="cb-actions"><button class="btn ghost" id="cbApply">Use these averages for Frankfurt</button><span class="note" id="cbApplied" style="margin:0"></span></div>`;
  $('cbApply').onclick=()=>{
    if(!avg['10 g']||!avg['20 g']) return;
    const f=S.cfg.FRA; f.prem10=+avg['10 g'].buy.toFixed(2); f.prem20=+avg['20 g'].buy.toFixed(2);
    f.sellDisc=+(-(avg['10 g'].sell+avg['20 g'].sell)/2).toFixed(2);
    if(avg['1 g']&&avg['5 g']){ const t=(SAN-1)/4; f.premSmall=+(avg['1 g'].buy+(avg['5 g'].buy-avg['1 g'].buy)*t).toFixed(2); }
    cfgChanged();
    renderAll(); $('cbApplied').textContent=`Frankfurt now: 10 g +${f.prem10}%, 20 g +${f.prem20}%, San +${f.premSmall}%, buy-back −${f.sellDisc}%. Reset under ⚙ any time.`;
  };
}

/* ---------- chart ---------- */
let chart;
function seriesFor(){
  const R=S.hist&&S.hist.ranges&&S.hist.ranges[S.range]; if(!R) return null;
  const c=S.chartCcy, u=S.chartUnit;
  const y=R.xau.map((x,i)=>{
    let v=x/OZ*u; // USD
    if(c==='EUR') v=v*R.eurusd[i]**-1; else if(c==='INR') v=v*R.usdinr[i];
    return v;
  });
  return {t:R.t.map(s=>s*1000), y};
}
function tickFmt(ms){
  const d=new Date(ms);
  if(S.range==='1D') return d.toLocaleTimeString(LOC(), {hour:'2-digit',minute:'2-digit'});
  if(S.range==='1W') return d.toLocaleDateString(LOC(), {weekday:'short',day:'numeric'});
  if(S.range==='1M') return d.toLocaleDateString(LOC(), {day:'numeric',month:'short'});
  if(S.range==='1Y') return d.toLocaleDateString(LOC(), {month:'short',year:'2-digit'});
  return d.toLocaleDateString(LOC(), {year:'numeric'});
}
function drawChart(){
  const s=seriesFor();
  if(S.hist) $('histMeta').textContent='Data as of '+new Date(S.hist.generated).toLocaleString(LOC(), {dateStyle:'medium',timeStyle:'short'});
  if(!s||!window.Chart){ $('histMeta').textContent=S.hist?'Not enough data for this range yet. It builds up every 15 minutes.':'History appears after the first data run'; if(chart){chart.destroy();chart=null;} return; }
  const c=S.chartCcy, dp=c==='INR'?0:2, unitLbl=S.chartUnit===1?'1 g':S.chartUnit===10?'10 g':'1 San';
  const first=s.y[0], last=s.y.at(-1), hi=Math.max(...s.y), lo=Math.min(...s.y), ch=(last/first-1)*100;
  $('stLast').textContent=fmt(last,c,dp); $('stHigh').textContent=fmt(hi,c,dp); $('stLow').textContent=fmt(lo,c,dp);
  $('stChg').innerHTML=`<span style="color:var(${ch>=0?'--up':'--down'})">${ch>=0?'▲':'▼'} ${pct(ch)}</span>`;
  $('stRng').textContent=fmt(hi-lo,c,dp);
  const data=s.t.map((t,i)=>({x:t,y:s.y[i]}));
  const ctx=$('chart').getContext('2d');
  const cs=getComputedStyle(document.body), V=n=>cs.getPropertyValue(n).trim(), A=V('--acc-rgb'), J=S.theme==='jarvis';
  const grad=ctx.createLinearGradient(0,0,0,360); grad.addColorStop(0,`rgba(${A},${J?.32:.28})`); grad.addColorStop(1,`rgba(${A},0)`);
  const cfg={type:'line',data:{datasets:[{data,borderColor:V('--gold2'),backgroundColor:grad,fill:true,borderWidth:2,pointRadius:0,pointHoverRadius:5,pointHoverBackgroundColor:V('--gold2'),pointHoverBorderColor:V('--bg'),pointHoverBorderWidth:2,tension:.15}]},
    options:{responsive:true,maintainAspectRatio:false,animation:{duration:400},parsing:false,normalized:true,
      interaction:{mode:'index',intersect:false},
      plugins:{legend:{display:false},tooltip:{backgroundColor:V('--tip'),borderColor:`rgba(${A},.45)`,borderWidth:1,titleColor:V('--muted'),bodyColor:V('--text'),bodyFont:{family:J?'Rajdhani':'Manrope',weight:'700',size:14},padding:10,displayColors:false,
        callbacks:{title:it=>new Date(it[0].parsed.x).toLocaleString(LOC(), ['1Y','5Y','10Y'].includes(S.range)?{dateStyle:'medium'}:{dateStyle:'medium',timeStyle:'short'}),label:it=>fmt(it.parsed.y,c,dp)+' / '+unitLbl}}},
      scales:{x:{type:'linear',min:s.t[0],max:s.t.at(-1),grid:{display:false},border:{color:`rgba(${A},.25)`},ticks:{color:V('--faint'),maxTicksLimit:6,callback:v=>tickFmt(v),font:{size:11}}},
              y:{position:'right',grid:{color:J?`rgba(${A},.10)`:V('--grid')},border:{display:false},ticks:{color:V('--faint'),maxTicksLimit:6,font:{size:11},callback:v=>fmt(v,c,c==='INR'||v>=1000?0:2)}}}},
    plugins:[{id:'glow',beforeDatasetDraw(ch){ if(S.theme!=='jarvis') return; ch.ctx.save(); ch.ctx.shadowColor=`rgba(${A},.9)`; ch.ctx.shadowBlur=12; },afterDatasetDraw(ch){ if(S.theme==='jarvis') ch.ctx.restore(); }},{id:'cross',afterDraw(ch){const a=ch.tooltip&&ch.tooltip.getActiveElements&&ch.tooltip.getActiveElements(); if(!a||!a.length) return; const x=a[0].element.x, {top,bottom}=ch.chartArea, g=ch.ctx; g.save(); g.strokeStyle=V('--cross'); g.setLineDash([3,3]); g.beginPath(); g.moveTo(x,top); g.lineTo(x,bottom); g.stroke(); g.restore();}}]};
  if(chart) chart.destroy(); chart=new Chart(ctx,cfg);
}

/* ---------- settings ---------- */
function renderSettings(){
  $('setBody').innerHTML=`<div class="set"><h4>Language</h4><div class="seg" id="langSeg"><button data-l="en">English</button><button data-l="de">Deutsch</button></div></div>`+MARKETS.map(m=>`<div class="set"><h4>${m.city} <span style="color:var(--muted);font-family:var(--sans);font-size:12px">${m.ccy}</span></h4><div class="grid">
    ${FIELDS.map(([k,l])=>`<label>${l}<input type="text" inputmode="decimal" autocomplete="off" data-m="${m.id}" data-k="${k}" value="${S.cfg[m.id][k]}"></label>`).join('')}</div></div>`).join('');
}
$('openSet').onclick=()=>{renderSettings(); const ls=$('langSeg'); ls.querySelectorAll('button').forEach(b=>{ b.classList.toggle('on',b.dataset.l===S.lang); b.setAttribute('aria-pressed',b.dataset.l===S.lang); }); ls.onclick=e=>{ const b=e.target.closest('button'); if(!b||b.dataset.l===S.lang) return; save('lang',b.dataset.l); location.reload(); }; openDrawer('drawer')};
$('closeSet').onclick=()=>$('drawer').classList.remove('on');
$('drawer').onclick=e=>{if(e.target.id==='drawer')$('drawer').classList.remove('on')};
$('saveSet').onclick=()=>{document.querySelectorAll('#setBody input').forEach(i=>{S.cfg[i.dataset.m][i.dataset.k]=num(i.value)||0}); cfgChanged(); $('drawer').classList.remove('on'); renderAll();};
$('resetSet').onclick=()=>{MARKETS.forEach(m=>S.cfg[m.id]=Object.assign({},m.def)); cfgChanged(); renderSettings(); renderAll();};

/* ---------- controls ---------- */
function bindSeg(id,attr,key,after){
  const el=$(id);
  const sync=()=>el.querySelectorAll('button').forEach(b=>{ const on=String(b.dataset[attr])===String(S[key]); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); });
  el.onclick=e=>{const b=e.target.closest('button'); if(!b) return; S[key]=attr==='u'?+b.dataset[attr]:b.dataset[attr]; save(key,S[key]); sync(); after();};
  sync();
}
function toast(t){ const el=$('toast'); el.textContent=t; el.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('on'),1800); }
bindSeg('ccySeg','c','ccy',()=>{
  if(S.ccy!=='LOCAL'){ S.chartCcy=S.ccy; save('chartCcy',S.chartCcy); document.querySelectorAll('#chartCcy button').forEach(b=>b.classList.toggle('on',b.dataset.c===S.ccy)); drawChart(); }
  renderAll();
  toast(S.ccy==='LOCAL'?'Bar prices in each market\'s own currency · headline in EUR':'All prices now shown in '+({INR:'₹ Indian rupees',EUR:'€ euro',USD:'$ US dollars'})[S.ccy]);
});
function applyTheme(){ document.body.dataset.theme=S.theme; document.querySelector('meta[name=theme-color]').content=S.theme==='jarvis'?'#02070c':S.theme==='light'?'#f6f2ea':'#0c0b09'; }
applyTheme();
startI18n();
bindSeg('themeSeg','t','theme',()=>{ applyTheme(); renderAll(); drawChart(); if(S.page==='portfolio') renderPortfolio(); });
bindSeg('rangeSeg','r','range',drawChart);
bindSeg('chartCcy','c','chartCcy',drawChart);
bindSeg('chartUnit','u','chartUnit',drawChart);
$('calcQty').oninput=renderCalc; $('calcUnit').onchange=renderCalc;

/* ---------- pages ---------- */
const PAGES=['overview','markets','history','bank','portfolio'];
S.page=PAGES.includes(location.hash.slice(1))?location.hash.slice(1):load('page','overview');
function showPage(id,scroll){
  if(!PAGES.includes(id)) id='overview';
  S.page=id; save('page',id);
  document.querySelectorAll('.page').forEach(p=>p.hidden=p.dataset.page!==id);
  document.querySelectorAll('#tabs a').forEach(a=>{ const on=a.dataset.p===id; a.classList.toggle('on',on); on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'); });
  if(id==='history') drawChart();
  if(id==='overview') renderTimeline();
  if(typeof renderAll==='function'&&S.spot) renderAll();
  if(id==='portfolio'){ renderPortfolio(); syncSoon(); }
  if(scroll) window.scrollTo({top:0});
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape') document.querySelectorAll('.drawer.on').forEach(d=>d.classList.remove('on')); });
window.addEventListener('hashchange',()=>{ document.querySelectorAll('.drawer.on').forEach(d=>d.classList.remove('on')); showPage(location.hash.slice(1),true); });

/* ---------- portfolio ---------- */
S.pf=load('portfolio',[]); S.pfMode=load('pfMode','market'); S.pfRange=load('pfRange','ALL');
const COUNTRY={IN:{name:'India',ccy:'INR',mk:'BOM'},DE:{name:'Germany',ccy:'EUR',mk:'FRA'}};
const TYPES={bar:'Bar',coin:'Coin',jewellery:'Jewellery',etf:'ETF'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Accepts German and English number formats: 2,5 · 2.5 · 1.620,50 · 1,620.50 · 1 620
function num(v,money){
  let t=String(v??'').trim().replace(/[\s' ]/g,''); if(!t) return NaN;
  const c=t.lastIndexOf(','), d=t.lastIndexOf('.');
  if(c>-1&&d>-1) t=c>d? t.replace(/\./g,'').replace(',','.') : t.replace(/,/g,'');   // 1.620,50 or 1,620.50
  else if(c>-1) t=t.split(',').length>2? t.replace(/,/g,'') : t.replace(',','.');     // 2,5
  else if(d>-1&&(t.split('.').length>2||(money&&/^\d{1,3}\.\d{3}$/.test(t)))) t=t.replace(/\./g,''); // 1.000.000, or price 1.620
  const n=parseFloat(t); return isFinite(n)?n:NaN;
}
const pfGrams=it=>it.type==='etf'?(+it.weight)*(+it.gpu||1):(+it.weight)*(it.unit==='san'?SAN:1)*(+it.qty||1);
const pfFine=it=>pfGrams(it)*(it.type==='etf'?1:(+it.carat)/24);
const pfTs=it=>new Date(it.date+'T12:00:00').getTime()/1000;
const saleTs=s=>new Date(s.date+'T00:00:00').getTime()/1000;
const pfHoldings=()=>S.pf.filter(i=>!i.deleted&&i.kind!=='sale');
const pfSales=()=>S.pf.filter(i=>!i.deleted&&i.kind==='sale');
const pfUnits=it=>it.type==='etf'?(+it.weight||0):(+it.qty||1);
const pfSoldUnits=(it,t=Infinity,except)=>pfSales().filter(s=>s.itemId===it.id&&s.id!==except&&saleTs(s)<=t).reduce((a,s)=>a+(+s.qty||0),0);
const pfHeld=(it,t=Infinity)=>{ const u=pfUnits(it); return u?Math.max(0,(u-pfSoldUnits(it,t))/u):0; };
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// Tax timing as generally applied (not tax advice): Germany - private sales of physical gold and gold-backed ETCs
// such as Xetra-Gold are tax-free after more than one year (§23 EStG). India - physical gold becomes long-term
// after 24 months (12.5% without indexation); listed gold ETFs after 12 months.
function taxRule(it){ return it.country==='DE'?{days:365,free:true}:{days:it.type==='etf'?365:730,free:false}; }
function taxDate(it){ const d=new Date(it.date+'T12:00:00'); d.setDate(d.getDate()+taxRule(it).days+1); return d; }
function taxLine(it){
  const r=taxRule(it), d=taxDate(it), done=Date.now()>=d.getTime(), ds=d.toLocaleDateString(LOC(),{dateStyle:'medium'});
  if(it.country==='DE') return done?`✓ Tax-free if sold now${it.type==='etf'?' (ETC such as Xetra-Gold)':''}`:`Tax-free from ${ds}${it.type==='etf'?' (ETC such as Xetra-Gold)':''}`;
  return done?'✓ Long-term (12.5%) if sold now':`Long-term from ${ds}`;
}
function saleTax(it,days){ const r=taxRule(it);
  if(it.country==='DE') return days>r.days?{cls:'up',t:'Tax-free (held over 1 year)'}:{cls:'warn',t:'Taxable (held under 1 year)'};
  return days>r.days?{cls:'up',t:'Long-term · 12.5%'}:{cls:'warn',t:'Short-term · income-tax rate'}; }
function inDuty(ts){ // India import duty that applied at time ts
  if(ts>=Date.UTC(2026,4,12,18,30)/1000) return S.cfg.BOM.duty;   // 15% from 13 May 2026 (IST)
  if(ts>=Date.UTC(2024,6,23,18,30)/1000) return 6;                // 6% from 24 Jul 2024
  if(ts>=Date.UTC(2022,5,30,18,30)/1000) return 15;               // 15% from 1 Jul 2022
  return 10.75;
}
function pfFactor(cc,ts){ const m=S.cfg[COUNTRY[cc].mk]; let f=1+m.localPrem/100; if(cc==='IN') f*=1+inDuty(ts)/100; if(S.pfMode==='buyback') f*=1-m.sellDisc/100; return f; }
function seriesPoints(){ // merged history, finest resolution available for each period
  const R=S.hist&&S.hist.ranges; if(!R) return [];
  let pts=[];
  for(const k of ['10Y','1Y','1M','1W','1D']){ const r=R[k]; if(!r||!r.t.length) continue;
    const t0=r.t[0]; pts=pts.filter(p=>p.t<t0);
    for(let i=0;i<r.t.length;i++) pts.push({t:r.t[i],xau:r.xau[i],eurusd:r.eurusd[i],usdinr:r.usdinr[i]}); }
  return pts;
}
function pointAt(ts){
  const pts=S._pts||[]; if(!pts.length||pts[0].t>ts) return null;
  let lo=0,hi=pts.length-1; while(lo<hi){const mid=(lo+hi+1)>>1; if(pts[mid].t<=ts) lo=mid; else hi=mid-1;}
  return pts[lo];
}
const livePt=()=>S.spot&&S.fx.EUR?{t:Date.now()/1000,xau:S.spot,eurusd:1/S.fx.EUR,usdinr:S.fx.INR}:null;
function pfVal(it,pt,frac){ const cc=COUNTRY[it.country].ccy; let f=pfFactor(it.country,pt.t); if(it.type==='etf'&&S.pfMode==='buyback') f/=1-S.cfg[COUNTRY[it.country].mk].sellDisc/100; return pfFine(it)*pt.xau/OZ*(cc==='INR'?pt.usdinr:1/pt.eurusd)*f*(frac??pfHeld(it,pt.t)); } // native ccy, held portion
const pfCost=(it,frac)=>conv(+it.price,it.pccy,COUNTRY[it.country].ccy)*(frac??pfHeld(it)); // converted at the live rate, held portion
function pfPerf(items,ts,pt,live){ // change since ts, per country (native) and total (display ccy, live rates)
  const by={}, P=primary();
  for(const it of items){ const c=it.country; by[c]=by[c]||{start:0,now:0};
    const fr=pfHeld(it); if(!fr) continue;
    by[c].now+=pfVal(it,live,fr);
    by[c].start+= (ts!=null && pt && pfTs(it)<=ts) ? pfVal(it,pt,fr) : pfCost(it,fr); }
  let ts0=0,tn=0; for(const c in by){ ts0+=conv(by[c].start,COUNTRY[c].ccy,P); tn+=conv(by[c].now,COUNTRY[c].ccy,P); }
  by.ALL={start:ts0,now:tn}; return by;
}
function chgCell(o,ccy){ if(!o) return '—'; const d=o.now-o.start, p=o.start?d/o.start*100:0, cls=d>0.005?'up':d<-0.005?'down':'';
  return `<div class="num ${cls}">${d>=0?'+':'−'}${fmt(Math.abs(d),ccy,ccy==='INR'?0:2)}</div><div class="s num ${cls}">${d>=0?'▲':'▼'} ${pct(p)}</div>`; }

function renderPortfolio(){
  const el=$('pfPage'); if(!el||S.page!=='portfolio') return;
  S._pts=seriesPoints();
  if(vaultLocked()){ el.innerHTML=`<div class="section-h"><h2>My gold</h2></div><div class="card empty"><div style="font-size:34px" aria-hidden="true">🔒</div><h2>My gold is locked</h2>${S.vault.face?'<button class="btn" id="faceBtn" style="margin:6px auto 14px;display:inline-flex;gap:8px;align-items:center"><span aria-hidden="true">◉</span> Unlock with Face ID</button><p class="note" style="margin:0 0 10px">or use your passcode</p>':'<p>Enter your passcode to open your holdings on this device.</p>'}
      <form id="unlockForm" class="form" style="max-width:320px;margin:0 auto" autocomplete="off"><input name="pass" type="password" autocomplete="current-password" placeholder="Passcode" aria-label="Passcode" required><button class="btn" type="submit">Unlock</button><p id="unlockErr" class="err" role="alert"></p></form>
      <p class="privacy"><a href="#portfolio" id="forgotPass">Forgot passcode?</a></p></div>`;
    if($('faceBtn')) $('faceBtn').onclick=async()=>{ $('unlockErr').textContent=''; try{ await faceUnlock(); renderPortfolio(); syncSoon(); }catch(e){ $('unlockErr').textContent=e.name==='NotAllowedError'?'Face ID was cancelled. Try again or use your passcode.':(e.message||'Face ID failed. Use your passcode.'); } };
    $('unlockForm').onsubmit=async e=>{ e.preventDefault(); $('unlockErr').textContent='Unlocking…'; const ok=await vaultUnlock(e.target.pass.value); if(!ok){ $('unlockErr').textContent='Wrong passcode'; return; } renderPortfolio(); syncSoon(); };
    $('forgotPass').onclick=e=>{ e.preventDefault(); const a=e.target; if(!a.dataset.armed){ a.dataset.armed='1'; a.textContent='Tap again to erase this device’s copy (reconnect Sync to restore it)'; return; } vaultReset(); renderPortfolio(); toast('Erased. Reconnect Sync to restore your holdings'); };
    return; }
  const all_=pfHoldings(), items=all_.filter(i=>pfHeld(i)>0), P=primary(), live=livePt();
  const banner=!S.vault&&(S.sync||all_.length)?`<div class="card warnbox"><b>Protect your holdings with a passcode.</b> Without one, your holdings sit readable on this device and the Sync key is kept only until you close the app. A passcode encrypts both and keeps Sync connected. <button class="btn" id="pfProtect" style="margin-top:10px">Set a passcode</button></div>`:'';
  const head=`<div class="section-h"><h2>My gold</h2><div class="pf-actions"><button class="btn ghost" id="pfSyncBtn" title="Sync between devices"><span class="sdot" id="pfSyncDot"></span><span id="pfSyncTxt">Sync</span></button><div class="seg" id="pfModeSeg"><button data-m="market">Market value</button><button data-m="buyback">Buy-back value</button></div><button class="btn" id="pfAdd">+ Add</button>${S.vault?'<button class="iconbtn" id="pfLock" title="Lock now" aria-label="Lock My gold">🔒</button>':''}</div></div>`+banner;
  if(!all_.length){
    el.innerHTML=head+`<div class="card empty"><h2>Track your gold</h2><p>Add your bars, coins and jewellery in India and Germany. Enter weights in grams or San, the carat, the purchase date and what you paid in rupees or euro. The portfolio is valued live and shows how it's doing by day, week, month, year and since purchase.</p><button class="btn" id="pfAdd2">+ Add your first piece</button><p class="privacy">Your holdings stay on this device (encrypted if you set a passcode). With Sync they're also kept in your private repo. They're never stored in this public site's repo.</p><div class="pf-actions" style="justify-content:center"><button class="btn ghost" id="pfImport">Import backup</button></div></div>`;
    bindPf(); return;
  }
  if(!live){ el.innerHTML=head+'<div class="card"><p class="note">Waiting for live prices…</p></div>'; bindPf(); return; }
  if(!items.length){ el.innerHTML=head+'<div class="card"><p class="note">Everything you recorded has been sold. Your realised gains are below.</p></div>'+soldHTML(P); bindPf(); return; }
  const countries=['IN','DE'].filter(c=>items.some(i=>i.country===c));
  const nowTs=live.t, d=S.latest&&S.latest.day;
  const periods=[];
  if(d&&d.prevClose){ const pc=d.prevClose; periods.push(['Today',d.start,{t:d.start,xau:pc.USD,eurusd:pc.USD/pc.EUR,usdinr:pc.INR/pc.USD}]); }
  for(const [l,days] of [['Week',7],['Month',30],['Year',365]]){ const ts=nowTs-days*86400; periods.push([l,ts,pointAt(ts)]); }
  const rows=periods.map(([l,ts,pt])=>[l,pfPerf(items,ts,pt,live)]);
  const all=pfPerf(items,null,null,live); rows.push(['All time',all]);
  const fine=items.reduce((a,i)=>a+pfFine(i)*pfHeld(i),0), gross=items.reduce((a,i)=>a+pfGrams(i)*pfHeld(i),0);
  const gain=all.ALL.now-all.ALL.start, gp=all.ALL.start?gain/all.ALL.start*100:0, gcls=gain>=0?'up':'down';
  const alt=P==='EUR'?'INR':'EUR';
  const top=`<div class="pf-top">
    <div class="card pf-total"><div class="eyebrow">${S.pfMode==='market'?'Market value':'Buy-back value'} · all holdings</div>
      <div class="big num">${fmt(all.ALL.now,P,P==='INR'?0:2)}</div>
      <div class="num" style="color:var(--muted)">≈ ${fmt(conv(all.ALL.now,P,alt),alt,alt==='INR'?0:2)} at today's rate</div>
      <div class="pf-kv">
        <div><span>Invested</span><b class="num">${fmt(all.ALL.start,P,P==='INR'?0:2)}</b></div>
        <div><span>Gain</span><b class="num ${gcls}">${gain>=0?'+':'−'}${fmt(Math.abs(gain),P,P==='INR'?0:2)} · ${pct(gp,1)}</b></div>
        <div><span>Fine gold</span><b class="num">${fine.toFixed(2)} g</b></div>
        <div><span>In San</span><b class="num">${(fine/SAN).toFixed(2)}</b></div>
        <div><span>Gross weight</span><b class="num">${gross.toFixed(2)} g</b></div>
        <div><span>Pieces</span><b class="num">${items.filter(i=>i.type!=='etf').reduce((a,i)=>a+Math.round(pfUnits(i)*pfHeld(i)),0)}</b></div>
      </div></div>
    <div class="card"><div class="eyebrow">Performance</div>
      <div class="tscroll"><table class="pf" style="margin-top:8px"><thead><tr><th></th><th>Total · ${P}</th>${countries.map(c=>`<th>${COUNTRY[c].name} · ${COUNTRY[c].ccy}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([l,o])=>`<tr><td>${l}</td><td>${chgCell(o.ALL,P)}</td>${countries.map(c=>`<td>${chgCell(o[c],COUNTRY[c].ccy)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="note">Week, month and year compare today's value with each piece's value back then, or with its price if you bought it later. Rupee and euro totals are converted at today's rate.</p></div>
  </div>`;
  const ctry=`<div class="section-h"><h2>By country</h2><p>Valued at the ${S.pfMode==='market'?'local market price':'local dealer buy-back price'}: Mumbai incl. ${S.cfg.BOM.duty}% import duty for India, Frankfurt for Germany</p></div>
    <div class="pf-countries">${countries.map(c=>{ const its=items.filter(i=>i.country===c), o=all[c], cc=COUNTRY[c].ccy, oc=cc==='INR'?'EUR':'INR', g=o.now-o.start;
      return `<div class="card pf-c"><h3>${COUNTRY[c].name}</h3><div class="v num">${fmt(o.now,cc,cc==='INR'?0:2)}</div>
        <div class="meta num">≈ ${fmt(conv(o.now,cc,oc),oc,oc==='INR'?0:2)} · ${its.reduce((a,i)=>a+pfFine(i)*pfHeld(i),0).toFixed(2)} g fine · ${its.length} item${its.length>1?'s':''}</div>
        <div class="pf-kv"><div><span>Paid</span><b class="num">${fmt(o.start,cc,cc==='INR'?0:2)}</b></div><div><span>Gain</span><b class="num ${g>=0?'up':'down'}">${pct(o.start?g/o.start*100:0,1)}</b></div><div><span>Today</span><b class="num">${rows[0]&&rows[0][0]==='Today'&&rows[0][1][c]?pct((rows[0][1][c].now/rows[0][1][c].start-1)*100):'—'}</b></div></div></div>`; }).join('')}</div>`;
  const chart=`<div class="section-h"><h2>Value over time</h2><div class="seg" id="pfRangeSeg"><button data-r="1M">Month</button><button data-r="1Y">Year</button><button data-r="ALL">All</button></div></div>
    <div class="card chart-card"><div class="pf-legend"><span><i></i>Portfolio value (${P})</span><span><i class="inv"></i>Amount invested</span></div><div class="chart-box" style="height:300px"><canvas id="pfChart"></canvas></div>
    <p class="note">Uses the dashboard's price history: daily for the last year, weekly before that.</p></div>`;
  const list=`<div class="section-h"><h2>Holdings</h2><p>Tap a piece to edit it</p></div><div class="card">${countries.map(c=>`<div class="pf-group">${COUNTRY[c].name}</div>`+
    items.map(it=>[it,S.pf.indexOf(it)]).filter(([it])=>it.country===c).sort((a,b)=>b[0].date.localeCompare(a[0].date)).map(([it,idx])=>{
      const cc=COUNTRY[c].ccy, fr=pfHeld(it), v=pfVal(it,live,fr), cost=pfCost(it,fr), g=v-cost, sold=pfSoldUnits(it);
      const w=it.type==='etf'?`${(+it.weight).toLocaleString()} units × ${(+it.gpu||1).toLocaleString()} g = ${pfGrams(it).toFixed(2)} g`:it.unit==='san'?`${(+it.weight).toLocaleString()} San (${(+it.weight*SAN).toFixed(2)} g)`:`${(+it.weight).toLocaleString()} g`;
      return `<div class="pf-item" data-i="${idx}"><div><div class="nm">${esc(it.name)}</div><div class="sub">${TYPES[it.type]} · ${it.type!=='etf'&&(+it.qty||1)>1?it.qty+' × ':''}${w}${it.type==='etf'?'':' · '+it.carat+'K'} · ${new Date(it.date+'T12:00:00').toLocaleDateString(LOC(), {dateStyle:'medium'})}</div><div class="sub">Paid ${fmt(+it.price,it.pccy,it.pccy==='INR'?0:2)}${it.pccy!==cc?' ≈ '+fmt(cost,cc,cc==='INR'?0:2):''}${it.note?' · '+esc(it.note):''}</div>${sold?`<div class="sub">Sold ${sold} of ${pfUnits(it)} ${it.type==='etf'?'units':'pieces'} · cost shown for the rest</div>`:''}<div class="sub tax">${taxLine(it)}</div></div>
        <div class="val num">${fmt(v,cc,cc==='INR'?0:2)}<div class="sub gl ${g>=0?'up':'down'}">${g>=0?'▲ +':'▼ −'}${fmt(Math.abs(g),cc,cc==='INR'?0:2)} · ${pct(cost?g/cost*100:0,1)}</div></div></div>`; }).join('')).join('')}</div>
    <p class="note">Tax dates follow the usual rules: in Germany, gains on physical gold and gold ETCs such as Xetra-Gold are tax-free after more than one year. In India, physical gold is long-term after 24 months (12.5%) and listed gold ETFs after 12 months. Please confirm with a tax adviser.</p>
    ${soldHTML(P)}
    <div class="pf-actions" style="margin-top:16px"><button class="btn ghost" id="pfExport">Export backup</button><button class="btn ghost" id="pfImport">Import backup</button></div>
    <p class="privacy">Your holdings stay on this device${S.vault?', encrypted with your passcode':''}${S.sync?' and in your private repo':''}. They're never stored in this public site's repo. Use Export for an extra backup.</p>`;
  el.innerHTML=head+top+ctry+chart+list;
  bindPf(); drawPfChart(items,live);
}
function saleRows(){
  return pfSales().map(s=>{ const it=S.pf.find(i=>i.id===s.itemId&&!i.deleted); if(!it) return null;
    const cc=COUNTRY[it.country].ccy, cost=conv(+it.price,it.pccy,cc)*(+s.qty)/(pfUnits(it)||1), proceeds=conv(+s.price,s.pccy,cc);
    const days=(saleTs(s)-pfTs(it))/86400; return {s,it,cc,cost,proceeds,gain:proceeds-cost,days,tax:saleTax(it,days)}; }).filter(Boolean).sort((a,b)=>b.s.date.localeCompare(a.s.date));
}
function soldHTML(P){
  const rows=saleRows(); if(!rows.length) return '';
  const dp=P==='INR'?0:2, tot=rows.reduce((a,r)=>a+conv(r.gain,r.cc,P),0), years={};
  rows.forEach(r=>{ const y=r.s.date.slice(0,4); years[y]=(years[y]||0)+conv(r.gain,r.cc,P); });
  return `<div class="section-h"><h2>Sold · realised</h2><p>Tap a sale to edit it</p></div><div class="card">
    <div class="pf-kv" style="margin-top:0"><div><span>Realised total</span><b class="num ${tot>=0?'up':'down'}">${tot>=0?'+':'−'}${fmt(Math.abs(tot),P,dp)}</b></div>${Object.keys(years).sort().reverse().map(y=>`<div><span>${y}</span><b class="num ${years[y]>=0?'up':'down'}">${years[y]>=0?'+':'−'}${fmt(Math.abs(years[y]),P,dp)}</b></div>`).join('')}</div>
    ${rows.map(r=>{ const d=r.cc==='INR'?0:2; return `<div class="pf-item" data-sale="${esc(r.s.id)}"><div><div class="nm">${esc(r.it.name)}</div><div class="sub">Sold ${r.s.qty} ${r.it.type==='etf'?'units':(+r.s.qty===1?'piece':'pieces')} · ${new Date(r.s.date+'T12:00:00').toLocaleDateString(LOC(),{dateStyle:'medium'})} · held ${Math.round(r.days)} days</div><div class="sub">Received ${fmt(+r.s.price,r.s.pccy,r.s.pccy==='INR'?0:2)} · cost ${fmt(r.cost,r.cc,d)}</div><div class="sub ${r.tax.cls}">${r.tax.t}</div></div>
      <div class="val num ${r.gain>=0?'up':'down'}">${r.gain>=0?'+':'−'}${fmt(Math.abs(r.gain),r.cc,d)}<div class="sub gl ${r.gain>=0?'up':'down'}">${r.gain>=0?'▲':'▼'} ${pct(r.cost?r.gain/r.cost*100:0,1)}</div></div></div>`; }).join('')}</div>`;
}
let pfChart;
function drawPfChart(items,live){
  items=pfHoldings();
  const cv=$('pfChart'); if(!cv||!window.Chart) return;
  const P=primary(), first=Math.min(...items.map(pfTs));
  const from=S.pfRange==='1M'?live.t-31*86400:S.pfRange==='1Y'?live.t-366*86400:first-86400*3;
  const pts=(S._pts||[]).filter(p=>p.t>=from).concat([live]);
  const ser=pts.map(pt=>{ let v=0,inv=0; for(const it of items){ if(pfTs(it)>pt.t) continue; const fr=pfHeld(it,pt.t); if(!fr) continue; v+=conv(pfVal(it,pt,fr),COUNTRY[it.country].ccy,P); inv+=conv(pfCost(it,fr),COUNTRY[it.country].ccy,P); } return {x:pt.t*1000,v,inv}; });
  const cs=getComputedStyle(document.body), V=n=>cs.getPropertyValue(n).trim(), A=V('--acc-rgb'), J=S.theme==='jarvis', dp=P==='INR'?0:2;
  const ctx=cv.getContext('2d'), grad=ctx.createLinearGradient(0,0,0,300); grad.addColorStop(0,`rgba(${A},.25)`); grad.addColorStop(1,`rgba(${A},0)`);
  if(pfChart) pfChart.destroy();
  pfChart=new Chart(ctx,{type:'line',data:{datasets:[
    {label:T('Value'),data:ser.map(p=>({x:p.x,y:p.v})),borderColor:V('--gold2'),backgroundColor:grad,fill:true,borderWidth:2,pointRadius:0,pointHoverRadius:4,tension:.15},
    {label:T('Invested'),data:ser.map(p=>({x:p.x,y:p.inv})),borderColor:V('--muted'),borderDash:[5,4],borderWidth:1.5,pointRadius:0,pointHoverRadius:3,stepped:true,fill:false}]},
    options:{responsive:true,maintainAspectRatio:false,animation:false,parsing:false,interaction:{mode:'index',intersect:false},
      plugins:{legend:{display:false},tooltip:{backgroundColor:V('--tip'),borderColor:`rgba(${A},.45)`,borderWidth:1,titleColor:V('--muted'),bodyColor:V('--text'),bodyFont:{family:J?'Rajdhani':'Manrope',weight:'700',size:13},padding:10,
        callbacks:{title:it=>new Date(it[0].parsed.x).toLocaleDateString(LOC(), {dateStyle:'medium'}),label:it=>`${it.dataset.label}: ${fmt(it.parsed.y,P,dp)}`}}},
      scales:{x:{type:'linear',min:ser[0].x,max:ser.at(-1).x,grid:{display:false},border:{color:`rgba(${A},.25)`},ticks:{color:V('--faint'),maxTicksLimit:6,font:{size:11},callback:v=>new Date(v).toLocaleDateString(LOC(), S.pfRange==='1M'?{day:'numeric',month:'short'}:{month:'short',year:'2-digit'})}},
        y:{position:'right',grid:{color:J?`rgba(${A},.10)`:V('--grid')},border:{display:false},ticks:{color:V('--faint'),maxTicksLimit:6,font:{size:11},callback:v=>fmt(v,P,0)}}}}});
}
function bindPf(){
  const seg=(id,attr,key,after)=>{ const el=$(id); if(!el) return; el.querySelectorAll('button').forEach(b=>{ b.classList.toggle('on',b.dataset[attr]===S[key]); b.setAttribute('aria-pressed',b.dataset[attr]===S[key]); });
    el.onclick=e=>{const b=e.target.closest('button'); if(!b) return; S[key]=b.dataset[attr]; save(key,S[key]); renderPortfolio(); after&&after();}; };
  seg('pfModeSeg','m','pfMode'); seg('pfRangeSeg','r','pfRange');
  if($('pfSyncBtn')) $('pfSyncBtn').onclick=openSync; syncBadge();
  ['pfAdd','pfAdd2'].forEach(id=>$(id)&&($(id).onclick=()=>openPfForm(null)));
  document.querySelectorAll('.pf-item[data-i]').forEach(r=>r.onclick=()=>openPfForm(+r.dataset.i));
  document.querySelectorAll('.pf-item[data-sale]').forEach(r=>r.onclick=()=>{ const s=S.pf.find(x=>x.id===r.dataset.sale); if(s) openSaleForm(s.itemId,s.id); });
  if($('pfProtect')) $('pfProtect').onclick=openSync;
  if($('pfLock')) $('pfLock').onclick=()=>{ vaultLock(); toast('Locked'); };
  if($('pfExport')) $('pfExport').onclick=()=>{ const blob=new Blob([JSON.stringify({app:'aurum',version:1,exported:new Date().toISOString(),items:S.pf.filter(i=>!i.deleted)},null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='aurum-portfolio-'+new Date().toISOString().slice(0,10)+'.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); };
  if($('pfImport')) $('pfImport').onclick=()=>{ const inp=document.createElement('input'); inp.type='file'; inp.accept='.json,application/json';
    inp.onchange=async()=>{ try{ const j=JSON.parse(await inp.files[0].text()); const arr=Array.isArray(j)?j:j.items; if(!Array.isArray(arr)) throw 0;
      const ok=arr.filter(i=>i&&(i.deleted||i.kind==='sale'||(i.weight>0&&i.date&&COUNTRY[i.country]))); ok.forEach(i=>{ if(!i.id) i.id=newId(); if(!i.updated) i.updated=Date.now(); }); S.pf=pfMerge(S.pf,ok); pfChanged(); toast(`Imported ${ok.length} item${ok.length===1?'':'s'}`); }
      catch(e){ toast('That file is not an Aurum backup'); } }; inp.click(); };
}
let pfEditing=null;
function openPfForm(idx){
  pfEditing=idx; const f=$('pfForm'); f.reset();
  const it=idx!=null?S.pf[idx]:{type:'bar',country:'DE',unit:'g',qty:1,carat:24,date:new Date().toISOString().slice(0,10),pccy:'EUR'};
  for(const k of ['name','type','country','weight','unit','qty','carat','date','price','pccy','note','gpu']) if(it[k]!=null) f.elements[k].value=(k==='weight'||k==='price'||k==='gpu')?String(it[k]).replace('.',','):it[k];
  pfTypeUI();
  $('pfFormTitle').textContent=idx!=null?'Edit gold':'Add gold';
  const del=$('pfDelete'); del.hidden=idx==null; del.textContent='Delete'; del.dataset.armed='';
  $('pfSell').hidden=idx==null||pfHeld(S.pf[idx])<=0;
  pfHints(); openDrawer('pfDrawer');
}
function pfTypeUI(){
  const f=$('pfForm'), etf=f.elements.type.value==='etf';
  $('pfGpuLbl').hidden=!etf; $('pfCaratLbl').hidden=etf; $('pfQtyLbl').hidden=etf; f.elements.unit.hidden=etf;
  $('pfWTxt').textContent=etf?'Units held':'Weight (each piece)'; f.elements.weight.placeholder=etf?'120':'2,5';
  if(etf){ f.elements.carat.value=24; f.elements.qty.value=1; f.elements.unit.value='g'; if(!f.elements.gpu.value) f.elements.gpu.value='1'; }
}
function pfHints(){
  const f=$('pfForm'), w=num(f.elements.weight.value)||0, u=f.elements.unit.value, q=+f.elements.qty.value||1, k=+f.elements.carat.value;
  if(f.elements.type.value==='etf'){ const gp=num(f.elements.gpu.value)||0; $('pfWHint').textContent=w&&gp?`= ${(w*gp).toFixed(3)} g of gold · ${(w*gp/SAN).toFixed(3)} San`:''; }
  const g=f.elements.type.value==='etf'?w*(num(f.elements.gpu.value)||0):w*(u==='san'?SAN:1);
  if(f.elements.type.value!=='etf') $('pfWHint').textContent=w?(u==='san'?`= ${g.toFixed(3)} g`:`= ${(g/SAN).toFixed(3)} San`)+(q>1?` each · ${(g*q).toFixed(2)} g total`:'')+(k<24?` · ${(g*q*k/24).toFixed(2)} g fine`:''):'';
  const pr=num(f.elements.price.value,true)||0, pc=f.elements.pccy.value, oc=pc==='INR'?'EUR':'INR';
  $('pfPHint').textContent=pr&&S.fx.EUR?`≈ ${fmt(conv(pr,pc,oc),oc,oc==='INR'?0:2)} at today's rate`+(g?` · ${fmt(pr/(g*q*k/24),pc,2)} per fine gram`:''):'';
}
$('pfForm').addEventListener('input',e=>{ if(e.target.name==='type') pfTypeUI(); if(e.target.name==='country'&&pfEditing==null&&!$('pfForm').elements.price.value){ $('pfForm').elements.pccy.value=e.target.value==='IN'?'INR':'EUR'; if(e.target.value==='IN') $('pfForm').elements.carat.value=$('pfForm').elements.type.value==='jewellery'?22:24; }
  if(e.target.name==='type'&&e.target.value==='jewellery'&&$('pfForm').elements.country.value==='IN') $('pfForm').elements.carat.value=22;
  pfHints(); });
$('pfForm').onsubmit=e=>{ e.preventDefault(); const f=e.target, it={};
  for(const k of ['name','type','country','unit','date','pccy','note']) it[k]=f.elements[k].value.trim();
  for(const k of ['weight','qty','carat','price']) it[k]=num(f.elements[k].value,k==='price');
  if(it.type==='etf'){ it.gpu=num(f.elements.gpu.value)||1; it.unit='unit'; it.qty=1; it.carat=24; }
  if(!(it.weight>0)||!(it.price>=0)||!it.date){ toast('Please fill weight, date and price'); return; }
  it.qty=Math.max(1,Math.round(it.qty||1));
  it.updated=Date.now();
  if(pfEditing!=null){ it.id=S.pf[pfEditing].id; if(pfUnits(it)<pfSoldUnits(it)){ toast(`You already sold ${pfSoldUnits(it)}. Delete those sales first`); return; } S.pf[pfEditing]=it; } else { it.id=newId(); S.pf.push(it); }
  $('pfDrawer').classList.remove('on'); pfChanged(); toast(pfEditing!=null?'Saved':'Added to your portfolio'); };
$('pfDelete').onclick=()=>{ const b=$('pfDelete'); if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent='Tap again to delete'; return; }
  const gone=S.pf[pfEditing].id; S.pf[pfEditing]={id:gone, deleted:true, updated:Date.now()};
  S.pf.forEach((x,i)=>{ if(x.kind==='sale'&&x.itemId===gone&&!x.deleted) S.pf[i]={id:x.id,deleted:true,updated:Date.now()}; });
  $('pfDrawer').classList.remove('on'); pfChanged(); toast('Deleted'); };
$('pfSell').onclick=()=>{ const it=S.pf[pfEditing]; $('pfDrawer').classList.remove('on'); openSaleForm(it.id,null); };
/* ---------- sales ---------- */
let saleEditing=null, saleItem=null;
function openSaleForm(itemId,saleId){
  const it=S.pf.find(i=>i.id===itemId); if(!it) return; saleItem=it; saleEditing=saleId;
  const s=saleId?S.pf.find(x=>x.id===saleId):null, f=$('saleForm'); f.reset();
  const avail=pfUnits(it)-pfSoldUnits(it,Infinity,saleId), single=pfUnits(it)===1&&it.type!=='etf';
  $('saleTitle').textContent=(s?'Edit sale · ':'Record a sale · ')+it.name;
  $('saleQtyLbl').hidden=single; $('saleQtyTxt').textContent=it.type==='etf'?`Units sold (of ${avail})`:`Pieces sold (of ${avail})`;
  f.elements.qty.value=s?s.qty:(single?1:avail); f.elements.date.value=s?s.date:new Date().toISOString().slice(0,10);
  f.elements.price.value=s?String(s.price).replace('.',','):''; f.elements.pccy.value=s?s.pccy:COUNTRY[it.country].ccy; f.elements.note.value=s?(s.note||''):'';
  $('saleDelete').hidden=!s; $('saleDelete').dataset.armed=''; $('saleDelete').textContent='Delete sale';
  saleHint(); openDrawer('saleDrawer');
}
function saleHint(){
  const f=$('saleForm'), it=saleItem; if(!it) return; const q=num(f.elements.qty.value)||0, pr=num(f.elements.price.value,true)||0, cc=COUNTRY[it.country].ccy;
  const cost=conv(+it.price,it.pccy,cc)*q/(pfUnits(it)||1), proc=conv(pr,f.elements.pccy.value,cc), g=proc-cost, days=(new Date(f.elements.date.value+'T00:00:00')/1000-pfTs(it))/86400;
  $('saleHintTxt').innerHTML=q&&pr&&S.fx.EUR?`Cost of what you sell: ${fmt(cost,cc,cc==='INR'?0:2)} → <b class="${g>=0?'up':'down'}">${g>=0?'gain +':'loss −'}${fmt(Math.abs(g),cc,cc==='INR'?0:2)}</b> · ${saleTax(it,days).t}`:'';
}
$('saleForm').addEventListener('input',saleHint);
$('saleForm').onsubmit=e=>{ e.preventDefault(); const f=e.target, it=saleItem, avail=pfUnits(it)-pfSoldUnits(it,Infinity,saleEditing);
  const s={kind:'sale',itemId:it.id,date:f.elements.date.value,qty:num(f.elements.qty.value),price:num(f.elements.price.value,true),pccy:f.elements.pccy.value,note:f.elements.note.value.trim(),updated:Date.now()};
  if(!(s.qty>0)||s.qty>avail+1e-9){ toast(`You can sell up to ${avail}`); return; }
  if(!(s.price>=0)||!s.date){ toast('Please fill date and price'); return; }
  if(s.date<it.date){ toast('The sale date is before the purchase date'); return; }
  if(saleEditing){ const i=S.pf.findIndex(x=>x.id===saleEditing); s.id=saleEditing; S.pf[i]=s; } else { s.id=newId(); S.pf.push(s); }
  $('saleDrawer').classList.remove('on'); pfChanged(); toast(saleEditing?'Sale updated':'Sale recorded'); };
$('saleDelete').onclick=()=>{ const b=$('saleDelete'); if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent='Tap again to delete'; return; }
  const i=S.pf.findIndex(x=>x.id===saleEditing); S.pf[i]={id:saleEditing,deleted:true,updated:Date.now()}; $('saleDrawer').classList.remove('on'); pfChanged(); toast('Sale deleted'); };
$('saleClose').onclick=()=>$('saleDrawer').classList.remove('on');
$('saleDrawer').onclick=e=>{ if(e.target.id==='saleDrawer') $('saleDrawer').classList.remove('on'); };
$('pfClose').onclick=()=>$('pfDrawer').classList.remove('on');
$('syncClose').onclick=()=>$('syncDrawer').classList.remove('on');
$('syncDrawer').onclick=e=>{ if(e.target.id==='syncDrawer') $('syncDrawer').classList.remove('on'); };
$('pfDrawer').onclick=e=>{ if(e.target.id==='pfDrawer') $('pfDrawer').classList.remove('on'); };


/* ---------- passcode vault: encrypts the Sync key and holdings on this device ---------- */
const TE=new TextEncoder(), TD=new TextDecoder();
const toB64=u=>{ let t=''; for(let i=0;i<u.length;i+=0x8000) t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000)); return btoa(t); };
const fromB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
S.vault=load('vault',null); S.vaultKey=null;
// The Sync key is never stored readable: with a passcode it's sealed in sync.enc; without one it lives in memory
// for this visit only. A readable copy left by an older version is used for this visit, then removed.
S.sync=S.vault?null:load('sync',null); localStorage.removeItem('aurum.sync');
if(S.vault) S.pf=[];
S.syncState={status:S.sync?'idle':'off', at:null, msg:''};
S.pf.forEach(i=>{ if(!i.id) i.id=newId(); if(!i.updated) i.updated=1; });
async function vaultDerive(pass,salt,iter){ if(!(window.crypto&&crypto.subtle)) throw new Error('This browser cannot encrypt here (open the site over https)'); const base=await crypto.subtle.importKey('raw',TE.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']); }
async function seal(obj,key=S.vaultKey){ const iv=crypto.getRandomValues(new Uint8Array(12)); const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,TE.encode(JSON.stringify(obj)))); return {iv:toB64(iv),ct:toB64(ct)}; }
async function unseal(box,key=S.vaultKey){ return JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:fromB64(box.iv)},key,fromB64(box.ct)))); }
const vaultLocked=()=>!!S.vault&&!S.vaultKey;
// Vault v2: a random data key encrypts the data; the passcode and (optionally) a Face ID passkey each "wrap" that key.
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const importDEK=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function useDEK(raw){ S.dekRaw=raw; S.vaultKey=await importDEK(raw); }
async function loadVaultData(){ const pe=load('portfolio.enc',null), se=load('sync.enc',null);
  S.pf=pe?await unseal(pe):[]; S.sync=se?await unseal(se):null; S.syncState={status:S.sync?'idle':'off',at:null,msg:''}; }
async function wrapPass(pass){ const salt=rnd(16), iter=310000, kek=await vaultDerive(pass,salt,iter); return {salt:toB64(salt),iter,box:await seal(toB64(S.dekRaw),kek)}; }
async function vaultCreate(pass){   // new vault, or a new passcode for the current one (keeps Face ID)
  if(!S.vaultKey||!S.dekRaw) await useDEK(rnd(32));
  const face=S.vault&&S.vault.v===2?S.vault.face:undefined;
  S.vault={v:2,pass:await wrapPass(pass),face,check:await seal('aurum')}; save('vault',S.vault);
  await savePf(); await saveSync(S.sync);
}
async function vaultUnlock(pass){
  try{
    if(S.vault.v!==2){                       // v1 vault: key came straight from the passcode → upgrade to v2
      const key=await vaultDerive(pass,fromB64(S.vault.salt),S.vault.iter);
      if(await unseal(S.vault.check,key)!=='aurum') return false;
      S.vaultKey=key; await loadVaultData(); S.vaultKey=null; S.dekRaw=null;
      await vaultCreate(pass); return true;
    }
    const kek=await vaultDerive(pass,fromB64(S.vault.pass.salt),S.vault.pass.iter);
    await useDEK(fromB64(await unseal(S.vault.pass.box,kek)));
  }catch(e){ S.vaultKey=null; S.dekRaw=null; return false; }
  await loadVaultData(); return true;
}
/* ----- Face ID / Touch ID unlock via a passkey with the WebAuthn PRF extension ----- */
async function faceAvailable(){
  try{ if(!window.PublicKeyCredential||!crypto.subtle) return false;
    if(PublicKeyCredential.getClientCapabilities){ const c=await PublicKeyCredential.getClientCapabilities(); if(c&&c['extension:prf']===false) return false; }
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }catch(e){ return false; }
}
async function prfKEK(out){ const base=await crypto.subtle.importKey('raw',out,'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:TE.encode('aurum my gold face id')},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']); }
async function prfGet(credId,salt){
  const cred=await navigator.credentials.get({publicKey:{challenge:rnd(32),rpId:location.hostname,userVerification:'required',timeout:60000,
    allowCredentials:credId?[{type:'public-key',id:credId}]:[],extensions:{prf:{eval:{first:salt}}}}});
  const r=cred.getClientExtensionResults().prf; if(!r||!r.results||!r.results.first) throw new Error('This device can’t use Face ID to unlock encrypted data. It needs iOS 18.4 or newer, or macOS 15 with iCloud Keychain.');
  return {out:new Uint8Array(r.results.first),id:new Uint8Array(cred.rawId)};
}
async function faceEnroll(){
  if(!S.vaultKey||!S.dekRaw) throw new Error('Unlock with your passcode first');
  const salt=rnd(32), dev=/iPhone|iPad/.test(navigator.userAgent)?'iPhone':/Mac/.test(navigator.userAgent)?'Mac':'device';
  const cred=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Aurum',id:location.hostname},
    user:{id:rnd(16),name:`Aurum · My gold (${dev})`,displayName:`Aurum · My gold (${dev})`},
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],timeout:60000,
    authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},
    extensions:{prf:{eval:{first:salt}}}}});
  const ext=cred.getClientExtensionResults().prf, id=new Uint8Array(cred.rawId);
  if(ext&&ext.enabled===false) throw new Error('This device can’t use Face ID to unlock encrypted data. It needs iOS 18.4 or newer, or macOS 15 with iCloud Keychain.');
  let out=ext&&ext.results&&ext.results.first?new Uint8Array(ext.results.first):null;
  if(!out) out=(await prfGet(id,salt)).out;      // some devices only return the secret on sign-in: confirm once more
  S.vault.face={credId:toB64(id),salt:toB64(salt),box:await seal(toB64(S.dekRaw),await prfKEK(out))}; save('vault',S.vault);
}
async function faceUnlock(){
  const f=S.vault.face, r=await prfGet(fromB64(f.credId),fromB64(f.salt));
  await useDEK(fromB64(await unseal(f.box,await prfKEK(r.out)))); await loadVaultData();
}
function faceRemove(){ if(S.vault){ delete S.vault.face; save('vault',S.vault); } }
function vaultLock(){ if(!S.vault) return; S.vaultKey=null; S.dekRaw=null; S.pf=[]; S.sync=null; S.syncState={status:'off'}; document.querySelectorAll('.drawer.on').forEach(d=>d.classList.remove('on')); renderPortfolio(); }
function vaultReset(){ ['vault','portfolio.enc','sync.enc','portfolio','sync'].forEach(k=>localStorage.removeItem('aurum.'+k)); S.vault=null; S.vaultKey=null; S.dekRaw=null; S.pf=[]; S.sync=null; S.syncState={status:'off'}; }
async function vaultOff(){ const pf=S.pf, sy=S.sync; ['vault','portfolio.enc','sync.enc'].forEach(k=>localStorage.removeItem('aurum.'+k)); S.vault=null; S.vaultKey=null; S.dekRaw=null; S.pf=pf; await savePf(); await saveSync(sy); }
async function savePf(){ if(S.vault){ if(!S.vaultKey) return; save('portfolio.enc',await seal(S.pf)); localStorage.removeItem('aurum.portfolio'); } else save('portfolio',S.pf); }
async function saveSync(cfg){ S.sync=cfg; localStorage.removeItem('aurum.sync'); if(S.vault){ if(!S.vaultKey) return; if(cfg) save('sync.enc',await seal(cfg)); else localStorage.removeItem('aurum.sync.enc'); } }
let hiddenAt=0; document.addEventListener('visibilitychange',()=>{ if(document.hidden) hiddenAt=Date.now(); else if(S.vaultKey&&hiddenAt&&Date.now()-hiddenAt>15*60000) vaultLock(); });

/* ---------- sync: holdings, sales, pricing settings and alerts via a private GitHub repo ---------- */
function pfMerge(a,b){ const m=new Map(); for(const it of [...a,...b]){ const o=m.get(it.id); if(!o||(it.updated||0)>(o.updated||0)) m.set(it.id,it); } return [...m.values()]; }
function pfChanged(){ savePf(); renderPortfolio(); syncSoon(); }
const b64e=str=>btoa(unescape(encodeURIComponent(str)));
const b64d=b=>decodeURIComponent(escape(atob(b.replace(/\s/g,''))));
async function gh(path,opt={}){
  return fetch('https://api.github.com/repos/'+encodeURIComponent(S.sync.owner)+'/'+encodeURIComponent(S.sync.repo)+path,{cache:'no-store',...opt,
    headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+S.sync.token,...(opt.headers||{})}});
}
const KEY_HELP='Create a new key at github.com/settings/personal-access-tokens and reconnect.';
async function syncPull(){
  const r=await gh('/contents/portfolio.json?t='+Date.now());
  if(r.status===404) return {items:[],alerts:[],settings:null,sha:null};
  if(!r.ok) throw new Error(r.status===401?'The access key was rejected. It may have expired. '+KEY_HELP:r.status===403?'The key has no access to this repo':'GitHub error '+r.status);
  const j=await r.json(); let d={}; try{ d=JSON.parse(b64d(j.content)); }catch(e){}
  return {items:d.items||[],alerts:d.alerts||[],settings:d.settings||null,sha:j.sha};
}
async function syncPush(data,sha){
  const body={message:'Update portfolio '+new Date().toISOString(),content:b64e(JSON.stringify({app:'aurum',version:3,updated:new Date().toISOString(),...data},null,1))};
  if(sha) body.sha=sha;
  return gh('/contents/portfolio.json',{method:'PUT',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}});
}
let syncBusy=false, syncAgain=false, syncTimer=null;
function syncSoon(){ if(!S.sync||vaultLocked()) return; clearTimeout(syncTimer); syncTimer=setTimeout(syncNow,600); }
async function syncNow(){
  if(!S.sync||vaultLocked()) return; if(syncBusy){ syncAgain=true; return; }
  syncBusy=true; S.syncState={...S.syncState,status:'busy'}; syncBadge();
  try{
    for(let attempt=0;attempt<3;attempt++){
      const remote=await syncPull();
      const merged=pfMerge(remote.items,S.pf), alerts=pfMerge(remote.alerts,S.alerts);
      if(remote.settings&&remote.settings.updated>S.cfgUpdated) applyCfg(remote.settings.cfg,remote.settings.updated);
      const changedLocal=JSON.stringify(merged)!==JSON.stringify(S.pf);
      S.pf=merged; await savePf(); if(changedLocal) renderPortfolio();
      if(JSON.stringify(alerts)!==JSON.stringify(S.alerts)){ S.alerts=alerts; save('alerts',S.alerts); renderAlerts(); }
      const settings={cfg:S.cfg,updated:S.cfgUpdated};
      if(JSON.stringify(merged)===JSON.stringify(remote.items)&&JSON.stringify(alerts)===JSON.stringify(remote.alerts)&&(remote.settings?.updated||0)>=S.cfgUpdated) break;
      const r=await syncPush({items:merged,alerts,settings},remote.sha);
      if(r.ok) break;
      if(r.status===409||r.status===422) continue;
      throw new Error(r.status===401?'The access key was rejected. It may have expired. '+KEY_HELP:r.status===403||r.status===404?'The key can read but not write. Set Contents to "Read and write".':'GitHub error '+r.status);
    }
    S.syncState={status:'ok',at:new Date(),msg:''};
  }catch(e){ S.syncState={status:'err',at:new Date(),msg:e.message||String(e)}; }
  syncBusy=false; syncBadge(); renderSyncPanel();
  if(syncAgain){ syncAgain=false; syncSoon(); }
}
function syncBadge(){
  const d=$('pfSyncDot'), t=$('pfSyncTxt'); if(!d) return; const st=S.syncState.status;
  d.className='sdot '+({ok:'ok',err:'err',busy:'busy'}[st]||'');
  t.textContent=st==='off'?'Sync':st==='busy'?'Syncing…':st==='err'?'Sync error':'Synced';
}
function openSync(){ renderSyncPanel(); openDrawer('syncDrawer'); }
const passFields=`<div class="row2"><label>Passcode<input name="pass" type="password" autocomplete="new-password" minlength="6" required></label><label>Repeat passcode<input name="pass2" type="password" autocomplete="new-password" minlength="6" required></label></div><span class="hint">At least 6 characters. Longer is stronger. It can't be recovered, but Sync can restore your holdings.</span>`;
function passOK(f,errEl){ if(f.pass.value.length<6){ errEl.textContent='Use at least 6 characters'; return false; } if(f.pass.value!==f.pass2.value){ errEl.textContent='The passcodes don’t match'; return false; } return true; }
function renderSyncPanel(){
  const el=$('syncBody'); if(!el) return; const c=S.sync, st=S.syncState;
  if(vaultLocked()){ el.innerHTML='<p style="color:var(--muted);font-size:13px;margin-top:10px">Unlock My gold first.</p>'; return; }
  const lock=S.vault?`<div class="set"><h4>Passcode lock · on</h4><p class="note" style="margin-top:0">Your Sync key and holdings are encrypted on this device. My gold locks when you reload and after 15 minutes in the background.</p>
      <div class="faceRow" id="faceRow">${S.vault&&S.vault.face?'<p style="font-size:13px;margin:0 0 10px">◉ <b>Face ID unlock · on</b> on this device. Your passcode still works as a backup.</p><button class="btn ghost" id="faceOff" style="margin-bottom:12px">Remove Face ID</button>':'<button class="btn" id="faceOn" style="margin-bottom:12px" hidden>◉ Set up Face ID unlock</button><p class="err" id="faceErr" role="alert"></p>'}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" id="vLock">Lock now</button><button class="btn ghost" id="vChange">Change passcode</button><button class="btn ghost" id="vOff">Turn off</button></div>
      <form class="form" id="vChangeForm" hidden>${passFields}<div><button class="btn" type="submit">Save new passcode</button></div><p class="err" id="vErr"></p></form></div>`
    :`<div class="set"><h4>Passcode lock · off</h4><p class="note" style="margin-top:0">A passcode encrypts your Sync key and holdings on this device. Without one, the Sync key is kept only until you close the app.</p>
      <form class="form" id="vOnForm">${passFields}<div><button class="btn" type="submit">Turn on</button></div><p class="err" id="vErr"></p></form></div>`;
  const sync=c?`<div class="set"><h4>Sync · connected</h4><p class="note" style="margin-top:0">Private repo <b style="color:var(--text)">${esc(c.owner)}/${esc(c.repo)}</b>${c.added?' · key added '+new Date(c.added).toLocaleDateString(LOC(),{dateStyle:'medium'}):''}. Holdings, sales, pricing settings and price alerts are kept in step on every device.</p>
      <p style="font-size:13px">${st.status==='err'?`<span class="err">⚠ ${esc(st.msg)}</span>`:st.status==='busy'?'Syncing…':st.at?'Last synced '+st.at.toLocaleTimeString(LOC(), {hour:'2-digit',minute:'2-digit'}):'Not synced yet'}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button class="btn" id="syncGo">Sync now</button><button class="btn ghost" id="syncOff">Disconnect this device</button></div>
      <p class="privacy">Tip: give the GitHub key a 1-year expiry. When it expires, Sync shows an error here. Create a new key and reconnect.</p></div>`
    :`<div class="set"><h4>Sync · off</h4><p class="note" style="margin-top:0">Keeps your holdings in your private GitHub repo so every device shows the same list. Do this once on each device.</p>
      <form class="form" id="syncForm" autocomplete="off">
        <div class="row2"><label>GitHub user<input name="owner" value="ngangom01" required></label><label>Private repo<input name="repo" value="gold-portfolio-data" required></label></div>
        <label>Access key<input name="token" type="password" placeholder="github_pat_…" required autocomplete="off" spellcheck="false"><span class="hint">Fine-grained key with Contents: Read and write, for this repo only. A 1-year expiry is recommended.</span></label>
        ${S.vault?'':passFields}
        <div><button class="btn" type="submit">Connect</button></div><p id="syncErr" class="err" style="font-size:13px" role="alert"></p>
      </form></div>`;
  el.innerHTML=lock+sync;
  if($('vLock')) $('vLock').onclick=()=>{ vaultLock(); toast('Locked'); };
  if($('faceOn')) faceAvailable().then(ok=>{ if(ok&&$('faceOn')) $('faceOn').hidden=false; });
  if($('faceOn')) $('faceOn').onclick=async()=>{ $('faceErr').textContent=''; try{ await faceEnroll(); toast('Face ID unlock is on'); renderSyncPanel(); }catch(e){ $('faceErr').textContent=e.name==='NotAllowedError'?'Face ID setup was cancelled.':(e.message||String(e)); } };
  if($('faceOff')) $('faceOff').onclick=()=>{ faceRemove(); toast('Face ID unlock removed. You can also delete the "Aurum" passkey in Settings → Passwords'); renderSyncPanel(); };
  if($('vChange')) $('vChange').onclick=()=>{ $('vChangeForm').hidden=false; };
  if($('vChangeForm')) $('vChangeForm').onsubmit=async e=>{ e.preventDefault(); if(!passOK(e.target,$('vErr'))) return; await vaultCreate(e.target.pass.value); toast('Passcode changed'); renderSyncPanel(); };
  if($('vOff')) $('vOff').onclick=async()=>{ const b=$('vOff'); if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent='Tap again: holdings unencrypted, Sync key not kept'; return; } await vaultOff(); toast('Passcode lock turned off'); renderSyncPanel(); renderPortfolio(); };
  if($('vOnForm')) $('vOnForm').onsubmit=async e=>{ e.preventDefault(); if(!passOK(e.target,$('vErr'))) return; await vaultCreate(e.target.pass.value); toast('Passcode lock is on'); renderSyncPanel(); renderPortfolio(); };
  if($('syncGo')) $('syncGo').onclick=syncNow;
  if($('syncOff')) $('syncOff').onclick=async()=>{ await saveSync(null); S.syncState={status:'off'}; syncBadge(); renderSyncPanel(); toast('This device is no longer syncing'); };
  if($('syncForm')) $('syncForm').onsubmit=async e=>{ e.preventDefault(); const f=e.target; if(!S.vault&&!passOK(f,$('syncErr'))) return;
      const cfg={owner:f.owner.value.trim(),repo:f.repo.value.trim(),token:f.token.value.trim(),added:Date.now()};
      $('syncErr').textContent='Checking…'; const prev=S.sync; S.sync=cfg;
      try{ const r=await gh(''); if(!r.ok) throw new Error(r.status===401?'GitHub rejected the key. Copy it again, including github_pat_':r.status===404?'Repo not found, or the key does not include it':'GitHub error '+r.status);
        const j=await r.json(); if(!j.private) throw new Error('This repo is public. Make it private first so nobody else can see your holdings.');
        if(!S.vault) await vaultCreate(f.pass.value);
        await saveSync(cfg); S.syncState={status:'idle'}; await syncNow();
        if(S.syncState.status==='err'){ $('syncErr').textContent=S.syncState.msg; return; }
        toast('Connected. Your holdings are synced'); renderSyncPanel(); renderPortfolio();
      }catch(err){ S.sync=prev; $('syncErr').textContent=err.message; }
    };
}
function openDrawer(id){ const d=$(id); d.classList.add('on'); const h=d.querySelector('h2'); if(h){ h.tabIndex=-1; setTimeout(()=>h.focus({preventScroll:true}),40); } }

/* ---------- price alerts ---------- */
S.alerts=load('alerts',[]); S.alertSide={};
const liveAlerts=()=>S.alerts.filter(a=>!a.deleted);
function perGram(ccy){ const g=usdPerGram(); return g?conv(g,'USD',ccy):null; }
function renderAlerts(){
  const el=$('alerts'); if(!el) return; const list=liveAlerts();
  const perm=('Notification' in window)?Notification.permission:'unsupported';
  el.innerHTML=`${list.length?list.map(a=>{ const p=perGram(a.ccy), dist=p?((a.level/p-1)*100):null; return `<div class="al-row"><div><b class="num">${a.op==='<'?'Below':'Above'} ${fmt(a.level,a.ccy,a.ccy==='INR'?0:2)}/g</b><div class="s num">Now ${p?fmt(p,a.ccy,a.ccy==='INR'?0:2):'—'}${dist!=null?` · ${pct(dist,1)} away`:''}</div></div><button class="iconbtn" data-del="${esc(a.id)}" aria-label="Delete alert">✕</button></div>`; }).join(''):'<p class="note" style="margin:0 0 10px">No alerts yet. Get a message when gold crosses a price you choose.</p>'}
    <form class="al-form" id="alertForm" autocomplete="off"><select name="op" aria-label="Direction"><option value="<">Below</option><option value=">">Above</option></select><input name="level" type="text" inputmode="decimal" placeholder="Price per gram" aria-label="Price per gram" required><select name="ccy" aria-label="Currency"><option>EUR</option><option>INR</option><option>USD</option></select><button class="btn" type="submit">Add</button></form>
    ${perm==='default'?'<button class="btn ghost" id="alertPerm" style="margin-top:10px">Allow notifications</button>':''}
    <p class="note">Alerts check every 30 seconds while Aurum is open${perm==='granted'?' and show as notifications':''}. For alerts when Aurum is closed, see "Background alerts" in the README.</p>`;
  const f=$('alertForm'); f.elements.ccy.value=primary();
  f.onsubmit=e=>{ e.preventDefault(); const lv=num(f.elements.level.value,true); if(!(lv>0)){ toast('Enter a price per gram'); return; }
    S.alerts.push({id:newId(),op:f.elements.op.value,level:lv,ccy:f.elements.ccy.value,updated:Date.now()}); save('alerts',S.alerts); renderAlerts(); syncSoon(); toast('Alert added'); };
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{ const i=S.alerts.findIndex(a=>a.id===b.dataset.del); S.alerts[i]={id:b.dataset.del,deleted:true,updated:Date.now()}; save('alerts',S.alerts); renderAlerts(); syncSoon(); });
  if($('alertPerm')) $('alertPerm').onclick=async()=>{ try{ await Notification.requestPermission(); }catch(e){} renderAlerts(); };
}
function notify(title,body){
  toast(body);
  if(!('Notification' in window)||Notification.permission!=='granted') return;
  const opt={body,icon:'icons/icon-192.png',badge:'icons/favicon-32.png',tag:'aurum-alert'};
  if(navigator.serviceWorker&&navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r=>r.showNotification(title,opt)).catch(()=>{});
  else try{ new Notification(title,opt); }catch(e){}
}
function checkAlerts(){
  for(const a of liveAlerts()){ const p=perGram(a.ccy); if(p==null) continue; const side=p<a.level?'<':'>';
    const prev=S.alertSide[a.id]; S.alertSide[a.id]=side;
    if(prev&&prev!==side&&side===a.op) notify('Aurum gold alert',`Gold is ${a.op==='<'?'below':'above'} ${fmt(a.level,a.ccy,a.ccy==='INR'?0:2)}/g: now ${fmt(p,a.ccy,a.ccy==='INR'?0:2)}`); }
}

/* ---------- status, refresh, loop ---------- */
function renderStatus(){
  const open=anyOpen(), ok=!!S.spot, offline=navigator.onLine===false, age=S.spotTs?(Date.now()-S.spotTs)/60000:null;
  const stale=ok&&(offline||(open&&age>3)||(!open&&age>30));
  $('liveDot').className='dot'+(ok&&open&&!stale?' on':stale?' stale':'');
  const t=S.spotTs?S.spotTs.toLocaleTimeString(LOC(),{hour:'2-digit',minute:'2-digit'}):'';
  $('liveTxt').textContent=!ok?(offline?'Offline · no saved prices yet':'No price feed'):offline?`Offline · prices from ${t}`:stale?`Not updated since ${t}`:open?'Live · updates every 30 s':'Markets closed · last price';
  const errs=Object.entries(S.errors).filter(([k])=>!k.includes(':')||!S.spot);
  $('diag').innerHTML=`Spot: ${esc(S.spotSrc||'—')} · FX: ${esc(S.fxSrc||'—')}`+(errs.length?` · <span class="err">${esc(errs.map(e=>e[1]).join(' · '))}</span>`:'');
}
function renderAll(){
  renderStatus(); const p=S.page;
  if(p==='overview'){ renderHero(); renderFX(); renderAlerts(); }
  else if(p==='markets'){ renderMarkets(); renderCompare(); }
  else if(p==='bank'){ if(S.cb) renderCBSafe(); }
  else if(p==='portfolio'&&!document.querySelector('.drawer.on')) renderPortfolio();
}
function renderCBSafe(){ const keep=$('cbApplied')&&$('cbApplied').textContent; renderCB(); if(keep) $('cbApplied').textContent=keep; }
const active=()=>!document.hidden&&navigator.onLine!==false;
async function tickSpot(){ if(active()){ await fetchSpot(); checkAlerts(); renderAll(); } else renderStatus(); setTimeout(tickSpot, anyOpen()?30000:300000); }
async function tickFX(){ if(active()){ await fetchFX(); renderAll(); } setTimeout(tickFX, anyOpen()?60000:600000); }
let lastSlow=Date.now();
async function refreshSlow(){ lastSlow=Date.now(); await fetchLatest(); fetchHistory(); fetchCB(); }
async function refreshAll(){ const b=$('refreshBtn'); b&&b.classList.add('spin'); await Promise.all([fetchSpot(),fetchFX()]); checkAlerts(); await refreshSlow(); renderAll(); b&&b.classList.remove('spin'); toast('Prices updated'); }
$('refreshBtn').onclick=refreshAll;
window.addEventListener('online',()=>{ renderStatus(); refreshAll(); });
window.addEventListener('offline',renderStatus);

(async function init(){
  // show the last saved prices instantly, then refresh from the network
  const q=load('quote',null), fq=load('fxq',null);
  if(q&&fq){ S.spot=q.spot; S.spotSrc=q.src+' · saved'; S.spotTs=new Date(q.ts); Object.assign(S.fx,fq.fx); S.fxSrc=fq.src; }
  showPage(S.page);
  if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
  await fetchLatest();
  await Promise.all([fetchFX(), fetchSpot()]);
  checkAlerts(); renderAll();
  fetchHistory(); fetchCB();
  setTimeout(tickSpot,30000); setTimeout(tickFX,60000);
  setInterval(()=>{ if(!document.hidden&&S.page==='overview') renderTimeline(); },60000);
  setInterval(()=>{ if(S.page==='portfolio'&&active()) syncSoon(); },120000);
  setInterval(()=>{ if(!document.hidden){ renderStatus(); if(S.page==='markets') renderMarkets(); if(S.page==='overview') renderReactor(0); } },60000);
  setInterval(()=>{ if(active()) refreshSlow(); },15*60000);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ fetchSpot().then(()=>{ checkAlerts(); renderAll(); }); if(Date.now()-lastSlow>15*60000) refreshSlow(); if(S.page==='portfolio') syncSoon(); } });
})();
