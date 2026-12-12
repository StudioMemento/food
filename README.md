# Memento Food · V7

Versione statica del 12 dicembre 2026. La cartella contiene il sito completo con 72 prodotti in otto categorie, i font locali e tutte le immagini WebP. Il progetto parte dalla versione V6.

## Pubblicazione su Vercel

Estrai l'archivio. La cartella di progetto è quella che contiene `index.html` e `vercel.json`. Usa il preset **Other**. Lascia vuoti i comandi di installazione e build e mantieni la radice come cartella di output. La V7 non richiede chiavi, variabili di ambiente o pacchetti npm.

Per provarla in locale, dalla cartella estratta esegui `python -m http.server 8000` e apri [localhost](http://localhost:8000/). Il catalogo legge due file JSON via HTTP, quindi il doppio clic su `index.html` non avvia il menù completo.

## Uso

- La chevron apre la prima categoria. La barra inferiore si mostra allo scorrimento. La borsa e la tendina della lingua sono in alto a destra.
- Nel catalogo passa il mouse sulla foto o tieni premuto per vedere gli ingredienti. Un tocco breve apre la scheda. Il pulsante **+** aggiunge il prodotto al carrello.
- Nella scheda scorri in alto per scomporre, in basso per ricomporre e lateralmente per cambiare prodotto. La miniatura centrale commuta tra le due viste. Un click o un tocco sull’immagine o sullo sfondo riporta al catalogo. Con la tastiera funzionano i tasti freccia ed Esc.
- Nel carrello la matita apre le modifiche, il cestino rimuove la riga. Quantità, varianti e note restano nel browser. Il riepilogo si può copiare o scaricare. L’esperienza è dimostrativa e non trasmette ordini o pagamenti.
- La parete fotografica utilizza nove immagini esistenti, con inquadrature adattive e senza apertura a tutto schermo né trascinamento.

## Contenuti

- `catalog.json` contiene prezzi in centesimi, ingredienti, allergeni e percorsi delle immagini. Le informazioni alimentari sono dati di esempio da validare per un eventuale uso reale.
- `config.json` contiene orari, telefono ed email dello studio. La destinazione Maps e l’indirizzo sono in `index.html`. I recapiti sono quelli della V6.
- `i18n.js` contiene le stringhe e il dizionario degli ingredienti. La navigazione supporta italiano, inglese, tedesco, francese e spagnolo. Le informative estese mantengono le versioni italiana e inglese.
- `venue.js` definisce le immagini e le proporzioni della galleria. `style.css` raccoglie gli stili. `scroll.js` controlla la barra laterale che si sovrappone alla pagina.
- `fx/` contiene gli adattamenti per questo sito di [Orb](https://reactbits.dev/c/backgrounds/orb), [Liquid Ether](https://reactbits.dev/c/backgrounds/liquid-ether) e [Masonry](https://reactbits.dev/c/components/masonry) di React Bits, David Haz. La licenza è inclusa in `fx/LICENSE.md`. Liquid Ether si attiva con il puntatore. Senza WebGL 2 rimane visibile un anello CSS. La preferenza di movimento ridotto disattiva le animazioni.

