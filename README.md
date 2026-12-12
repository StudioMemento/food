# Memento Food · V8

Menù dimostrativo di Memento Studio, aggiornato il 12 dicembre 2026. Include 72 prodotti in otto categorie, immagini WebP, caratteri locali e interfaccia in italiano, inglese, tedesco, francese e spagnolo.

## Avvio

Estrai lo ZIP e usa come radice del progetto la cartella che contiene `index.html` e `vercel.json`. Su Vercel seleziona il preset **Other**. Lascia vuoti i comandi di installazione e build e usa la radice come cartella di output. Il sito è statico e funziona senza pacchetti npm, chiavi o variabili d’ambiente.

Per un’anteprima locale, dalla cartella estratta esegui `python3 -m http.server 8000` e apri [localhost](http://localhost:8000/). Il catalogo carica i dati via HTTP. Aprire direttamente il file HTML non consente al browser di leggere i dati del menù.

## Navigazione

- Il logo in alto a sinistra riporta alla home. Il carrello e la lingua restano in alto a destra. La freccia sotto il logo centrale porta alla prima categoria.
- Il rombo a destra mostra la posizione nella pagina. Con il mouse puoi trascinarlo o fare clic lungo la traccia. Su telefono resta disponibile lo scorrimento nativo.
- Nel catalogo passa il puntatore sulla foto o tieni premuto per vedere il piatto scomposto. Un tocco breve apre la scheda. Il pulsante **+** aggiunge il prodotto al carrello.
- Nella scheda scorri verso l’alto per scomporre, verso il basso per ricomporre e lateralmente per cambiare prodotto. Anche la freccia sopra la miniatura centrale cambia vista. Un tocco sulla foto o sullo sfondo riporta al catalogo. Da tastiera usa i tasti freccia ed Esc.
- Nel carrello la matita apre le modifiche e il cestino rimuove la riga. Quantità, varianti e note restano nel browser. **Procedi** mostra le scelte e il totale. **Visita il nostro sito** apre Memento Studio in una nuova scheda. La demo non trasmette ordini, pagamenti o dati del carrello.

## Contenuti della demo

- `catalog.json` contiene prodotti, prezzi in centesimi, ingredienti, allergeni, percorsi delle immagini e frasi delle categorie. Prima di un uso reale il locale deve verificare ricette e allergeni.
- `config.json` contiene orari dimostrativi, telefono, email e collegamenti a Instagram, Facebook, Google Maps e sito dello studio. La foto di ingresso rappresenta il locale immaginario. L’indirizzo visualizzato e i collegamenti iniziali sono in `index.html`.
- `i18n.js` contiene i testi e le traduzioni degli ingredienti. Le informative estese sono disponibili in italiano e inglese.
- `venue.js` definisce le nove foto della galleria e le loro proporzioni. `style.css` contiene gli stili per catalogo, schede, cursore e finestre. `scroll.js` gestisce l’indicatore laterale.
- `fx/scene.js` controlla le particelle e gli effetti della home. Le persone che preferiscono il movimento ridotto vedono una composizione statica. Senza WebGL 2 resta visibile un anello disegnato in CSS.

## Crediti

La cartella `fx/` contiene gli adattamenti di [Orb](https://reactbits.dev/c/backgrounds/orb), [Liquid Ether](https://reactbits.dev/c/backgrounds/liquid-ether) e [Masonry](https://reactbits.dev/c/components/masonry) di React Bits, David Haz. La licenza è inclusa in `fx/LICENSE.md`. I caratteri Manrope e Kaushan Script e le immagini dei canali social sono forniti localmente.
