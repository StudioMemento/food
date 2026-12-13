# Memento Food · V16

Menù dimostrativo di Memento Studio. Include 72 prodotti in otto categorie, con interfaccia in italiano, inglese, tedesco, francese e spagnolo. Le immagini WebP, i marchi in SVG e i caratteri Kaushan Script e Manrope sono locali.

## Avvio

Estrai l’archivio e usa come radice la cartella che contiene `index.html` e `vercel.json`. Su Vercel seleziona il preset **Other**. Lascia vuoti i comandi di installazione e build e usa la radice come cartella di output. Il sito è statico e si avvia senza dipendenze da installare o chiavi.

Per provare questa cartella in locale esegui `python3 -m http.server 8000` e apri [localhost](http://localhost:8000/). I moduli JavaScript e il catalogo richiedono un server HTTP. L’anteprima HTML autonoma consegnata separatamente si può invece aprire direttamente nel browser.

## Navigazione

- La barra ambra sotto la barra di navigazione mostra l’avanzamento della pagina, dalla home ai contatti. Puoi usarla con un clic, un tocco o un trascinamento. Da tastiera premi Tab per selezionarla, poi usa le frecce, Pagina su, Pagina giù, Inizio o Fine.
- Il richiamo «Scorri» è attivo nella home, nelle otto introduzioni e in fondo alla galleria. Il titolo della scheda segue la sezione o la finestra aperta.
- Seleziona il logo centrale per entrare nel menù o il titolo di una categoria per raggiungere la relativa griglia. Il marchio in alto riporta alla home. La barra a icone compare durante lo scorrimento.
- Su telefono il catalogo conserva due colonne e margini del 10%. Il fumo leggero si muove in modo indipendente a destra e a sinistra. Si estende oltre il margine e sfuma entro il 18% della larghezza dello schermo da ciascun bordo. Testi e comandi restano in primo piano.
- Su mobile fai scorrere i due loghi social. L’impasto si dora al centro dello schermo e torna crudo verso i bordi. Puoi invertire il gesto e fermarti a metà cottura. Su desktop passa il cursore su ciascun logo.
- La barra ha otto icone. Dopo gli amari puoi continuare a scorrere fino alla galleria, ai social e ai contatti. Con Tab, il comando selezionato si illumina.
- Seleziona un’immagine o un titolo per aprire il prodotto. Scorri lateralmente per passare al successivo, verso l’alto per vedere la composizione e verso il basso per tornare alla foto iniziale. La X sopra il titolo ed Esc chiudono la scheda.
- Seleziona i numeri degli allergeni per leggere quelli del prodotto. La legenda completa si può espandere nello stesso pannello.
- Il pulsante **+** aggiunge un prodotto al carrello. Il riepilogo è dimostrativo. La demo conserva carrello e lingua nel browser e non invia ordini o pagamenti. Le informative **Privacy** e **Cookie** sono in fondo alla pagina.

## Contenuti e personalizzazione

- `catalog.json` contiene le categorie, i prodotti, i prezzi in centesimi, gli ingredienti, gli allergeni e i percorsi delle immagini. Per l’uso in un locale, verificare ricette, prezzi e allergeni con il personale.
- `config.json` contiene contatti, link social e orari dello studio, dal lunedì al venerdì dalle 14 alle 18. L’indirizzo nella sezione finale apre la mappa dello studio. La foto del locale è un’immagine di progetto generata per la demo.
- `i18n.js` contiene le traduzioni del menù. `privacy.js` gestisce le due informative. `venue.js` definisce le immagini della galleria.
- `food.css` e `ink.js` definiscono i tratti e la tipografia. `scroll.js` collega la barra inferiore all’avanzamento nella pagina.
- In `fx/plume.js` il fumo e le scintille nascono dalla sagoma della scritta food. Il motore si ferma uscendo dalla home. Dove WebGL 2 non è disponibile, il video locale `plume.mp4` riproduce lo stesso effetto. Con movimento ridotto resta una singola immagine.
- Su desktop `fx/field.js` e `fx/hearth.js` generano il fuoco laterale. Su mobile `fx/haze.js` calcola il fumo usando la stessa scala orizzontale e verticale, con un bagliore tenue sulle pieghe. Le scintille al tocco rimangono in `fx/gestures.js`.
- In `fx/bread.js` lo shader calcola le superfici dell’impasto e del pane. Su mobile due immagini WebP contengono nove fasi per logo. Lo scorrimento interpola le fasi vicine e regola anche il bagliore delle scritte.
- Il cursore in `fx/splash.js` usa il movimento e la dissolvenza delle versioni 9 e 12. Il raggio è all’88% di quello originale. In `fx/trail.js` la densità della scia determina il passaggio da rame ad arancio, oro e avorio. La scia si attenua sulle foto e nei dettagli dei prodotti.
- Sui dispositivi senza WebGL 2 sono disponibili il fumo mobile e la scia calcolati in JavaScript. Con la preferenza di movimento ridotto il fondale resta fermo e la scia si disattiva.

## Crediti

La cartella `fx/` comprende adattamenti di Light Pillar, Dark Veil, Color Bends, Splash Cursor, Gradual Blur e Masonry di [React Bits](https://reactbits.dev), David Haz. La licenza è inclusa in `fx/LICENSE.md`.
