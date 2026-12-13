/* Memento Food · Masonry. Adapted from React Bits, David Haz, 2026.
   https://github.com/DavidHDev/react-bits — see fx/LICENSE.md. */
const keyOf = (item) => String(item.id);

const aspectOf = (item, measured) => {
  const width = item.width ?? 0;
  const height = item.height ?? 0;
  if (width > 0 && height > 0) return height / width;
  if (measured[keyOf(item)]) return measured[keyOf(item)];
  if (height > 0) return height / 600;
  return 1;
};

const gridOf = (width, columns, columnWidth, gap) => {
  const fixed = Number(columns);
  const count =
    columns !== 'auto' && fixed > 0
      ? Math.max(1, Math.round(fixed))
      : Math.max(1, Math.floor((width + gap) / (Math.max(40, columnWidth) + gap)));
  return { count, size: Math.max(1, (width - gap * (count - 1)) / count) };
};

const place = (heights, item, grid, gap, measured, commit) => {
  const { count, size } = grid;
  const span = Math.min(count, Math.max(1, Math.round(item.span || 1)));
  let column = 0;
  let top = Infinity;
  for (let start = 0; start <= count - span; start++) {
    let y = 0;
    for (let k = start; k < start + span; k++) y = Math.max(y, heights[k]);
    if (y < top - 0.5) {
      top = y;
      column = start;
    }
  }
  const w = size * span + gap * (span - 1);
  const h = Math.max(1, w * aspectOf(item, measured));
  if (commit) for (let k = column; k < column + span; k++) heights[k] = top + h + gap;
  return { x: Math.round(column * (size + gap)), y: Math.round(top), w, h };
};

const layoutOf = (list, width, columns, columnWidth, gap, measured) => {
  const grid = gridOf(width, columns, columnWidth, gap);
  const heights = new Array(grid.count).fill(0);
  const tiles = list.map((item) => ({ item, id: keyOf(item), ...place(heights, item, grid, gap, measured, true) }));
  return { tiles, height: Math.max(0, Math.max(...heights) - gap) };
};

// Fixed dimensions keep each place in the wall reserved before decoding.
// This wall has neither lightbox nor drag handlers.
export function mountWall(root, items) {
  const tiles = items.map((item, index) => {
    const tile = document.createElement('figure');
    tile.style.setProperty('--delay', (index % 3) * 0.05 + 's');
    const img = new Image(item.width, item.height);
    img.alt = item.alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.style.objectPosition = item.position;
    img.src = item.src;
    tile.append(img);
    root.append(tile);
    return tile;
  });
  let width = 0;
  const placeAll = () => {
    if (width === root.clientWidth) return;
    width = root.clientWidth;
    const compact = width < 720;
    const layout = layoutOf(items, width, compact ? 2 : 3, 240, compact ? 8 : 14, {});
    root.style.height = Math.ceil(layout.height) + 'px';
    layout.tiles.forEach(({ x, y, w, h }, i) => {
      Object.assign(tiles[i].style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    });
  };
  placeAll();
  // A new column width also changes the height observed by the progress bar.
  // Commit outside the notification to avoid re-entering layout on rotation.
  let pending = 0;
  new ResizeObserver(() => {
    if (pending || root.clientWidth === width) return;
    pending = requestAnimationFrame(() => {
      pending = 0;
      placeAll();
    });
  }).observe(root);
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          reveal.unobserve(entry.target);
        }
    },
    { rootMargin: '0px 0px 45px' }
  );
  tiles.forEach((tile) => reveal.observe(tile));
}
