# Memento Food · V18

Menù dimostrativo di Memento Studio. Include 72 prodotti in otto categorie, con interfaccia in italiano, inglese, tedesco, francese e spagnolo. Le immagini WebP, i marchi in SVG e i caratteri Kaushan Script e Manrope sono locali.

## Avvio

Estrai l’archivio e usa come radice la cartella che contiene `index.html` e `vercel.json`. Su Vercel seleziona il preset **Other**. Lascia vuoti i comandi di installazione e build e usa la radice come cartella di output. Il sito è statico e si avvia senza dipendenze da installare o chiavi.

Per provare questa cartella in locale esegui `python3 -m http.server 8000` e apri [localhost](http://localhost:8000/). I moduli JavaScript e il catalogo richiedono un server HTTP. L’anteprima HTML autonoma consegnata separatamente si può invece aprire direttamente nel browser.

## Navigazione

- La linea ambra sotto le icone di navigazione mostra l’avanzamento della pagina, dalla home ai contatti. Puoi usarla con un clic, un tocco o un trascinamento. Da tastiera premi Tab per selezionarla, poi usa le frecce, Pagina su, Pagina giù, Inizio o Fine.
- Il richiamo «Scorri» è attivo nella home, nelle otto introduzioni e in fondo alla galleria. Il titolo della scheda segue la sezione o la finestra aperta.
- Seleziona il logo centrale per entrare nel menù o il titolo di una categoria per raggiungere la relativa griglia. Il marchio in alto riporta alla home. La barra a icone compare durante lo scorrimento.
- Il catalogo su telefono mantiene due colonne e margini del 10%. Con meno spazio ai lati, la parte più luminosa del fuoco esce gradualmente dall’inquadratura. Su mobile le volute si estendono oltre il margine e si dissolvono gradualmente seguendo la turbolenza del fumo.
- Su mobile fai scorrere i due loghi social. L’impasto si dora al centro dello schermo e torna crudo verso i bordi. Puoi invertire il gesto e fermarti a metà cottura. Su desktop passa il cursore su ciascun logo.
- La barra ha otto icone. Dopo gli amari puoi continuare a scorrere fino alla galleria, ai social e ai contatti. Con Tab, il comando selezionato si illumina.
- Seleziona un’immagine o un titolo per aprire il prodotto. Scorri lateralmente per passare al successivo, verso l’alto per vedere la composizione e verso il basso per tornare alla foto iniziale. La X sopra il titolo ed Esc chiudono la scheda.
- Gli allergeni si trovano dopo gli ingredienti e l’eventuale quantità servita. Seleziona i numeri o l’icona informativa per aprire il dettaglio del prodotto e la legenda completa. Su telefono i prezzi sono più grandi e le icone più piccole. Il pulsante rimane più ampio del simbolo.
- Le finestre seguono i margini del catalogo. Quando il contenuto è più lungo dello spazio disponibile, la barra ambra sul bordo inferiore permette di scorrere nella finestra. Puoi trascinarla, toccarla o usare i tasti di navigazione. Il titolo e la X restano visibili.
- Gli allergeni indicati per il prodotto appaiono per primi. Apri **Legenda completa** per leggere tutte le descrizioni. Il numero in un cerchio pieno identifica gli allergeni indicati per quel prodotto.
- Il pulsante **+** aggiunge un prodotto al carrello. Il riepilogo è dimostrativo. La demo conserva carrello e lingua nel browser e non invia ordini o pagamenti. Le informative **Privacy** e **Cookie** sono in fondo alla pagina.

## Contenuti e personalizzazione

- `catalog.json` contiene le categorie, i prodotti, i prezzi in centesimi, gli ingredienti, gli allergeni e i percorsi delle immagini. Per l’uso in un locale, verificare ricette, prezzi e allergeni con il personale.
- `config.json` contiene contatti, link social e orari dello studio, dal lunedì al venerdì dalle 14 alle 18. L’indirizzo nella sezione finale apre la mappa dello studio. La foto del locale è un’immagine di progetto generata per la demo.
- `i18n.js` contiene le traduzioni del menù. `privacy.js` gestisce le due informative. `venue.js` definisce le immagini della galleria.
- `food.css` e `ink.js` definiscono i tratti e la tipografia. `sheets.js` e `sheets.css` definiscono le finestre. `scroll.js` collega ciascuna barra alla sua area di scorrimento.
- In `fx/plume.js` il fumo e le scintille nascono dalla sagoma della scritta food. Il motore si ferma uscendo dalla home. Dove WebGL 2 non è disponibile, il video locale `plume.mp4` riproduce lo stesso effetto. Con movimento ridotto resta una singola immagine.
- Il fondale usa lo stesso canvas su tutti gli schermi. `fx/field.js` definisce le componenti del fuoco e `fx/hearth.js` ne mantiene il movimento durante i cambi di dimensione. La funzione `framing` applica una scala uniforme in base all’altezza e regola il ritaglio ai lati. `fx/gestures.js` gestisce le scintille al tocco.
- In `fx/bread.js` lo shader calcola le superfici dell’impasto e del pane. Su mobile due immagini WebP contengono nove fasi per logo. Lo scorrimento interpola le fasi vicine e regola anche il bagliore delle scritte.
- Il cursore in `fx/splash.js` usa il movimento e la dissolvenza delle versioni 9 e 12. Il raggio è all’88% di quello originale. In `fx/trail.js` la densità della scia determina il passaggio da rame ad arancio, oro e avorio. La scia si attenua sulle foto e nei dettagli dei prodotti.
- Senza WebGL 2, `assets/brand/ember-v17.webp` mostra un fotogramma del medesimo effetto con lo stesso ritaglio. La scia del puntatore è disponibile anche in JavaScript. Con la preferenza di movimento ridotto il fondale resta fermo e la scia si disattiva.

## Crediti

La cartella `fx/` comprende adattamenti di Light Pillar, Dark Veil, Color Bends, Splash Cursor, Gradual Blur e Masonry di [React Bits](https://reactbits.dev), David Haz. La licenza è inclusa in `fx/LICENSE.md`.
