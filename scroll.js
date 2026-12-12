// Fixed chapter rail. All distances refer to the document, so native momentum,
// keyboard navigation and a direct pointer drag share a single scroll position.
export function mountScrollCue() {
  const track = document.querySelector('#scroll-cue');
  const thumb = track.firstElementChild;
  const stops = track.querySelector('.cue-stops');
  let span = 0,
    travel = 0,
    frame = 0,
    drag = null,
    offset = 0;
  let sections = [];
  const clamp = (n) => Math.max(0, Math.min(1, n));
  function position() {
    frame = 0;
    const distance = span ? clamp(scrollY / span) * travel : 0;
    track.style.setProperty('--pos', distance + 'px');
    document.body.classList.toggle('past-hero', scrollY > innerHeight * 0.28);
  }
  function measure() {
    span = Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);
    offset = thumb.offsetHeight / 2;
    travel = track.clientHeight - offset * 2;
    const locations = sections.map((el) => el.getBoundingClientRect().top + scrollY);
    locations.forEach((y, i) => {
      stops.children[i].style.top = offset + clamp(y / (span || 1)) * travel + 'px';
    });
    position();
  }
  function refresh() {
    sections = [...document.querySelectorAll('.category-section, #locale')];
    stops.replaceChildren(...sections.map(() => document.createElement('span')));
    measure();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(position);
  }
  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('pageshow', measure);
  function seek(e) {
    if (drag?.id !== e.pointerId || !travel) return;
    scrollTo({ top: clamp((e.clientY - drag.offset) / travel) * span, behavior: 'instant' });
  }
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0 || !span || !travel) return;
    e.preventDefault();
    const grab = e.target === thumb ? e.clientY - thumb.getBoundingClientRect().top : offset;
    drag = { id: e.pointerId, offset: track.getBoundingClientRect().top + grab };
    track.setPointerCapture(e.pointerId);
    track.classList.add('grabbing');
    seek(e);
  });
  const finish = () => {
    drag = null;
    track.classList.remove('grabbing');
  };
  track.addEventListener('pointermove', seek);
  track.addEventListener('lostpointercapture', finish);
  track.addEventListener('pointercancel', finish);
  track.addEventListener('pointerup', finish);
  refresh();
  return refresh;
}
