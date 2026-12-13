# Memento Food · V14

Menù dimostrativo di Memento Studio. Include 72 prodotti in otto categorie, con interfaccia in italiano, inglese, tedesco, francese e spagnolo. Le immagini WebP, i marchi in SVG e i caratteri Kaushan Script e Manrope sono locali.

## Avvio

Estrai l’archivio e usa come radice la cartella che contiene `index.html` e `vercel.json`. Su Vercel seleziona il preset **Other**. Lascia vuoti i comandi di installazione e build e usa la radice come cartella di output. Il sito è statico e si avvia senza dipendenze da installare o chiavi.

Per provare questa cartella in locale esegui `python3 -m http.server 8000` e apri [localhost](http://localhost:8000/). I moduli JavaScript e il catalogo richiedono un server HTTP. L’anteprima HTML autonoma consegnata separatamente si può invece aprire direttamente nel browser.

## Navigazione

- La barra ambra sotto la barra di navigazione mostra l’avanzamento della pagina, dalla home ai contatti. Puoi usarla con un clic, un tocco o un trascinamento. Da tastiera premi Tab per selezionarla, poi usa le frecce, Pagina su, Pagina giù, Inizio o Fine.
- Il richiamo «Scorri» è attivo nella home, nelle otto introduzioni e in fondo alla galleria. Il titolo della scheda segue la sezione o la finestra aperta.
- Seleziona il logo centrale per entrare nel menù o il titolo di una categoria per raggiungere la relativa griglia. Il marchio in alto riporta alla home. La barra a icone compare durante lo scorrimento.
- Su telefono il catalogo conserva due colonne e margini del 10%. Il fuoco laterale copre il margine e sfuma nei primi 2,25 punti percentuali della griglia. Testi e comandi restano in primo piano.
- Seleziona un’immagine o un titolo per aprire il prodotto. Scorri lateralmente per passare al successivo, verso l’alto per vedere la composizione e verso il basso per tornare alla foto iniziale. La X sopra il titolo ed Esc chiudono la scheda.
- Seleziona i numeri degli allergeni per leggere quelli del prodotto. La legenda completa si può espandere nello stesso pannello.
- Il pulsante **+** aggiunge un prodotto al carrello. Il riepilogo è dimostrativo. La demo conserva carrello e lingua nel browser e non invia ordini o pagamenti. Le informative **Privacy** e **Cookie** sono in fondo alla pagina.

## Contenuti e personalizzazione

- `catalog.json` contiene le categorie, i prodotti, i prezzi in centesimi, gli ingredienti, gli allergeni e i percorsi delle immagini. Per l’uso in un locale, verificare ricette, prezzi e allergeni con il personale.
- `config.json` contiene contatti, link social e orari dello studio, dal lunedì al venerdì dalle 14 alle 18. L’indirizzo nella sezione finale apre la mappa dello studio. La foto del locale è un’immagine di progetto generata per la demo.
- `i18n.js` contiene le traduzioni del menù. `privacy.js` gestisce le due informative. `venue.js` definisce le immagini della galleria.
- `food.css` e `ink.js` definiscono i tratti e la tipografia. `scroll.js` collega la barra inferiore all’avanzamento nella pagina.
- In `fx/plume.js` il fumo e le scintille nascono dalla sagoma della scritta food. Il motore si ferma uscendo dalla home. Dove WebGL 2 non è disponibile, il video locale `plume.mp4` riproduce lo stesso effetto. Con movimento ridotto resta una singola immagine.
- `fx/field.js` e `fx/hearth.js` generano il fuoco laterale. `fx/gestures.js` gestisce le scintille al tocco.
- `fx/trail.js` calcola il colore della scia dalla distanza dal percorso e dal tempo trascorso. La durata massima è di 880 ms. Agli incroci prevale il tratto più caldo. Lo stesso calcolo è disponibile anche senza WebGL 2. In `food.css` il metodo di fusione `lighten` protegge i dettagli luminosi. La scia si attenua sulle fotografie e si disattiva con la preferenza di movimento ridotto.

## Crediti

La cartella `fx/` comprende adattamenti di Light Pillar, Dark Veil, Color Bends, Gradual Blur e Masonry di [React Bits](https://reactbits.dev), David Haz. La licenza è inclusa in `fx/LICENSE.md`.
