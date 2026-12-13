import { Ink } from './ink.js';
import { ui, localizeCatalog, locales, allergenWords } from './i18n.js';
import { initCatalogPreview } from './catalog-preview.js';
import { weeklyRows } from './hours.js';
import { mountPageProgress } from './scroll.js';
import { initPrivacy } from './privacy.js';
import { venue } from './venue.js';
const refreshProgress = mountPageProgress();
// Keep selection gestures inside editable fields, even in top-layer dialogs.
const editable = (el) => el instanceof Element && el.closest('input, textarea, [contenteditable=true]');
document.addEventListener('selectstart', (e) => {
  if (!editable(e.target)) e.preventDefault();
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && !editable(e.target)) e.preventDefault();
});
document.addEventListener('dragstart', (e) => {
  if (!editable(e.target)) e.preventDefault();
});

const mainTitle = 'Memento Food';
let returnHash = '',
  leaving = false;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const storage = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};
function updateHistory(method, state, url) {
  try {
    history[method](state, '', url);
  } catch {
    /* Standalone previews can restrict History API writes. */
  }
}
let lang = ['it', 'en', 'de', 'fr', 'es'].includes(storage.get('memento-food-language'))
  ? storage.get('memento-food-language')
  : 'it';
let data, config;
try {
  const result = await Promise.all(
    ['catalog.json', 'config.json'].map(async (path) => {
      const r = await fetch(path);
      if (!r.ok) throw Error(path);
      return r.json();
    })
  );
  [data, config] = result;
} catch (error) {
  $('#catalog').innerHTML =
    '<p class="shell loading">Il menù non è disponibile. Ricarica la pagina oppure contatta info@mementostudio.it.</p>';
  throw error;
}
localizeCatalog(data);
const { items, categories } = data;
const byId = new Map(items.map((item) => [item.id, item]));
const byCategory = Object.fromEntries(
  categories.map((cat) => [cat.id, items.filter((item) => item.category === cat.id)])
);
const player = $('#player'),
  header = $('#topbar'),
  dock = $('#dock'),
  rail = $('#thumb-rail');
const catalogPreview = initCatalogPreview($('#catalog'));
const cartDialog = $('#cart-dialog'),
  editDialog = $('#edit-dialog'),
  infoDialog = $('#info-dialog');
let group = 'food',
  currentCategory = 'panini',
  active = null,
  returnFocus = null,
  returnScroll = 0,
  revealStamp = 0;
let toastTimer,
  editKey = null;
const t = (key) => ui[lang][key] ?? key;
// Modal focus restoration must not leave a mouse-click outline on product photos.
document.documentElement.dataset.input = 'pointer';
document.addEventListener('pointerdown', () => (document.documentElement.dataset.input = 'pointer'), {
  capture: true,
  passive: true,
});
document.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Tab') document.documentElement.dataset.input = 'keyboard';
  },
  true
);
const name = (item) => item.name[lang];
const money = (cents) =>
  new Intl.NumberFormat(locales[lang], { style: 'currency', currency: 'EUR' }).format(cents / 100);

const isDouble = (item) =>
  item.category === 'panini' && item.ingredients.en.some((i) => i.startsWith('Beef patty'));
const allergens = {
  it: [
    'Cereali con glutine',
    'Crostacei',
    'Uova',
    'Pesce',
    'Arachidi',
    'Soia',
    'Latte',
    'Frutta a guscio',
    'Sedano',
    'Senape',
    'Sesamo',
    'Solfiti',
    'Lupini',
    'Molluschi',
  ],
  en: [
    'Cereals with gluten',
    'Crustaceans',
    'Eggs',
    'Fish',
    'Peanuts',
    'Soy',
    'Milk',
    'Tree nuts',
    'Celery',
    'Mustard',
    'Sesame',
    'Sulphites',
    'Lupin',
    'Molluscs',
  ],
};

Object.assign(allergens, allergenWords);
function ingredients(item) {
  return item.ingredients[lang].map((value) => `<li>${esc(value)}</li>`).join(' ');
}
function serving(item) {
  const glass = { it: 'al calice', en: 'by the glass', de: 'pro Glas', fr: 'au verre', es: 'por copa' };
  return item.serving
    ? `<p class="serving">${esc(item.serving)}${item.category === 'vini' ? ' · ' + glass[lang] : ''}</p>`
    : '';
}
function purchase(item, where) {
  const button = `<button class="add-button" data-add="${item.id}" aria-label="${esc(t('addToCart') + ' · ' + name(item))}" title="${esc(t('addToCart'))}">${icon('plus')}${icon('check')}</button>`;
  const price = `<span class="price">${money(item.priceCents)}</span>`;
  return `<div class="${where}-purchase">${where === 'player' ? price + button : button + price}</div>`;
}
function allergenBadges(item) {
  return `<button class="allergen-badges" data-allergens="${item.id}" aria-label="${esc(t('allergens') + ': ' + name(item))}">${item.allergens.length ? item.allergens.map((n) => `<span>${n}</span>`).join('') : icon('info')}</button>`;
}

function renderCard(item) {
  return `<article class="product-card" id="card-${item.id}">
  <button class="card-open" data-open="${item.id}" aria-label="${esc(t('see') + ' ' + name(item))}" aria-haspopup="dialog">
    <span class="card-photo">
      <img class="card-a" src="${item.cardImage || item.image}" alt="${esc(name(item))}" loading="lazy" decoding="async" width="640" height="640">
      <img class="card-b" data-src="${item.cardReveal || item.reveal}" alt="" aria-hidden="true" decoding="async" width="640" height="640">
    </span>
  </button>
  <div class="card-details">
    <h3 class="card-title"><button data-open="${item.id}" aria-haspopup="dialog">${esc(name(item))}</button></h3>
    ${purchase(item, 'card')}
    <div class="card-information">
      ${allergenBadges(item)}
      <ul class="card-ingredients">${ingredients(item)}</ul>
      ${serving(item)}
    </div>
  </div>
 </article>`;
}
function categoryLines(category) {
  const key = lang === 'it' ? 'headlineIt' : lang === 'en' ? 'headlineEn' : 'headline' + lang;
  const caption = category[key];
  const split = caption.indexOf('. ') + 1;
  return [caption.slice(0, split), caption.slice(split).trim()]
    .filter(Boolean)
    .map((line) => `<span>${esc(line)}</span>`)
    .join(' ');
}
function renderCatalog() {
  $('#catalog').innerHTML = categories
    .map(
      (
        c
      ) => `<section class="category-section" data-family="${c.group}" id="${c.id}" aria-labelledby="category-${c.id}">
  <div class="category-intro">
    <img class="category-image" src="assets/categories/${c.id}.webp" alt="" loading="lazy" width="1536" height="1024">
    <div class="category-copy shell">
      <div class="copy-inner">
        <a class="jump" href="#grid-${c.id}" aria-label="${esc(t('see') + ' · ' + c[lang])}">
          <h2 id="category-${c.id}" class="${c[lang].length > 9 ? 'long' : ''}">${esc(c[lang])}</h2>
          <p>${categoryLines(c)}</p>
        </a>
        <a class="category-enter enter" href="#grid-${c.id}" aria-label="${esc(t('see') + ' · ' + c[lang])}"></a>
      </div>
    </div>
  </div>
  <div class="product-grid shell" id="grid-${c.id}">${byCategory[c.id].map(renderCard).join('')}</div>
 </section>`
    )
    .join('');
  catalogPreview.refresh();
  refreshProgress();
}
let dockLanguage;
let labelTimer;
function renderDock() {
  const root = $('#dock-nav');
  if (dockLanguage !== lang) {
    dockLanguage = lang;
    const entries = [...categories.map(c => [c.id, c[lang]]), ['locale', t('venue')]];
    root.innerHTML = '<div class="mf-pictos">' + entries.map(([id,text], index) =>
      `<button class="mf-target mf-symbol" type="button" aria-label="${esc(text)}" data-category="${id}">
        ${Ink.icon(index)}<span class="mf-name">${esc(text)}</span>${Ink.mark()}
      </button>`
    ).join('') + '</div>';
  }
  for(const el of root.querySelectorAll('[data-category]')) {
    if (el.dataset.category === currentCategory) el.setAttribute('aria-current','true');
    else el.removeAttribute('aria-current');
  }
  refreshBadge();
}
const nav = $('#dock-nav');
nav.addEventListener('keydown', e => {
  const buttons = $$('[data-category]',nav);
  const position = buttons.indexOf(e.target.closest('button'));
  if (position === -1 || e.altKey || e.ctrlKey || e.metaKey) return;
  const target = {Home:0,End:buttons.length-1,ArrowRight:position+1,ArrowLeft:position-1}[e.key];
  if (target === undefined) return;
  e.stopPropagation();
  e.preventDefault();
  const next = buttons[(target+buttons.length)%buttons.length];
  next.focus({preventScroll:true});
  next.click();
});
nav.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  clearTimeout(labelTimer);
  nav.classList.add('mf-touch');
  labelTimer = setTimeout(()=>nav.classList.remove('mf-touch'),950);
}, {passive:true});
function goSection(id) {
  if (active) closePlayer(false);
  closeLanguages();
  const target = document.getElementById(id);
  if (!target) return;
  updateHistory('replaceState', {}, `#${id}`);
  // Avoid sweeping through the full menu and decoding all intermediate photos
  // when returning home or switching to a distant category.
  const distance = target.getBoundingClientRect().top;
  const far = Math.abs(distance) > innerHeight * 3;
  const behavior = reduced.matches || far ? 'instant' : 'smooth';
  if (target.matches('.category-section,.venue-section'))
    window.scrollTo({ top: distance + scrollY, behavior });
  else target?.scrollIntoView({ behavior, block: 'start' });
  const shade = $('#section-fade');
  shade.getAnimations?.().forEach((a) => a.cancel());
  if (far && !reduced.matches)
    shade.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out' });
}
// Follow the visible section until a product or a dialog takes precedence.
let sectionName = '';
const sheets = ['privacy-dialog','info-dialog','edit-dialog','cart-dialog']
  .map(id => document.getElementById(id));
function syncTitle() {
  const panel = sheets.find(el => el.open);
  const label = panel
    ? document.getElementById(panel.getAttribute('aria-labelledby'))?.textContent.trim()
    : active ? name(active) : sectionName;
  const title = label ? mainTitle + ' ' + label : mainTitle;
  if (document.title !== title) document.title = title;
}
const watchTitle = new MutationObserver(syncTitle);
for (const sheet of sheets) watchTitle.observe(sheet, { attributes:true, attributeFilter:['open'], childList:true });
let scrollPending = false;
function onScroll() {
  if (active || scrollPending) return;
  scrollPending = true;
  requestAnimationFrame(() => {
    scrollPending = false;
    if (active) return;
    let found = categories[0];
    const trigger = innerHeight * 0.4;
    sectionName = '';
    for (const c of categories) {
      if (document.getElementById(c.id).getBoundingClientRect().top >= trigger) break;
      found = c;
      sectionName = c[lang];
    }
    if ($('#locale').getBoundingClientRect().top < trigger) {
      found = { id: 'locale', group: 'venue' };
      sectionName = t('venue');
      if ($('#social').getBoundingClientRect().top < trigger) sectionName = t('follow');
      if ($('#info').getBoundingClientRect().top < trigger ||
          window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1) sectionName = t('contact');
    }
    syncTitle();
    if (currentCategory !== found.id || group !== found.group) {
      currentCategory = found.id;
      group = found.group;
      renderDock();
    }
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll, { passive: true });
window.addEventListener('pageshow', onScroll);

function preload(src) {
  const im = new Image();
  im.src = src;
  return im.decode();
}
function openPlayer(id, push = true) {
  const item = byId.get(id);
  if (!item) return;
  catalogPreview.clear();
  closeLanguages();
  const first = !player.open;
  if (first) {
    returnFocus = document.activeElement;
    returnScroll = scrollY;
    returnHash = location.hash;
    player.append($('#hearth'), $('#heat-trail'), header, dock);
    player.showModal();
  }
  active = item;
  currentCategory = item.category;
  group = categories.find((c) => c.id === item.category).group;
  player.classList.remove('revealed');
  cancelAnimationFrame(flipFrame);
  revealStamp++;
  const index = items.indexOf(item);
  const neighbour = (offset) => items[(index + offset + items.length) % items.length];
  const prevFocus = document.activeElement?.dataset.productStep;
  $('#player-content').innerHTML = `
  <div class="player-stage">
    <div class="stage-images">
      <img class="player-a" src="${item.image}" alt="${esc(name(item))}" width="1024" height="1024" draggable="false" fetchpriority="high">
      <img class="player-b" src="${item.reveal}" alt="${esc(name(item))} · ${t('ingredients')}" width="1024" height="1024" draggable="false" aria-hidden="true">
    </div>
    <button class="stage-arrow stage-prev" data-product-step="-1" aria-label="${t('previous')}">${icon('left')}</button>
    <button class="stage-arrow stage-next" data-product-step="1" aria-label="${t('next')}">${icon('right')}</button>
  </div>
  <div class="player-copy shell">
    <div class="player-heading">
      <h2 id="player-title">${esc(name(item))}</h2>
      ${purchase(item, 'player')}
      ${serving(item)}
    </div>
    <aside class="player-ingredients">
      ${allergenBadges(item)}
      <ul>${ingredients(item)}</ul>
    </aside>
  </div>`;
  rail.innerHTML = Array.from({ length: 7 }, (_, n) => {
    const other = neighbour(n - 3);
    const img = `<img src="${other.thumbnail}" alt="" width="256" height="256" draggable="false">`;
    if (n !== 3)
      return `<button class="thumb-button" data-thumb="${other.id}" aria-label="${esc(name(other))}">${img}</button>`;
    return `<button class="thumb-button thumb-center" id="reveal-control" aria-label="${esc(t('reveal'))}" aria-pressed="false" aria-current="true">
     <svg class="icon flip" viewBox="0 0 48 48" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
       <path transform="translate(0 48) scale(1 -1)" d="M2 14C10 15 17 21 23 27Q31 19 44 11C42 16 31 26 24 36L21 37Q16 28 2 16Z"/>
     </svg>${img}</button>`;
  }).join('');
  renderDock();
  $('#player-announcement').textContent = `${name(item)}, ${index + 1} / ${items.length}`;
  syncTitle();
  if (push) updateHistory(first ? 'pushState' : 'replaceState', { player: true }, `#item/${id}`);
  if (first) $('#player-close').focus({ preventScroll: true });
  if (prevFocus) $(`[data-product-step="${prevFocus}"]`)?.focus({ preventScroll: true });
  if (!navigator.connection?.saveData)
    for (const step of [1, -1]) preload(neighbour(step).image).catch(() => {});
}
function closePlayer(back = true) {
  if (!active) return;
  if (back && leaving) return;
  if (back && history.state?.player) {
    leaving = true;
    history.back();
    return;
  }
  leaving = false;
  active = null;
  cancelAnimationFrame(flipFrame);
  revealStamp++;
  closeLanguages();
  player.close();
  document.body.prepend($('#hearth'), $('#heat-trail'));
  $('#header-home').append(header);
  $('#dock-home').append(dock);
  syncTitle();
  if (location.hash.startsWith('#item/'))
    updateHistory(
      'replaceState',
      {},
      returnHash.startsWith('#item/')
        ? '#' + currentCategory
        : returnHash || location.pathname + location.search
    );
  window.scrollTo({ top: returnScroll, behavior: 'instant' });
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  catalogPreview.resume();
  onScroll();
}
function stepProduct(step) {
  if (!active) return;
  const i = items.indexOf(active);
  openPlayer(items[(i + step + items.length) % items.length].id);
}
// A single path keeps the joint intact as the vertex crosses the horizontal.
let flipFrame = 0;
function reflectChevron(button, down) {
  const line = button.querySelector('.flip path');
  const from = Number(line.dataset.axis ?? 1);
  const to = down ? -1 : 1;
  cancelAnimationFrame(flipFrame);
  const start = performance.now();
  function draw(now) {
    const t = reduced.matches || from === to ? 1 : Math.min(1, Math.max(0, now - start) / 390);
    const eased =
      t < 0.44
        ? 0.5 * (1 - Math.cos(((t / 0.44) * Math.PI) / 2))
        : t > 0.56
          ? 0.5 + 0.5 * Math.sin((((t - 0.56) / 0.44) * Math.PI) / 2)
          : 0.5;
    const axis = from + (to - from) * eased;
    line.dataset.axis = axis;
    line.setAttribute("transform", "translate(0 "+(24 + 24 * axis)+") scale(1 "+(-axis)+")");
    if (t < 1 && button.isConnected) flipFrame = requestAnimationFrame(draw);
  }
  draw(start);
}
async function setReveal(value) {
  if (!active) return;
  const button = $('#reveal-control'),
    token = ++revealStamp;
  if (value) {
    button.setAttribute('aria-busy', 'true');
    try {
      await $('.player-b', player).decode();
    } catch {
      if (token === revealStamp) {
        button.removeAttribute('aria-busy');
        toast(t('imageError'));
      }
      return;
    }
  }
  if (token !== revealStamp) return;
  reflectChevron(button, value);
  player.classList.toggle('revealed', value);
  $('.player-b', player).setAttribute('aria-hidden', String(!value));
  $('.player-a', player).setAttribute('aria-hidden', String(value));
  button.removeAttribute('aria-busy');
  button.setAttribute('aria-pressed', String(value));
  button.setAttribute('aria-label', t(value ? 'closeReveal' : 'reveal'));
}
$('#player-close').addEventListener('click', () => closePlayer());
player.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (!languageList.hidden) closeLanguages(true);
  else closePlayer();
});
window.addEventListener('popstate', () => {
  const id = location.hash.match(/^#item\/(.+)$/)?.[1];
  if (id && byId.has(id)) openPlayer(id, false);
  else closePlayer(false);
});
document.addEventListener('keydown', (e) => {
  if (!active || $('dialog.sheet[open]') || !languageList.hidden || e.defaultPrevented) return;
  const action = {
    ArrowLeft: () => stepProduct(-1),
    ArrowRight: () => stepProduct(1),
    ArrowUp: () => setReveal(true),
    ArrowDown: () => setReveal(false),
  }[e.key];
  if (action) {
    e.preventDefault();
    action();
  }
});

// A gesture belongs to the surface on which it began. Swipes never dispatch
// a second tap on the newly rendered slide or the catalogue underneath it.
let touchStart = null,
  pendingTap = null,
  swallowClick = false;
const interactive = 'button,a,input,select,textarea,label,#language,.mf-nav';
player.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  swallowClick = false;
  touchStart = null;
  pendingTap = null;
  const strip = rail.contains(e.target);
  if (!strip && e.target.closest(interactive)) return;
  touchStart = { id: e.pointerId, x: e.clientX, y: e.clientY, strip, moved: false };
});
player.addEventListener('pointermove', (e) => {
  const p = touchStart;
  if (!p || p.id !== e.pointerId) return;
  if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 11) {
    p.moved = true;
    player.setPointerCapture(e.pointerId);
  }
});
player.addEventListener('pointerup', (e) => {
  const p = touchStart;
  if (!p || p.id !== e.pointerId) return;
  touchStart = null;
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y;
  if (!p.moved && Math.hypot(dx, dy) <= 11) {
    if (e.pointerType === 'touch') pendingTap = e.target;
    return;
  }
  swallowClick = true;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 32) return;
  if (Math.abs(dy) > Math.abs(dx)) setReveal(dy < 0);
  else stepProduct(dx < 0 ? 1 : -1);
});
// Some browsers suppress their compatibility click immediately after a swipe.
// Commit a clean tap on touchend, before a new slide or the catalogue can receive it.
player.addEventListener(
  'touchend',
  (e) => {
    const target = pendingTap;
    pendingTap = null;
    if (e.touches.length || !target?.isConnected || !e.cancelable) return;
    e.preventDefault();
    swallowClick = true;
    if (typeof target.click === 'function') target.click();
    else target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  },
  { passive: false }
);
player.addEventListener('pointercancel', () => {
  touchStart = null;
  pendingTap = null;
  swallowClick = true;
});
player.addEventListener(
  'click',
  (e) => {
    if (swallowClick && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
      swallowClick = false;
      return;
    }
    if (e.target.closest(interactive) || rail.contains(e.target)) return;
    if (!languageList.hidden) {
      closeLanguages();
      return;
    }
    e.stopPropagation();
    closePlayer();
  },
  true
);

function toast(message) {
  const el = $('#toast');
  if (player.open) player.append(el);
  else document.body.append(el);
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 2300);
}
const rowKey = (row) =>
  JSON.stringify([
    row.id,
    row.variant || 'standard',
    [...row.removed].sort((a, b) => a - b),
    row.note.trim(),
  ]);
let cart = [];
try {
  const saved = JSON.parse(storage.get('memento-food-cart-v1') || '[]');
  if (Array.isArray(saved))
    cart = saved
      .filter((r) => byId.has(r.id) && Number.isInteger(r.qty) && r.qty > 0 && r.qty <= 99)
      .map((r) => ({
        id: r.id,
        qty: r.qty,
        variant: r.variant === 'double' && isDouble(byId.get(r.id)) ? 'double' : 'standard',
        removed: Array.isArray(r.removed)
          ? [
              ...new Set(
                r.removed.filter(
                  (i) => Number.isInteger(i) && i >= 0 && i < byId.get(r.id).ingredients.it.length
                )
              ),
            ]
          : [],
        note: typeof r.note === 'string' ? r.note.slice(0, 180) : '',
      }));
} catch {}
function priceOf(row) {
  return byId.get(row.id).priceCents + (row.variant === 'double' ? 400 : 0);
}
function saveCart() {
  storage.set('memento-food-cart-v1', JSON.stringify(cart));
  refreshBadge();
}
function refreshBadge() {
  const count = cart.reduce((n, r) => n + r.qty, 0);
  $$('.cart-count').forEach((el) => {
    el.textContent = count;
    el.hidden = !count;
  });
  $$('[data-cart]').forEach((el) => el.setAttribute('aria-label', `${t('cartTitle')}, ${count}`));
}
function addItem(id) {
  const row = { id, qty: 1, variant: 'standard', removed: [], note: '' };
  const found = cart.find((r) => rowKey(r) === rowKey(row));
  if (found) found.qty = Math.min(99, found.qty + 1);
  else cart.push(row);
  saveCart();
  toast(t('added'));
}
function dialogHeading(title, id) {
  return `<div class="sheet-heading"><h2 id="${id}">${esc(title)}</h2><button class="icon-button" data-close-dialog aria-label="${t('close')}">${icon('close')}</button></div>`;
}
function openCart() {
  clearTimeout(toastTimer);
  $('#toast').classList.remove('visible');
  renderCart();
  cartDialog.showModal();
}
function rowDescription(row) {
  const i = byId.get(row.id),
    parts = [];
  if (row.variant === 'double') parts.push(t('double'));
  if (row.removed.length)
    parts.push(`${t('without')} ${row.removed.map((index) => i.ingredients[lang][index]).join(', ')}`);
  if (row.note) parts.push(row.note);
  return parts.join(' · ');
}
function renderCart() {
  const oldFocus = document.activeElement;
  const previous = cartDialog.querySelectorAll('button');
  const focusIndex = Array.from(previous).indexOf(oldFocus);
  const y = cartDialog.open ? $('.cart-lines', cartDialog)?.scrollTop || 0 : 0;
  cartDialog.innerHTML =
    dialogHeading(t('cartTitle'), 'cart-title') +
    (cart.length
      ? `
  <div class="cart-lines">${cart
    .map((row, index) => {
      const item = byId.get(row.id),
        label = esc(name(item)),
        options = rowDescription(row);
      return `<article class="cart-row" data-family="${item.category}">
     <div class="cart-photo"><img src="${item.cardImage}" alt="" width="640" height="640"></div>
     <div class="cart-row-main"><h3>${label}</h3>${options ? `<p class="row-options">${esc(options)}</p>` : ''}</div>
     <span class="price">${money(priceOf(row) * row.qty)}</span>
     <div class="quantity">
       <button data-quantity="${index}" data-delta="-1" aria-label="${t('remove')} ${label}">${icon('minus')}</button>
       <output aria-label="${t('quantity')}">${row.qty}</output>
       <button data-quantity="${index}" data-delta="1" aria-label="${t('add')} ${label}" ${row.qty >= 99 ? 'disabled' : ''}>${icon('plus')}</button>
     </div>
     <div class="row-actions">
       <button class="icon-button" data-edit="${index}" title="${t('edit')}" aria-label="${t('edit')} ${label}">${icon('pen')}</button>
       <button class="icon-button" data-remove-row="${index}" title="${t('remove')}" aria-label="${t('remove')} ${label}">${icon('trash')}</button>
     </div>
   </article>`;
    })
    .join('')}</div>
  <div class="cart-foot">
    <div class="cart-total"><span>${t('total')}</span><strong aria-live="polite">${money(cart.reduce((n, r) => n + priceOf(r) * r.qty, 0))}</strong></div>
    <div class="cart-buttons">
      <button class="secondary-button" data-close-dialog>${t('continue')}</button>
      <button class="primary-button" data-summary>${t('proceed')}${icon('right')}</button>
    </div>
  </div>`
      : `<div class="cart-empty">${icon('bag')}<p>${t('empty')}</p></div><button class="primary-button" data-browse>${t('browse')} ${icon('right')}</button>`);
  const lines = $('.cart-lines', cartDialog);
  if (lines) lines.scrollTop = y;
  if (cartDialog.open && focusIndex >= 0) {
    const next = $$('button', cartDialog);
    (next[focusIndex] || next[0])?.focus({ preventScroll: true });
  }
}
function editRow(index) {
  const row = cart[index];
  if (!row) return;
  editKey = rowKey(row);
  const item = byId.get(row.id);
  editDialog.innerHTML =
    dialogHeading(name(item), 'edit-title') +
    `<form id="edit-form">${row.qty>1?'<p>'+t('editingAll')+'</p>':''}${isDouble(item) ? `<label class="field-label" for="variant">${t('variant')}</label><select id="variant" name="variant"><option value="standard" ${row.variant === 'standard' ? 'selected' : ''}>${t('standard')} · ${money(item.priceCents)}</option><option value="double" ${row.variant === 'double' ? 'selected' : ''}>${t('double')} · ${money(item.priceCents + 400)}</option></select>` : ''}<h3>${t('ingredients')}</h3><p>${t('removeIntro')}</p><div class="editor-list">${item.ingredients[lang].map((v, i) => `<label><input type="checkbox" name="ingredient" value="${i}" ${row.removed.includes(i) ? '' : 'checked'}>${esc(v)}</label>`).join('')}</div><label class="field-label" for="item-note">${t('note')}</label><textarea id="item-note" name="note" maxlength="180" placeholder="${t('notesPlaceholder')}">${esc(row.note)}</textarea><div class="cart-total"><span>${t('quantity')}</span><strong>${row.qty}</strong></div><button class="primary-button" type="submit">${t('save')}</button><button class="secondary-button" type="button" data-close-dialog>${t('cancel')}</button></form>`;
  editDialog.showModal();
}
editDialog.addEventListener('submit', (e) => {
  e.preventDefault();
  const index = cart.findIndex((r) => rowKey(r) === editKey);
  if (index < 0) {
    editDialog.close();
    return;
  }
  const row = cart[index],
    item = byId.get(row.id),
    form = new FormData(e.target),
    keep = form.getAll('ingredient').map(Number);
  const updated = {
    ...row,
    variant: form.get('variant') === 'double' && isDouble(item) ? 'double' : 'standard',
    removed: item.ingredients.it.map((_, i) => i).filter((i) => !keep.includes(i)),
    note: String(form.get('note') || '')
      .trim()
      .slice(0, 180),
  };
  cart.splice(index, 1);
  const same = cart.find((r) => rowKey(r) === rowKey(updated));
  if (same) same.qty = Math.min(99, same.qty + updated.qty);
  else cart.splice(index, 0, updated);
  saveCart();
  editDialog.close();
  renderCart();
});
function showSummary() {
  const lines = cart
    .map((row) => {
      const options = rowDescription(row);
      return `<li>
      <span class="summary-count">${row.qty} ×</span>
      <span>${esc(name(byId.get(row.id)))}${options ? `<small>${esc(options)}</small>` : ''}</span>
      <span class="summary-price">${money(priceOf(row) * row.qty)}</span>
    </li>`;
    })
    .join('');
  const total = money(cart.reduce((sum, row) => sum + priceOf(row) * row.qty, 0));
  infoDialog.classList.remove('allergen-modal');
  infoDialog.classList.add('summary-modal');
  infoDialog.innerHTML =
    dialogHeading(t('orderTitle'), 'modal-title') +
    `<p class="demo-message">${t('demoMessage')}</p>
    <ul id="order-summary" tabindex="0" aria-label="${t('orderTitle')}">${lines}</ul>
    <div class="summary-total"><span>${t('total')}</span><strong>${total}</strong></div>
    <a class="primary-button" data-studio href="${esc(config.website)}" target="_blank" rel="noopener noreferrer">
      ${t('site')}${icon('outward')}
    </a>`;
  infoDialog.showModal();
  infoDialog.scrollTop = 0;
}
const allergenDetail = {
  it: [
    'Grano, segale, orzo, avena e derivati contenenti glutine.',
    'Gamberi, scampi, granchi e altri crostacei.',
    'Uova e preparazioni che le contengono.',
    'Pesce e ingredienti a base di pesce.',
    'Arachidi e prodotti a base di arachidi.',
    'Soia, salse e preparati che la contengono.',
    'Latte e derivati, incluso il lattosio.',
    'Mandorle, nocciole, noci e altra frutta a guscio.',
    'Sedano e preparazioni che lo contengono.',
    'Senape in semi, salse e derivati.',
    'Semi e prodotti a base di sesamo.',
    'Solfiti oltre 10 mg/kg o 10 mg/l di SO₂.',
    'Lupini, farine e prodotti derivati.',
    'Cozze, vongole, calamari e altri molluschi.',
  ],
  en: [
    'Wheat, rye, barley, oats and derivatives.',
    'Shrimp, prawns, crab and other crustaceans.',
    'Eggs and preparations containing them.',
    'Fish and fish-based ingredients.',
    'Peanuts and peanut products.',
    'Soy and preparations containing soy.',
    'Milk products, including lactose.',
    'Almonds, hazelnuts, walnuts and other nuts.',
    'Celery and preparations containing it.',
    'Mustard seeds, sauces and derivatives.',
    'Sesame seeds and sesame products.',
    'Above 10 mg/kg or 10 mg/l of SO₂.',
    'Lupins, flours and derivatives.',
    'Mussels, clams, squid and other molluscs.',
  ],
};
Object.assign(allergenDetail, {
  de: [
    'Weizen, Roggen, Gerste, Hafer und glutenhaltige Erzeugnisse.',
    'Garnelen, Krabben und andere Krebstiere.',
    'Eier und daraus hergestellte Erzeugnisse.',
    'Fisch und daraus hergestellte Erzeugnisse.',
    'Erdnüsse und Erdnusserzeugnisse.',
    'Soja und daraus hergestellte Erzeugnisse.',
    'Milch und Milcherzeugnisse, einschließlich Laktose.',
    'Mandeln, Haselnüsse, Walnüsse und andere Schalenfrüchte.',
    'Sellerie und daraus hergestellte Erzeugnisse.',
    'Senfsamen, Saucen und Erzeugnisse.',
    'Sesamsamen und Sesamerzeugnisse.',
    'Über 10 mg/kg oder 10 mg/l SO₂.',
    'Lupinen, Mehl und daraus hergestellte Erzeugnisse.',
    'Muscheln, Tintenfische und andere Weichtiere.',
  ],
  fr: [
    'Blé, seigle, orge, avoine et produits contenant du gluten.',
    'Crevettes, langoustines, crabes et autres crustacés.',
    'Œufs et préparations qui en contiennent.',
    'Poisson et ingrédients à base de poisson.',
    'Arachides et produits à base d’arachides.',
    'Soja et préparations qui en contiennent.',
    'Lait et produits laitiers, y compris le lactose.',
    'Amandes, noisettes, noix et autres fruits à coque.',
    'Céleri et préparations qui en contiennent.',
    'Graines de moutarde, sauces et dérivés.',
    'Graines et produits à base de sésame.',
    'Au-delà de 10 mg/kg ou 10 mg/l de SO₂.',
    'Lupins, farines et produits dérivés.',
    'Moules, palourdes, calmars et autres mollusques.',
  ],
  es: [
    'Trigo, centeno, cebada, avena y derivados con gluten.',
    'Gambas, langostinos, cangrejos y otros crustáceos.',
    'Huevos y preparaciones que los contienen.',
    'Pescado e ingredientes a base de pescado.',
    'Cacahuetes y productos derivados.',
    'Soja y preparaciones que la contienen.',
    'Leche y derivados, incluida la lactosa.',
    'Almendras, avellanas, nueces y otros frutos de cáscara.',
    'Apio y preparaciones que lo contienen.',
    'Semillas de mostaza, salsas y derivados.',
    'Semillas de sésamo y productos derivados.',
    'Más de 10 mg/kg o 10 mg/l de SO₂.',
    'Altramuces, harinas y productos derivados.',
    'Mejillones, almejas, calamares y otros moluscos.',
  ],
});
function showAllergens(id) {
  const item = byId.get(id);
  const [list, empty, help, star] = {
    it: ['Legenda completa','Nessun allergene indicato nella demo.','Per le allergie chiedi sempre al personale.', 'Il simbolo * indica un prodotto surgelato all’origine.'],
    en: ['Full list','No allergens listed in the demo.','For allergy information, always ask staff.', '* marks a product frozen at source.'],
    de: ['Alle Allergene','In der Demo sind keine Allergene angegeben.','Bei Allergien bitte immer das Personal fragen.', '* kennzeichnet ein bereits bei der Herstellung tiefgefrorenes Produkt.'],
    fr: ['Liste complète','Aucun allergène indiqué dans la démo.', 'En cas d’allergie, demandez toujours conseil au personnel.', '* indique un produit surgelé à la source.'],
    es: ['Lista completa','No se indican alérgenos en la demo.','En caso de alergia, consulta siempre al personal.', '* indica un producto congelado en origen.']
  }[lang];
  const known = allergens[lang];
  const featured = item.allergens
    .map(n => `<li class="present"><b>${n}</b><strong>${esc(known[n-1])}</strong></li>`).join('');
  const full = known.map((label,i) => {
    const present = item.allergens.includes(i+1);
    return `<li class="${present ? 'present' : ''}"><b>${i+1}</b><strong>${esc(label)}</strong>
      <span>${esc(allergenDetail[lang][i])}${present?'<i class="sr-only">'+esc(t('present'))+'</i>':''}</span></li>`;
  }).join('');
  infoDialog.classList.remove('summary-modal');
  infoDialog.classList.add('allergen-modal');
  infoDialog.innerHTML = dialogHeading(name(item),'modal-title') +
    `<h3>${esc(t('allergens'))}</h3>
      ${featured ? '<ul class="allergen-legend quick-list">'+featured+'</ul>' : '<p>'+empty+'</p>'}
      <p class="allergen-footnote">${help}</p>
      <p>${esc(t('allergenNote'))}</p>
      <details><summary>${list}</summary><ol class="allergen-legend">${full}</ol><p>${star}</p></details>`;
  infoDialog.showModal();
  infoDialog.scrollTop = 0;
}
[cartDialog, editDialog, infoDialog].forEach((dialog) => {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    }
  });
});

const languageToggle = $('#language-toggle'),
  languageList = $('#language-list'),
  languageBar = $('#language');
function closeLanguages(focus = false) {
  languageList.hidden = true;
  languageToggle.setAttribute('aria-expanded', 'false');
  if (focus) languageToggle.focus({ preventScroll: true });
}
function openLanguages() {
  languageList.hidden = false;
  languageToggle.setAttribute('aria-expanded', 'true');
  $('[aria-pressed=true]', languageList).focus({ preventScroll: true });
}
languageToggle.addEventListener('click', () =>
  languageList.hidden ? openLanguages() : closeLanguages(true)
);
languageBar.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !languageList.hidden) {
    e.preventDefault();
    e.stopPropagation();
    closeLanguages(true);
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  if (languageList.hidden) {
    openLanguages();
    return;
  }
  const options = $$('[data-language]'),
    idx = options.indexOf(e.target);
  options[
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? options.length - 1
        : (idx + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length
  ].focus({ preventScroll: true });
});
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!languageBar.contains(e.target)) closeLanguages();
  },
  true
);
languageBar.addEventListener('focusout', (e) => {
  if (e.relatedTarget && !languageBar.contains(e.relatedTarget)) closeLanguages();
});
languageList.addEventListener('click', (e) => {
  const chosen = e.target.closest('[data-language]')?.dataset.language;
  closeLanguages(true);
  if (!chosen || chosen === lang) return;
  // Keep the first visible product in place if its translations reflow.
  const anchor = $$('.product-card,.category-intro,#locale,#social,#info').find(
    (el) => el.getBoundingClientRect().bottom > innerHeight * 0.28
  );
  const top = anchor?.getBoundingClientRect().top,
    id = anchor?.id || anchor?.parentElement?.id;
  const focusId = returnFocus?.dataset?.open;
  lang = chosen;
  storage.set('memento-food-language', lang);
  translate();
  if (scrollY > innerHeight * 0.6 && id) {
    const diff = document.getElementById(id).getBoundingClientRect().top - top;
    if (active) returnScroll += diff;
    else scrollTo({ top: scrollY + diff, behavior: 'instant' });
  }
  if (active && focusId) returnFocus = $(`[data-open="${focusId}"]`);
});

function updateHours() {
  const rows = weeklyRows(config, new Date(), lang),
    groups = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last?.hours === row.hours) last.end = row.day;
    else groups.push({ day: row.day, hours: row.hours, open: row.open });
  }
  $('#hours').innerHTML = groups
    .filter((row) => row.open || groups.length === 1)
    .map(
      (row) =>
        `<div class="hours-row"><span>${esc(row.hours)}</span> <span>${esc(row.day)}${row.end ? ' - ' + esc(row.end) : ''}</span></div>`
    )
    .join('');
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateHours();
});
function translate() {
  document.documentElement.lang = lang;
  $$('[data-copy]').forEach((el) => (el.textContent = t(el.dataset.copy)));
  $$('[data-language]').forEach((el) =>
    el.setAttribute('aria-pressed', String(el.dataset.language === lang))
  );
  $('span', languageToggle).textContent = lang.toUpperCase();
  languageToggle.setAttribute('aria-label', t('language') + ' · ' + lang.toUpperCase());
  $('#player-close').setAttribute('aria-label', t('back'));
  $('#dock-nav').setAttribute('aria-label', t('menu'));
  rail.setAttribute('aria-label', t('menu'));
  $('.hero-link').setAttribute('aria-label', 'Memento Food · ' + t('skip'));
  $('#venue-title a').setAttribute('aria-label', t('venue') + ' · ' + t('follow'));
  $('#page-progress').setAttribute('aria-label', {
    it: 'Posizione nella pagina', en: 'Page position', fr: 'Position dans la page',
    de: 'Position auf der Seite', es: 'Posición en la página'
  }[lang]);
  $('.return-home').setAttribute('aria-label', 'Memento Food · ' + t('toTop'));
  $('#address').setAttribute('aria-label', 'Piazza Trento 12 · 33085 Maniago PN');
  renderCatalog();
  $('.hero-enter').setAttribute('aria-label', t('skip'));
  $('#locale .enter').setAttribute('aria-label', t('follow'));
  const sign = Ink.cue(lang);
  $$('.enter').forEach(el => { el.innerHTML = sign; });
  renderDock();
  onScroll();
  refreshBadge();
  updateHours();
  if (active) {
    const expanded = player.classList.contains('revealed');
    openPlayer(active.id, false);
    if (expanded) setReveal(true);
  }
  document.dispatchEvent(new CustomEvent('memento-language', { detail: lang }));
}

document.addEventListener('click', async (e) => {
  const close = e.target.closest('[data-close-dialog]');
  if (close) {
    close.closest('dialog').close();
    return;
  }
  const open = e.target.closest('[data-open]');
  if (open) {
    openPlayer(open.dataset.open);
    return;
  }
  const add = e.target.closest('[data-add]');
  if (add) {
    addItem(add.dataset.add);
    add.classList.add('done');
    clearTimeout(add.feedback);
    add.feedback = setTimeout(() => add.classList.remove('done'), 850);
    return;
  }
  const allergen = e.target.closest('[data-allergens]');
  if (allergen) {
    showAllergens(allergen.dataset.allergens);
    return;
  }
  if (e.target.closest('[data-cart]')) {
    openCart();
    return;
  }

  const category = e.target.closest('[data-category]');
  if (category) {
    currentCategory = category.dataset.category;
    if (active && currentCategory !== 'locale') openPlayer(byCategory[currentCategory][0].id);
    else goSection(currentCategory);
    renderDock();
    return;
  }
  const thumb = e.target.closest('[data-thumb]');
  if (thumb) {
    openPlayer(thumb.dataset.thumb);
    return;
  }
  const step = e.target.closest('[data-product-step]');
  if (step) {
    stepProduct(Number(step.dataset.productStep));
    return;
  }
  if (e.target.closest('#reveal-control')) {
    setReveal(!player.classList.contains('revealed'));
    return;
  }
  const quantity = e.target.closest('[data-quantity]');
  if (quantity) {
    const index = Number(quantity.dataset.quantity),
      row = cart[index];
    row.qty = Math.min(99, row.qty + Number(quantity.dataset.delta));
    if (row.qty <= 0) cart.splice(index, 1);
    saveCart();
    renderCart();
    return;
  }
  const remove = e.target.closest('[data-remove-row]');
  if (remove) {
    cart.splice(Number(remove.dataset.removeRow), 1);
    saveCart();
    renderCart();
    return;
  }
  const edit = e.target.closest('[data-edit]');
  if (edit) {
    editRow(Number(edit.dataset.edit));
    return;
  }
  if (e.target.closest('[data-browse]')) {
    cartDialog.close();
    if (!active) goSection('panini');
    return;
  }
  if (e.target.closest('[data-summary]')) {
    showSummary();
    return;
  }
  const anchor = e.target.closest('a[href^="#"]');
  if (anchor) {
    const id = anchor.getAttribute('href').slice(1);
    if (document.getElementById(id)) {
      e.preventDefault();
      goSection(id);
    }
  }
});
$('#instagram').href = config.instagram;
$('#facebook').href = config.facebook;
$('#address').href = config.map;
$('.studio').href = config.website;
$('#web').href = config.website;
$('#web').textContent = config.website.replace(/^https?:\/\//, '').replace(/\/$/, '');
$('#phone').textContent = config.phoneDisplay || config.phone;
$('#phone').href = 'tel:' + config.phone;
$('#email').textContent = config.email;
$('#email').href = 'mailto:' + config.email;
translate();
venue();
initPrivacy({ config, lang });
const directItem = location.hash.match(/^#item\/([^/]+)$/)?.[1];
if (directItem && byId.has(directItem)) {
  const el = $('#card-' + directItem);
  el.scrollIntoView({ block: 'center', behavior: 'instant' });
  openPlayer(directItem, false);
} else if (location.hash) {
  const target = document.getElementById(location.hash.slice(1));
  if (target) {
    // A cold font swap can change the total height of 36 rows of dishes.
    // Keep a deep link aligned until the initial layout settles, yielding
    // immediately to any deliberate scroll or navigation.
    const entryHash = location.hash;
    const controller = new AbortController();
    const { signal } = controller;
    const release = () => controller.abort();
    for (const event of ['pointerdown','touchstart','keydown','wheel','hashchange']) {
      window.addEventListener(event, release, { once:true, passive:true, signal });
    }
    function alignEntry() {
      if (signal.aborted || active || location.hash !== entryHash) return;
      target.scrollIntoView({ behavior:'instant', block:'start' });
      refreshProgress();
      onScroll();
    }
    alignEntry();
    const stable = document.readyState==='complete' ? Promise.resolve() :
      new Promise(resolve => window.addEventListener('load',resolve,{once:true}));
    Promise.all([stable, document.fonts?.ready]).then(() => requestAnimationFrame(() => {
      alignEntry();
      release();
    }));
  }
}
onScroll();
document.addEventListener('contextmenu', (e) => {if (!editable(e.target)) e.preventDefault()});

