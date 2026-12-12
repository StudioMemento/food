// The root scrollbar is hidden in the document head, before the first layout.
// The page still owns vertical scrolling, keyboard input and touch momentum.
export function mountScrollCue() {
  const track = document.querySelector('#scroll-cue');
  const thumb = track.firstElementChild;
  let span = 0,
    travel = 0,
    frame = 0,
    drag = null;
  const position = () => {
    frame = 0;
    const ratio = span ? Math.max(0, Math.min(1, scrollY / span)) : 0;
    thumb.style.transform = 'translate3d(0,' + ratio * travel + 'px,0)';
    document.body.classList.toggle('past-hero', scrollY > innerHeight * 0.28);
  };
  function measure() {
    span = Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);
    travel = track.clientHeight - thumb.offsetHeight;
    position();
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(position);
  };
  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', measure);
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !span || !travel) return;
    e.preventDefault();
    const pos = thumb.getBoundingClientRect();
    const grab = e.target === thumb ? e.clientY - pos.top : pos.height / 2;
    drag = { id: e.pointerId, offset: track.getBoundingClientRect().top + grab };
    track.setPointerCapture(e.pointerId);
    track.classList.add('grabbing');
    seek(e);
  });
  function seek(e) {
    if (drag?.id !== e.pointerId) return;
    scrollTo({ top: ((e.clientY - drag.offset) / travel) * span, behavior: 'instant' });
  }
  function finish() {
    drag = null;
    track.classList.remove('grabbing');
  }
  track.addEventListener('pointermove', seek);
  track.addEventListener('lostpointercapture', finish);
  track.addEventListener('pointercancel', finish);
  track.addEventListener('pointerup', finish);
  measure();
}
