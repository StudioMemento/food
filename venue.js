import { mountWall } from './fx/masonry.js';

// Aspect ratios are framing choices. All images are the original local WebPs.
const photos = [
  [
    'venue/venue-01',
    115,
    '62% 50%',
    'La sala e il bancone',
    'Dining room and bar',
    'Gastraum und Bar',
    'Salle et bar',
    'Comedor y barra',
  ],
  [
    'categories/drinks',
    76,
    '88% 55%',
    'Cocktail al bancone',
    'Cocktails at the bar',
    'Cocktails an der Bar',
    'Cocktails au bar',
    'Cócteles en la barra',
  ],
  [
    'venue/venue-04',
    97,
    '48% 50%',
    'La terrazza di sera',
    'Terrace at dusk',
    'Terrasse am Abend',
    'Terrasse au crépuscule',
    'Terraza al atardecer',
  ],
  [
    'venue/burger',
    106,
    '50% 50%',
    'Panino, patatine e birra',
    'Burger, fries and beer',
    'Burger, Pommes und Bier',
    'Burger, frites et bière',
    'Hamburguesa, patatas y cerveza',
  ],
  [
    'venue/v4/details-v4',
    82,
    '72% 45%',
    'I tavoli accanto alle vetrate',
    'Tables by the windows',
    'Fensterplätze',
    'Tables près des fenêtres',
    'Mesas junto a las ventanas',
  ],
  [
    'categories/cucina',
    80,
    '100% 52%',
    'Polpo alla griglia',
    'Grilled octopus',
    'Gegrillter Oktopus',
    'Poulpe grillé',
    'Pulpo a la parrilla',
  ],
  [
    'categories/dolci',
    98,
    '94% 50%',
    'Tiramisù e cannoli',
    'Tiramisu and cannoli',
    'Tiramisu und Cannoli',
    'Tiramisu et cannoli',
    'Tiramisú y cannoli',
  ],
  [
    'venue/v5/exterior-v5',
    95,
    '78% 50%',
    'L’ingresso di Memento Food',
    'Memento Food entrance',
    'Eingang von Memento Food',
    'Entrée de Memento Food',
    'Entrada de Memento Food',
  ],
  [
    'categories/birre',
    82,
    '100% 50%',
    'Due birre alla spina',
    'Two draught beers',
    'Zwei Fassbiere',
    'Deux bières pression',
    'Dos cervezas de barril',
  ],
];

export function venue() {
  const root = document.getElementById('wall');
  const alt = (lang) => 3 + ['it', 'en', 'de', 'fr', 'es'].indexOf(lang);
  mountWall(
    root,
    photos.map((row, id) => ({
      id,
      src: 'assets/' + row[0] + '.webp',
      width: 100,
      height: row[1],
      position: row[2],
      alt: row[alt(document.documentElement.lang)],
    }))
  );
  document.addEventListener('memento-language', (e) => {
    root.querySelectorAll('img').forEach((img, id) => (img.alt = photos[id][alt(e.detail)]));
  });
}
