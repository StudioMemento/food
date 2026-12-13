// The page owns the scroll position. Drag, keyboard and section jumps use
// the same range, including the gallery and the final address panel.
export function mountPageProgress() {
  const track = document.getElementById('page-progress');
  const fill = track.firstElementChild;
  const root = document.scrollingElement || document.documentElement;
  const clamp = value => Math.max(0, Math.min(1, value));
  let span = 0, frame = 0, drag = null, last = -1;
  function paint() {
    frame = 0;
    const y = window.scrollY;
    document.body.classList.toggle('past-hero', y > innerHeight * .28);
    // Browsers can round the maximum scroll offset to a fractional CSS pixel.
    const ratio = !span ? 0 : y >= span - .75 ? 1 : clamp(y / span);
    if (ratio === last) return;
    fill.style.transform = 'translate3d(' + (100 * ratio - 100) + '%,0,0)';
    const percent = Math.round(ratio * 100);
    if (percent !== Math.round(last * 100)) track.setAttribute('aria-valuenow', String(percent));
    last = ratio;
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function measure() {
    const next = Math.max(0, root.scrollHeight - root.clientHeight);
    const atEnd = last === 1 && !drag && window.scrollY >= Math.min(span,next) - 1;
    const changed = span !== next;
    span = next;
    // Keep the address in view after a phone rotation or a late font swap.
    if (changed && atEnd && span) jump(span);
    else queue();
  }
  const resize = new ResizeObserver(measure);
  resize.observe(document.body);
  resize.observe(root);
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('pageshow', measure);
  window.addEventListener('scroll', queue, { passive: true });
  document.fonts?.ready.then(measure);

  function jump(y) {
    window.scrollTo({ top: Math.min(span, Math.max(0,y)), behavior: 'instant' });
    queue();
  }
  function seek(x) {
    const { left, width } = track.getBoundingClientRect();
    if (!width) return;
    const inset = drag?.touch ? 10 : 4;
    const position = x - left;
    jump(position <= inset ? 0 : position >= width - inset ? span : position / width * span);
  }
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    track.classList.remove('dragging');
    if (track.hasPointerCapture(e.pointerId)) track.releasePointerCapture(e.pointerId);
  }
  track.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || !span) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, touch:e.pointerType === 'touch', pending:e.pointerType === 'touch' };
    track.setPointerCapture(e.pointerId);
    if (drag.pending) return;
    e.preventDefault();
    track.classList.add('dragging');
    seek(e.clientX);
  });
  track.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    if (drag.pending) {
      const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
      if (Math.max(dx,dy) < 6) return;
      if (dy > dx) { release(e); return; }
      drag.pending = false;
      track.classList.add('dragging');
    }
    seek(e.clientX);
  });
  track.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.pending || Math.abs(drag.y - e.clientY) < 8) seek(e.clientX);
    release(e);
  });
  track.addEventListener('lostpointercapture', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = Math.max(40, root.clientHeight * .1);
    const page = root.clientHeight * .88;
    const y = window.scrollY;
    const target = {
      Home: 0, End: span, PageUp: y - page, PageDown: y + page,
      ArrowLeft: y - step, ArrowRight: y + step,
      ArrowUp: y - step, ArrowDown: y + step
    }[e.key];
    if (typeof target !== 'number') return;
    e.preventDefault();
    jump(target);
  });
  measure();
  return measure;
}
