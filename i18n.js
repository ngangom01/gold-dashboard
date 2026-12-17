'use strict';
/* German translation layer. English is written in the app; when the language is German this file
   translates the page as it is drawn (text, placeholders, labels) and adjusts number formats. */
const DE = {
  // header & tabs
  'Live 24K gold · 999.9':'Live-Gold 24 Karat · 999,9','Connecting…':'Verbinde…','Refresh prices':'Preise aktualisieren',
  'Gold theme':'Gold-Design','Jarvis theme':'Jarvis-Design','Light theme':'Helles Design','Gold':'Gold','Jarvis':'Jarvis','Light':'Hell',
  'Show prices in':'Preise anzeigen in','Local':'Lokal','Settings':'Einstellungen','Pricing assumptions':'Preisannahmen','Pages':'Seiten',
  'Live':'Live','Markets':'Märkte','History':'Verlauf','Bank':'Bank','My gold':'Mein Gold',
  'Live · updates every 30 s':'Live · Aktualisierung alle 30 s','Markets closed · last price':'Märkte geschlossen · letzter Preis','No price feed':'Keine Preisdaten',
  'Offline · no saved prices yet':'Offline · noch keine gespeicherten Preise','Prices updated':'Preise aktualisiert',
  // overview
  'International spot · 24 carat · per gram':'Internationaler Spotpreis · 24 Karat · pro Gramm','Troy ounce':'Feinunze','Day high / low':'Tageshoch / -tief',
  'Source':'Quelle','Updated':'Aktualisiert','1 San · 2.915953 g · spot value':'1 San · 2,915953 g · Spotwert','Quantity':'Menge','Unit':'Einheit',
  'San':'San','gram':'Gramm','10 g bar':'10-g-Barren','20 g bar':'20-g-Barren','troy oz':'Feinunze','tola':'Tola',
  'Trading sessions':'Handelszeiten','Price alerts':'Preisalarme','Per gram of 24K spot':'Pro Gramm 24K-Spot','Below':'Unter','Above':'Über',
  'Price per gram':'Preis pro Gramm','Direction':'Richtung','Currency':'Währung','Add':'Hinzufügen','Delete alert':'Alarm löschen','Allow notifications':'Benachrichtigungen erlauben',
  'No alerts yet. Get a message when gold crosses a price you choose.':'Noch keine Alarme. Erhalte eine Nachricht, wenn Gold einen gewählten Preis kreuzt.',
  'Alerts check every 30 seconds while Aurum is open. For alerts when Aurum is closed, see "Background alerts" in the README.':'Alarme werden alle 30 Sekunden geprüft, solange Aurum geöffnet ist. Für Alarme bei geschlossener App siehe „Background alerts“ in der README.',
  'Alerts check every 30 seconds while Aurum is open and show as notifications. For alerts when Aurum is closed, see "Background alerts" in the README.':'Alarme werden alle 30 Sekunden geprüft, solange Aurum geöffnet ist, und als Mitteilung angezeigt. Für Alarme bei geschlossener App siehe „Background alerts“ in der README.',
  'Alert added':'Alarm hinzugefügt','Enter a price per gram':'Bitte einen Preis pro Gramm eingeben','Aurum gold alert':'Aurum Goldalarm',
  // markets
  'Bars by market':'Barren nach Markt','Buy and sell prices for 24K bars, estimated from live spot plus local duties, taxes and dealer spreads':'Kauf- und Verkaufspreise für 24K-Barren, geschätzt aus Live-Spot plus lokalen Zöllen, Steuern und Händlerspannen',
  'Product':'Produkt','Buy':'Kauf','Sell':'Verkauf','Open':'Geöffnet','Closed':'Geschlossen','/ g reference':'/ g Referenz','1 kg':'1 kg','1 oz':'1 oz',
  'Shanghai':'Shanghai','Mumbai':'Mumbai','Frankfurt':'Frankfurt','London':'London','New York':'New York',
  'Shanghai Gold Exchange · Au99.99':'Shanghai Gold Exchange · Au99,99','MCX / IBJA · 999 fine':'MCX / IBJA · 999 fein','Börse Frankfurt · Xetra-Gold':'Börse Frankfurt · Xetra-Gold',
  'LBMA OTC · fixes 10:30 & 15:00':'LBMA OTC · Fixings 10:30 & 15:00','COMEX (CME Globex)':'COMEX (CME Globex)',
  'VAT-free investment gold':'MwSt.-freies Anlagegold','Where a 10 g bar costs least':'Wo ein 10-g-Barren am günstigsten ist','Buy price, converted to euro':'Kaufpreis, umgerechnet in Euro',
  'Buy price in EUR, with rupee equivalent':'Kaufpreis in EUR, mit Rupien-Gegenwert','Buy price in INR, with euro equivalent':'Kaufpreis in INR, mit Euro-Gegenwert','Buy price in USD, with euro equivalent':'Kaufpreis in USD, mit Euro-Gegenwert',
  'Best':'Bester','lowest':'günstigste','How prices are worked out':'So werden die Preise berechnet',
  "Live spot comes from gold-api.com, with Coinbase as a backup, and exchange rates from Coinbase. Both refresh every 30–60 seconds while any market is open. Free per-exchange feeds for SGE, MCX, LBMA, Xetra and COMEX aren't available, so each market's reference price is":'Der Live-Spotpreis kommt von gold-api.com (Ersatz: Coinbase), die Wechselkurse von Coinbase. Beide werden alle 30–60 Sekunden aktualisiert, solange ein Markt geöffnet ist. Kostenlose Börsen-Feeds für SGE, MCX, LBMA, Xetra und COMEX gibt es nicht, daher ist der Referenzpreis jedes Marktes',
  ". A bar's":'. Beim Barren addiert der','buy':'Kauf','price adds the dealer premium for its size, plus VAT or GST. Its':'-Preis den Händleraufschlag für die Größe plus MwSt. oder GST. Der','sell':'Verkaufs',
  '(buy-back) price subtracts the dealer discount. Mumbai uses the 15% import duty in force since May 2026 (10% BCD + 5% AIDC) and 3% GST. Investment gold is VAT-exempt in Germany and the UK. Every assumption can be changed under ⚙. Treat these as reference estimates, not dealer quotes.':'(Rückkauf-)Preis zieht den Händlerabschlag ab. Für Mumbai gilt der seit Mai 2026 gültige Einfuhrzoll von 15 % (10 % BCD + 5 % AIDC) und 3 % GST. Anlagegold ist in Deutschland und Großbritannien mehrwertsteuerfrei. Alle Annahmen lassen sich unter ⚙ ändern. Es sind Referenzschätzungen, keine Händlerkurse.',
  // history
  'Price history':'Preisverlauf','Day':'Tag','Week':'Woche','Month':'Monat','Year':'Jahr','5 Y':'5 J','10 Y':'10 J','Last':'Letzter','Change':'Änderung','High':'Hoch','Low':'Tief','Range':'Spanne',
  'Gold price history chart':'Goldpreis-Verlaufsdiagramm','Loading history…':'Lade Verlauf…',
  'Day, week and month charts use live spot snapshots taken every 15 minutes. Year and 5-year charts use daily closes. The first fill-in may come from COMEX futures, which usually sit a few dollars an ounce above spot.':'Tag, Woche und Monat zeigen Live-Spotwerte im 15-Minuten-Takt, Jahr und mehr die Tagesschlusskurse. Die erste Befüllung kann aus COMEX-Futures stammen, die meist einige Dollar je Unze über Spot liegen.',
  'Not enough data for this range yet. It builds up every 15 minutes.':'Noch zu wenige Daten für diesen Zeitraum. Sie wachsen alle 15 Minuten.',
  // bank
  'Commerzbank vs dashboard':'Commerzbank vs. Dashboard','You buy':'Du kaufst','You sell':'Du verkaufst','vs spot':'vs. Spot','Pattern over time':'Verlauf der Aufschläge','List':'Liste',
  'Top: premium over spot when you buy. Below: discount when you sell back.':'Oben: Aufschlag auf Spot beim Kauf. Unten: Abschlag beim Rückverkauf.',
  'Use these averages for Frankfurt':'Diese Durchschnitte für Frankfurt übernehmen','About usual':'Wie üblich','Cheaper than usual':'Günstiger als üblich','Dearer than usual':'Teurer als üblich',
  "Green means Commerzbank's markup over spot is lower than usual right now. It says nothing about where the gold price itself will go.":'Grün heißt: Der Commerzbank-Aufschlag auf Spot ist gerade niedriger als üblich. Über die Richtung des Goldpreises sagt das nichts.',
  'No Commerzbank list collected yet':'Noch keine Commerzbank-Liste gesammelt','Waiting for the first Commerzbank list.':'Warte auf die erste Commerzbank-Liste.',
  // portfolio
  'Market value':'Marktwert','Buy-back value':'Rückkaufwert','+ Add':'+ Hinzufügen','Sync':'Sync','Synced':'Synchronisiert','Syncing…':'Synchronisiere…','Sync error':'Sync-Fehler','Sync between devices':'Zwischen Geräten synchronisieren',
  'Market value · all holdings':'Marktwert · alle Bestände','Buy-back value · all holdings':'Rückkaufwert · alle Bestände','Invested':'Investiert','Gain':'Gewinn','Fine gold':'Feingold','In San':'In San','Gross weight':'Bruttogewicht','Pieces':'Stück',
  'Performance':'Wertentwicklung','Today':'Heute','All time':'Gesamt','Total':'Gesamt','India':'Indien','Germany':'Deutschland','By country':'Nach Land','Paid':'Bezahlt',
  "Week, month and year compare today's value with each piece's value back then, or with its price if you bought it later. Rupee and euro totals are converted at today's rate.":'Woche, Monat und Jahr vergleichen den heutigen Wert mit dem damaligen Wert jedes Stücks bzw. mit dem Kaufpreis, falls später gekauft. Rupien- und Euro-Summen werden zum heutigen Kurs umgerechnet.',
  'Value over time':'Wert im Zeitverlauf','All':'Alle','Amount invested':'Investierter Betrag',"Uses the dashboard's price history: daily for the last year, weekly before that.":'Nutzt den Preisverlauf des Dashboards: täglich im letzten Jahr, davor wöchentlich.',
  'Holdings':'Bestände','Tap a piece to edit it':'Tippe auf ein Stück zum Bearbeiten','Bar':'Barren','Coin':'Münze','Jewellery':'Schmuck','ETF':'ETF','ETF / gold fund':'ETF / Goldfonds',
  'Tax dates follow the usual rules: in Germany, gains on physical gold and gold ETCs such as Xetra-Gold are tax-free after more than one year. In India, physical gold is long-term after 24 months (12.5%) and listed gold ETFs after 12 months. Please confirm with a tax adviser.':'Die Steuertermine folgen den üblichen Regeln: In Deutschland sind Gewinne aus physischem Gold und Gold-ETCs wie Xetra-Gold nach mehr als einem Jahr steuerfrei. In Indien gilt physisches Gold nach 24 Monaten als langfristig (12,5 %), börsennotierte Gold-ETFs nach 12 Monaten. Bitte mit einer Steuerberatung abklären.',
  '✓ Long-term (12.5%) if sold now':'✓ Langfristig (12,5 %) bei Verkauf jetzt','✓ Tax-free if sold now':'✓ Steuerfrei bei Verkauf jetzt','(ETC such as Xetra-Gold)':'(ETC wie Xetra-Gold)',
  'Sold · realised':'Verkauft · realisiert','Tap a sale to edit it':'Tippe auf einen Verkauf zum Bearbeiten','Realised total':'Realisiert gesamt',
  'Tax-free (held over 1 year)':'Steuerfrei (über 1 Jahr gehalten)','Taxable (held under 1 year)':'Steuerpflichtig (unter 1 Jahr gehalten)','Long-term · 12.5%':'Langfristig · 12,5 %','Short-term · income-tax rate':'Kurzfristig · persönlicher Steuersatz',
  'Export backup':'Backup exportieren','Import backup':'Backup importieren','Track your gold':'Verfolge dein Gold','+ Add your first piece':'+ Erstes Stück hinzufügen',
  "Add your bars, coins and jewellery in India and Germany. Enter weights in grams or San, the carat, the purchase date and what you paid in rupees or euro. The portfolio is valued live and shows how it's doing by day, week, month, year and since purchase.":'Erfasse Barren, Münzen und Schmuck in Indien und Deutschland – Gewicht in Gramm oder San, Karat, Kaufdatum und Kaufpreis in Rupien oder Euro. Das Depot wird live bewertet und zeigt die Entwicklung nach Tag, Woche, Monat, Jahr und seit Kauf.',
  "Your holdings stay on this device (encrypted if you set a passcode). With Sync they're also kept in your private repo. They're never stored in this public site's repo.":'Deine Bestände bleiben auf diesem Gerät (verschlüsselt mit Code). Mit Sync liegen sie zusätzlich in deinem privaten Repo – nie im öffentlichen Repo dieser Seite.',
  'Waiting for live prices…':'Warte auf Live-Preise…','Everything you recorded has been sold. Your realised gains are below.':'Alles Erfasste ist verkauft. Deine realisierten Gewinne stehen unten.',
  'Protect your holdings with a passcode.':'Schütze deine Bestände mit einem Code.','Set a passcode':'Code festlegen','Lock now':'Jetzt sperren','Lock My gold':'Mein Gold sperren',
  'All your apps on ngangom01.github.io share one storage area, so another app could read this data and your Sync key. A passcode encrypts both on this device.':'Alle deine Apps auf ngangom01.github.io teilen sich einen Speicherbereich – eine andere App könnte diese Daten und deinen Sync-Schlüssel lesen. Ein Code verschlüsselt beides auf diesem Gerät.',
  'My gold is locked':'Mein Gold ist gesperrt','Enter your passcode to open your holdings on this device.':'Gib deinen Code ein, um deine Bestände auf diesem Gerät zu öffnen.','Passcode':'Code','Unlock':'Entsperren','Unlocking…':'Entsperre…','Wrong passcode':'Falscher Code','Forgot passcode?':'Code vergessen?',
  'Locked':'Gesperrt','Erased. Reconnect Sync to restore your holdings':'Gelöscht. Verbinde Sync erneut, um deine Bestände wiederherzustellen',
  // forms
  'Add gold':'Gold hinzufügen','Edit gold':'Gold bearbeiten','Description':'Beschreibung','e.g. 10 g Heraeus bar, wedding necklace':'z. B. 10-g-Heraeus-Barren, Hochzeitskette',
  'Type':'Art','Kept in':'Aufbewahrt in','Weight (each piece)':'Gewicht (je Stück)','Units held':'Anteile','Gold per unit (g)':'Gold je Anteil (g)',
  'Xetra-Gold, EUWAX Gold and Sovereign Gold Bonds: 1 g. Other funds: see the factsheet.':'Xetra-Gold, EUWAX Gold und Sovereign Gold Bonds: 1 g. Andere Fonds: siehe Factsheet.',
  'Carat':'Karat','Purchase date':'Kaufdatum','Price paid (total)':'Kaufpreis (gesamt)','Note (optional)':'Notiz (optional)','Dealer, invoice no., hallmark…':'Händler, Rechnungsnr., Punze…',
  'spot × FX × (1 + local premium) × (1 + import duty)':'Spot × FX × (1 + lokaler Aufschlag) × (1 + Einfuhrzoll)',
  'Save':'Speichern','Value':'Wert','English':'English','Deutsch':'Deutsch','Delete':'Löschen','Record a sale':'Verkauf erfassen','Edit sale':'Verkauf bearbeiten','Close':'Schließen','Tap again to delete':'Zum Löschen erneut tippen',
  'Saved':'Gespeichert','Added to your portfolio':'Zum Depot hinzugefügt','Deleted':'Gelöscht','Please fill weight, date and price':'Bitte Gewicht, Datum und Preis ausfüllen',
  'Sale date':'Verkaufsdatum','Pieces sold':'Verkaufte Stück','Amount received (total, after fees)':'Erlös (gesamt, nach Gebühren)','Buyer, invoice no.…':'Käufer, Rechnungsnr.…',
  'Save sale':'Verkauf speichern','Delete sale':'Verkauf löschen','Sale recorded':'Verkauf erfasst','Sale updated':'Verkauf aktualisiert','Sale deleted':'Verkauf gelöscht',
  'Please fill date and price':'Bitte Datum und Preis ausfüllen','The sale date is before the purchase date':'Das Verkaufsdatum liegt vor dem Kaufdatum','That file is not an Aurum backup':'Diese Datei ist kein Aurum-Backup',
  // sync / passcode
  'Passcode & sync':'Code & Sync','Passcode and sync':'Code und Sync','Passcode lock · off':'Codesperre · aus','Passcode lock · on':'Codesperre · an','Turn on':'Einschalten','Turn off':'Ausschalten','Change passcode':'Code ändern',
  "All your apps on ngangom01.github.io share one storage area. A passcode encrypts your Sync key and holdings so other apps can't read them.":'Alle deine Apps auf ngangom01.github.io teilen sich einen Speicherbereich. Ein Code verschlüsselt Sync-Schlüssel und Bestände, damit andere Apps sie nicht lesen können.',
  'Your Sync key and holdings are encrypted on this device. It locks when you reload and after 15 minutes in the background.':'Sync-Schlüssel und Bestände sind auf diesem Gerät verschlüsselt. Gesperrt wird beim Neuladen und nach 15 Minuten im Hintergrund.',
  "At least 6 characters. Longer is stronger. It can't be recovered, but Sync can restore your holdings.":'Mindestens 6 Zeichen, länger ist sicherer. Er lässt sich nicht wiederherstellen, aber Sync kann deine Bestände zurückholen.',
  'Repeat passcode':'Code wiederholen','Save new passcode':'Neuen Code speichern','Use at least 6 characters':'Bitte mindestens 6 Zeichen','The passcodes don’t match':'Die Codes stimmen nicht überein',
  'Passcode changed':'Code geändert','Passcode lock is on':'Codesperre ist an','Passcode lock turned off':'Codesperre ausgeschaltet','Tap again to store unencrypted':'Erneut tippen, um unverschlüsselt zu speichern',
  'Sync · off':'Sync · aus','Sync · connected':'Sync · verbunden','Keeps your holdings in your private GitHub repo so every device shows the same list. Do this once on each device.':'Hält deine Bestände in deinem privaten GitHub-Repo, damit jedes Gerät dieselbe Liste zeigt. Einmal pro Gerät einrichten.',
  'GitHub user':'GitHub-Nutzer','Private repo':'Privates Repo','Access key':'Zugriffsschlüssel','Connect':'Verbinden','Checking…':'Prüfe…',
  'Fine-grained key with Contents: Read and write, for this repo only. A 1-year expiry is recommended.':'Fine-grained-Schlüssel mit „Contents: Read and write“, nur für dieses Repo. Empfohlen: 1 Jahr Gültigkeit.',
  'Sync now':'Jetzt synchronisieren','Disconnect this device':'Dieses Gerät trennen','Not synced yet':'Noch nicht synchronisiert','Unlock My gold first.':'Bitte zuerst Mein Gold entsperren.',
  'Tip: give the GitHub key a 1-year expiry. When it expires, Sync shows an error here. Create a new key and reconnect.':'Tipp: Gib dem GitHub-Schlüssel 1 Jahr Gültigkeit. Läuft er ab, zeigt Sync hier einen Fehler – dann neuen Schlüssel erstellen und neu verbinden.',
  'This device is no longer syncing':'Dieses Gerät synchronisiert nicht mehr','Connected. Your holdings are synced':'Verbunden. Deine Bestände sind synchronisiert',
  'This repo is public. Make it private first so nobody else can see your holdings.':'Dieses Repo ist öffentlich. Stelle es zuerst auf privat, damit niemand deine Bestände sieht.',
  'Unlock with Face ID':'Mit Face ID entsperren','or use your passcode':'oder mit deinem Code','◉ Set up Face ID unlock':'◉ Face ID einrichten','Set up Face ID unlock':'Face ID einrichten','Remove Face ID':'Face ID entfernen',
  'Face ID unlock · on':'Face-ID-Entsperrung · an','on this device. Your passcode still works as a backup.':'auf diesem Gerät. Dein Code funktioniert weiterhin als Reserve.',
  'Face ID unlock is on':'Face-ID-Entsperrung ist an','Face ID setup was cancelled.':'Face-ID-Einrichtung abgebrochen.','Face ID was cancelled. Try again or use your passcode.':'Face ID abgebrochen. Erneut versuchen oder Code verwenden.',
  'Unlock with your passcode first':'Bitte zuerst mit dem Code entsperren','Face ID failed. Use your passcode.':'Face ID fehlgeschlagen. Bitte Code verwenden.',
  'This device can’t use Face ID to unlock encrypted data. It needs iOS 18.4 or newer, or macOS 15 with iCloud Keychain.':'Dieses Gerät kann Face ID nicht zum Entschlüsseln nutzen. Nötig ist iOS 18.4 oder neuer bzw. macOS 15 mit iCloud-Schlüsselbund.',
  'Face ID unlock removed. You can also delete the "Aurum" passkey in Settings → Passwords':'Face-ID-Entsperrung entfernt. Den Passkey „Aurum“ kannst du in Einstellungen → Passwörter löschen.',
  'Your Sync key and holdings are encrypted on this device. My gold locks when you reload and after 15 minutes in the background.':'Sync-Schlüssel und Bestände sind auf diesem Gerät verschlüsselt. Mein Gold sperrt beim Neuladen und nach 15 Minuten im Hintergrund.',
  // settings
  'All values are percentages. Saved on this device.':'Alle Werte in Prozent. Synchronisiert mit Sync, sonst nur auf diesem Gerät.','Local premium':'Lokaler Aufschlag','Import duty':'Einfuhrzoll','VAT / GST on buy':'MwSt. / GST beim Kauf',
  'Dealer prem. San':'Händleraufschlag San','Dealer prem. 10 g':'Händleraufschlag 10 g','Dealer prem. 20 g':'Händleraufschlag 20 g','Buy-back discount':'Rückkaufabschlag','Reset defaults':'Standardwerte','Language':'Sprache','Theme':'Design',
};
const DE_RX = [
  [/^(\d\d:\d\d) local$/,'$1 Ortszeit'], [/^(Closes|closes) in (.+)$/,(m,a,b)=>(a[0]==="C"?"Schließt":"schließt")+" in "+durDE(b)], [/^(Opens|opens) in (.+)$/,(m,a,b)=>(a[0]==="O"?"Öffnet":"öffnet")+" in "+durDE(b)],
  [/^10 g buy\/sell spread (.+)$/,'10 g Kauf/Verkauf-Spanne $1'], [/^(\d+) lists? collected$/,'$1 Listen gesammelt'], [/^latest (.+)$/,'neueste $1'],
  [/^Buy (.+?) vs (.+?) average \((.+) pts\)$/,'Kauf $1 vs. Ø $2 ($3 Pkt.)'], [/^buy-back (.+?) vs (.+?) \((.+) pts\)$/,'Rückkauf $1 vs. $2 ($3 Pkt.)'],
  [/^Buy signal$/,'Kaufsignal'], [/^Commerzbank vs its last (\d+) lists$/,'Commerzbank vs. letzte $1 Listen'],
  [/^(Below|Above) (.+)\/g$/,(m,a,b)=>(a==='Below'?'Unter ':'Über ')+b+'/g'], [/^Now (.+)$/,'Jetzt $1'], [/^(.+) away$/,'noch $1'],
  [/^Cost of what you sell: (.+) →$/,'Kosten des Verkauften: $1 →'], [/^gain \+(.+)$/,'Gewinn +$1'], [/^loss −(.+)$/,'Verlust −$1'],
  [/^Data as of (.+)$/,'Stand $1'], [/^Paid (.+)$/,'Bezahlt $1'], [/^Received (.+)$/,'Erhalten $1'], [/^cost (.+)$/,'Kosten $1'],
  [/^(Pieces|Units) sold \(of (.+)\)$/,(m,a,b)=>(a==='Pieces'?'Verkaufte Stück':'Verkaufte Anteile')+' (von '+b+')'],
  [/^Portfolio value \((.+)\)$/,'Depotwert ($1)'], [/^Record a sale$/,'Verkauf erfassen'],
  [/^Sold (\S+) (piece|pieces|units)$/,(m,a,b)=>a+(b==='units'?' Anteile':' Stück')+' verkauft'], [/^held (\d+) days$/,'$1 Tage gehalten'],
  [/^Sold (\S+) of (\S+) (pieces|units)$/,(m,a,b,c)=>`${a} von ${b} ${c==='units'?'Anteilen':'Stück'} verkauft`], [/^cost shown for the rest$/,'Kosten für den Rest'],
  [/^Today in your time zone \((.+)\)$/,'Heute in deiner Zeitzone ($1)'], [/^(.+) g fine$/,'$1 g Feingold'], [/^(\d+) items?$/,'$1 Positionen'],
  [/^(.+) at today's rate$/,'$1 zum heutigen Kurs'], [/^(.+) per fine gram$/,'$1 pro Gramm Feingold'], [/^local prem\. (.+)$/,'lok. Aufschlag $1'], [/^duty (.+)$/,'Zoll $1'],
  [/^(.+) today$/,'$1 heute'], [/^(.+)\/g spot$/,'$1/g Spot'], [/^Average \((\d+)\)$/,'Durchschnitt ($1)'],
  [/^Tax-free from (.+?)( \(ETC such as Xetra-Gold\))?$/,(m,a,b)=>'Steuerfrei ab '+a+(b?' (ETC wie Xetra-Gold)':'')], [/^✓ Tax-free if sold now \(ETC such as Xetra-Gold\)$/,'✓ Steuerfrei bei Verkauf jetzt (ETC wie Xetra-Gold)'],
  [/^Long-term from (.+)$/,'Langfristig ab $1'], [/^Last synced (.+)$/,'Zuletzt synchronisiert $1'], [/^key added (.+?)\.? Holdings, sales, pricing settings and price alerts are kept in step on every device\.$/,'Schlüssel hinzugefügt $1. Bestände, Verkäufe, Preiseinstellungen und Alarme sind auf allen Geräten gleich.'],
  [/^\. Holdings, sales, pricing settings and price alerts are kept in step on every device\.$/,'. Bestände, Verkäufe, Preiseinstellungen und Alarme sind auf allen Geräten gleich.'],
  [/^ · key added (.+)\. Holdings, sales, pricing settings and price alerts are kept in step on every device\.$/,' · Schlüssel hinzugefügt $1. Bestände, Verkäufe, Preiseinstellungen und Alarme sind auf allen Geräten gleich.'],
  [/^Private repo$/,'Privates Repo'], [/^Not updated since (.+)$/,'Nicht aktualisiert seit $1'], [/^Offline · prices from (.+)$/,'Offline · Preise von $1'],
  [/^Imported (\d+) items?$/,'$1 Positionen importiert'], [/^You can sell up to (.+)$/,'Du kannst höchstens $1 verkaufen'], [/^You already sold (.+)\. Delete those sales first$/,'Bereits $1 verkauft. Bitte diese Verkäufe zuerst löschen'],
  [/^Gold is (below|above) (.+): now (.+)$/,(m,a,b,c)=>`Gold ist ${a==='below'?'unter':'über'} ${b}: jetzt ${c}`],
  [/^Valued at the local market price: Mumbai incl\. (.+) import duty for India, Frankfurt for Germany$/,'Bewertet zum lokalen Marktpreis: Mumbai inkl. $1 Einfuhrzoll für Indien, Frankfurt für Deutschland'],
  [/^Valued at the local dealer buy-back price: Mumbai incl\. (.+) import duty for India, Frankfurt for Germany$/,'Bewertet zum lokalen Händler-Rückkaufpreis: Mumbai inkl. $1 Einfuhrzoll für Indien, Frankfurt für Deutschland'],
  [/^Your holdings stay on this device(.*)\. They're never stored in this public site's repo\. Use Export for an extra backup\.$/,(m,a)=>'Deine Bestände bleiben auf diesem Gerät'+a.replace(', encrypted with your passcode',', verschlüsselt mit deinem Code').replace(' and in your private repo',' und in deinem privaten Repo')+'. Nie im öffentlichen Repo dieser Seite. Mit Export erstellst du ein zusätzliches Backup.'],
  [/^"You buy" is Commerzbank's Verkauf \(bank sells\), "You sell" is its Ankauf \(bank buys back\)\. Premiums are measured against the dashboard's spot price at the moment Commerzbank set its list(.*)\.$/,'„Du kaufst“ ist der Verkaufskurs der Commerzbank, „Du verkaufst“ ihr Ankaufskurs. Aufschläge beziehen sich auf den Spotpreis des Dashboards zum Zeitpunkt der Liste$1.'],
  [/^Dashboard (.+)$/,'Dashboard $1'], [/^Total · (.+)$/,'Gesamt · $1'],
  [/^Record a sale · (.+)$/,'Verkauf erfassen · $1'], [/^Edit sale · (.+)$/,'Verkauf bearbeiten · $1'],
  [/^(\d+) list(s?) collected · latest (.+)$/,'$1 Listen gesammelt · neueste $3'],
];
function durDE(t){ return t.replace(/(\d+)h (\d+)m/,'$1 Std. $2 Min.').replace(/(\d+)d (\d+)h/,'$1 T. $2 Std.').replace(/^(\d+)m$/,'$1 Min.'); }
function deNums(t){ // 12.34 g / 3.5% / +0.02 pts → German decimal comma (leaves currency strings alone)
  if(/^[+-]?\d+\.\d+$/.test(t)) return t.replace('.',',');
  return t.replace(/(\d)\.(\d+)(?=\s?(g\b|San\b|%|Pkt|pts|T\.|Std))/g,'$1,$2').replace(/(\d),(\d+)%/g,'$1,$2 %').replace(/(\d)%/g,'$1 %');
}
function trSeg(t){ if(Object.prototype.hasOwnProperty.call(DE,t)) return DE[t];
  for(const [r,x] of DE_RX){ if(r.test(t)) return t.replace(r,x); } return null; }
function trDE(t){
  if(t.startsWith('· ')) return '· '+trDE(t.slice(2));
  let r=trSeg(t);
  if(r==null&&t.includes(' · ')){ const parts=t.split(' · '), tr=parts.map(p=>trSeg(p)); if(tr.some(x=>x!=null)) r=tr.map((x,i)=>x??parts[i]).join(' · '); }
  return deNums(r??t);
}
const T=s=>S.lang==='de'?trDE(s):s;
const i18nAttrs=['placeholder','aria-label','title'];
function translateNode(n){
  if(n.nodeType===3){ const v=n.nodeValue, t=v.trim(); if(!t||!/[A-Za-z0-9]/.test(t)) return; const r=trDE(t); if(r!==t) n.nodeValue=v.replace(t,r); return; }
  if(n.nodeType!==1||n.tagName==='SCRIPT'||n.tagName==='STYLE') return;
  for(const a of i18nAttrs){ const v=n.getAttribute(a); if(v){ const r=trDE(v); if(r!==v) n.setAttribute(a,r); } }
  const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT); let c;
  while((c=w.nextNode())){ if(c.nodeType===3) translateNode(c); else for(const a of i18nAttrs){ const v=c.getAttribute(a); if(v){ const r=trDE(v); if(r!==v) c.setAttribute(a,r); } } }
}
function startI18n(){
  if(S.lang!=='de') return;
  document.documentElement.lang='de'; translateNode(document.body);
  new MutationObserver(ms=>{ for(const m of ms){ if(m.type==='characterData') translateNode(m.target); else m.addedNodes.forEach(translateNode); } })
    .observe(document.body,{childList:true,subtree:true,characterData:true});
}
