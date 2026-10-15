# Memento Food · V6

Revisione del 15 ottobre 2026 sulla V5, verificata identica alla build pubblicata su mementofood.vercel.app al momento del lavoro.

## Avvio e Vercel

Sito statico completo, con immagini e font locali. La cartella che contiene `index.html` è la root del progetto: su Vercel usare il preset **Other**, senza comando di build e senza sottocartella di output. Per la prova locale: `python3 -m http.server 8000`, poi aprire `http://localhost:8000`. Non aprire l’HTML con `file://`: il catalogo usa JSON caricati tramite HTTP.

## Layout del riferimento

- Catalogo a tre colonne da 1024 px e a due colonne sotto 1024 px. Foto quadrate, titolo, allergeni, ingredienti e riga finale con pulsante «+» a sinistra e prezzo a destra. Titoli, informazioni e azioni condividono le righe della griglia: i prezzi della stessa riga restano allineati anche con liste di ingredienti diverse. Fallback senza CSS subgrid incluso.
- Il pulsante compatto conserva il nome accessibile «Aggiungi al carrello» e il tooltip nelle cinque lingue.
- A e B occupano lo stesso riquadro, senza zoom, ritagli diversi o spostamenti quando cambia lo stato.
- Nel player allergeni e ingredienti rimangono a sinistra; nome, prezzo e «+» a destra. La foto si adatta a larghezza e altezza disponibili, con un limite di 80dvh in orizzontale e 100vw in verticale. Sui viewport corti si riduce per lasciare visibili i controlli. Gli ingredienti possono sovrapporsi alla foto B, come nel riferimento, senza ricomporre la pagina.
- Tre miniature per lato e freccia centrale sopra la navbar. La distanza viene calcolata sulla sua altezza reale, compresa la safe area. La freccia centrale rimane a tre quarti dell’altezza delle miniature.

## Interazioni A/B nel catalogo

| Azione | Comportamento |
| --- | --- |
| Hover mouse | Mostra B; all’uscita torna A |
| Click breve / tap breve | Apre il player |
| Pressione di circa 230 ms | Mostra B |
| Pressione e trascinamento tra le foto | Mostra B della card sotto il puntatore o il dito |
| Rilascio touch | Torna A, senza aprire accidentalmente il player |
| Scorrimento verticale touch | Mantiene lo scroll nativo della pagina |
| Focus da tastiera | Mostra B; Invio apre il player |

Le B vengono preparate solo vicino al viewport; con risparmio dati attivo vengono caricate all’interazione. Una B non ancora disponibile lascia visibile A. Il player conserva swipe su/giù, frecce, tastiera e navigazione continua tra tutte le categorie. È stato corretto il click sulle frecce che poteva essere ignorato dopo uno swipe.

## Padding e breakpoint

`--page-pad` governa header, catalogo, testo e frecce del player e le altre sezioni. Le fotografie a tutta larghezza sono l’eccezione intenzionale.

| Larghezza | Margine laterale | Colonne catalogo |
| --- | --- | --- |
| 320–599 px | 20 px | 2 |
| 600–1023 px | 32 px | 2 |
| Da 1024 px | 5vw, minimo 40 px e massimo 80 px | 3 |
| Schermi ampi | Contenuto massimo 1440 px, centrato | 3 |

In verticale la X ha una riga sotto l’header. Regole specifiche per verticale con altezza ≤700 px e orizzontale con altezza ≤600 px. Animazioni e dissolvenze rispettano `prefers-reduced-motion`.

## Immagini WebP

Tutte le 169 immagini raster della V5 sono ora WebP. Logo e favicon rimangono SVG per mantenerli vettoriali; i font non cambiano. Nel pacchetto non sono presenti PNG o JPEG.

- Immagini complete per il player, qualità WebP 90.
- 144 immagini A/B da 640 px per le card, qualità 88.
- 72 miniature da 256 px per rail e carrello, qualità 88.
- Totale immagini, comprese le varianti: **192.576.648 → 28.453.386 byte**, riduzione **85,22%**.
- Le 385 immagini WebP finali sono state decodificate e verificate. Ogni riferimento del catalogo punta a un file esistente.

Corrette le B di **Pulled bites, Straccetti, Pepite e Fondente**. Le prime tre usavano ancora asset della composizione precedente; Fondente aveva un PNG incompleto. Le quattro B sono state rigenerate usando le rispettive A come riferimento per piatto, prospettiva, ingredienti e luce. Tutte le A sono conservate nella composizione originale e convertite di formato. Prompt in `IMAGE_NOTES_V6.md`; corrispondenze e provenienza in `asset-mapping.json`; misure in `image-optimization.json`.

## Struttura

`app.js` gestisce catalogo, player, popup, carrello e lingue. `catalog-preview.js` gestisce hover, hold, trascinamento e caricamento delle B. `v6.css` contiene la griglia e la geometria responsive di questa revisione, applicate dopo i fogli precedenti. `v4.js`, `booking.js`, `experience.js`, `interactions.js`, `polish.js` e `hours.js` mantengono le funzioni già presenti. `catalog.json` distingue `image`, `reveal`, `cardImage`, `cardReveal` e `thumbnail`.

## Funzioni mantenute

72 prodotti in un unico ciclo, categoria attiva sincronizzata e carrello personalizzabile. Home minimale interattiva, cinque lingue IT/EN/DE/FR/ES, allergeni, gallery a nove scene, navbar in vetro, particelle, tre flussi social trascinabili e chiusura con location.

Prenotazione dimostrativa con 21 tavoli, disponibilità simulate, scelta per data oppure tavolo, conferma, persistenza e cancellazione. Non vengono inviati ordini o prenotazioni; per un uso reale serve un backend condiviso. Le fotografie rappresentano il locale immaginario della demo.

Contatto: **+39 328 545 4661**. Orari in `config.json`: lunedì chiuso; martedì–giovedì 18:00–00:00; venerdì–domenica 18:00–02:00, fuso Europe/Rome. Il link Maps cerca «Memento Studio Piazza Trento 12».

## Verifica

Controlli in Chromium con otto viewport, da 320×568 a 1920×1080, incluse modalità verticale e orizzontale. Verificati geometria A/B invariata, colonne, allineamento delle card, assenza di overflow, distanza rail/navbar, hover, drag mouse, sequenze touch emulate, scroll verticale, tastiera, riduzione del movimento, cambio lingua, allergeni e aggiunta al carrello. Risultati in `verification.json`. Non si tratta di una prova su dispositivi fisici.
