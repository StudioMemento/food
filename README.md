# Memento Food · V10

Menù dimostrativo di Memento Studio, aggiornato il 12 dicembre 2026. Contiene 72 prodotti in otto categorie, immagini WebP, marchi vettoriali, caratteri locali e interfaccia in italiano, inglese, tedesco, francese e spagnolo.

## Avvio

Estrai lo ZIP e usa come radice del progetto la cartella che contiene `index.html` e `vercel.json`. Su Vercel seleziona il preset **Other**. Lascia vuoti i comandi di installazione e build e usa la radice come cartella di output. Il sito è statico e funziona senza pacchetti npm, chiavi o variabili d’ambiente.

Per un’anteprima locale esegui `python3 -m http.server 8000` dalla cartella estratta e apri [localhost](http://localhost:8000/). Il browser ha bisogno di HTTP per caricare il catalogo e i moduli JavaScript.

## Luce e impaginazione

- Sui telefoni il contenuto occupa il 60% centrale. Ai due margini del 20% lo shader adatta le proporzioni del fumo allo spazio disponibile. La barra flottante e le finestre modali hanno spazio dedicato ai controlli.
- Sotto i 620 px in verticale il catalogo usa una sola colonna. Nella scheda, il nome si illumina al passaggio del mouse anche mentre il browser sta caricando la vista esplosa.
- Il contorno dell’orb, il fumo laterale e la scia del mouse usano lo stesso materiale. Nei due loghi della home solo la scritta «food» cambia luce. La parte MEMENTO resta bianca. Il disegno è vettoriale.
- `fx/flame.js` contiene le funzioni comuni per il colore e il movimento. `fx/orb.js` disegna la corona della home. Le immagini statiche in `assets/brand/` mantengono visibile la composizione durante l’avvio e quando WebGL 2 è indisponibile.

## Navigazione

- Il marchio orizzontale in alto a sinistra riporta alla home. Il carrello e la lingua restano in alto a destra. La freccia sotto il logo centrale porta alla prima categoria.
- Il rombo a destra indica la posizione nella pagina. Con il mouse puoi trascinarlo o fare clic lungo la traccia. Il telefono usa lo scorrimento nativo.
- Nel catalogo su schermo touch, il centro della foto attiva la vista esplosa entrando nel quadrato centrale. Il lato del quadrato coincide con il lato corto della finestra visibile. Possono attivarsi più prodotti della stessa riga. L’immagine e il nome si accendono insieme.
- Su desktop passa con il mouse sulla scheda o raggiungila con Tab. Un clic o un tocco breve sul nome o sull’immagine apre il player. Il pulsante **+** aggiunge il prodotto al carrello.
- Nel player scorri verso l’alto per scomporre, verso il basso per ricomporre e lateralmente per cambiare prodotto. La freccia sopra la miniatura centrale cambia vista. Un tocco sulla foto o sullo sfondo riporta al catalogo. Da tastiera usa i tasti freccia ed Esc.
- Nel carrello la matita apre le modifiche e il cestino rimuove la riga. Quantità, varianti e note restano nel browser. **Procedi** mostra le scelte e il totale. **Visita il nostro sito** apre Memento Studio. La demo non trasmette ordini, pagamenti o dati del carrello.
- Le icone social si dorano al passaggio del mouse e al focus da tastiera. Su telefono la cottura inizia quando le tessere sono in vista. Un singolo tocco apre il profilo.

## Aspetto e dati

- `assets/brand/seal.svg` è il marchio nell’orb. `signature.svg` è quello orizzontale. La firma **Concept by MEMENTO** usa `memento.svg` e rimanda a [mementostudio.it](https://mementostudio.it).
- `style.css` usa Kaushan Script per i titoli, Manrope per il testo e la variabile `--page-pad` per delimitare sia il contenuto sia la luce ai due lati. `scroll.js` gestisce l’indicatore laterale.
- `fx/scene.js` avvia gli effetti visivi. `fx/field.js` e `fx/hearth.js` combinano le due luci, la dispersione del fumo e il movimento a riposo. `fx/splash.js` gestisce la scia ambra del mouse e `fx/gradual.js` la sfocatura progressiva senza tinta.
- `fx/bread.js` calcola la superficie dell’impasto durante la cottura. A riposo il sito usa le immagini WebP dei due stati per evitare calcoli continui. Senza WebGL 2 sono disponibili il fondale statico, la corona di fumo statica e i due stati delle icone. Con movimento ridotto gli effetti restano fermi e i cambi di stato sono immediati.
- `catalog.json` contiene prodotti, prezzi in centesimi, ingredienti, allergeni, percorsi delle immagini e frasi delle categorie. Prima di un uso reale il locale deve verificare ricette e allergeni.
- `config.json` contiene i contatti e gli orari dello studio, dal lunedì al venerdì dalle 14 alle 18. Il prefisso internazionale resta nel collegamento telefonico. La foto dell’ingresso rimanda alla posizione dello studio su Maps. Il locale fotografico è un concept.
- `i18n.js` contiene i testi e le traduzioni degli ingredienti. Le informative estese sono disponibili in italiano e inglese. `venue.js` definisce le nove foto della galleria e le loro proporzioni.

## Crediti

La cartella `fx/` comprende gli adattamenti di Orb, Light Pillar, Dark Veil, Color Bends, Splash Cursor, Gradual Blur e Masonry di [React Bits](https://reactbits.dev), David Haz. La licenza è inclusa in `fx/LICENSE.md`.
