// The same state drives the photo and label. Scroll stays native on touch screens.
export function initCatalogPreview(root) {
  const mobile = matchMedia('(pointer:coarse), (hover:none), (max-width:520px)');
  const nearby = new Set(),
    shown = new Set();
  const lookup = (node) => node?.closest?.('.product-card')?.querySelector('.card-open');
  let active = null,
    hold = null,
    timer = 0,
    skipUntil = 0,
    raf = 0,
    suspended = false;
  function warm(card) {
    const b = card.querySelector('.card-b');
    if (!b.hasAttribute('src')) b.src = b.dataset.src;
    return b;
  }
  function preview(card, enabled) {
    if (!card || shown.has(card) === enabled) return;
    if (!enabled) {
      shown.delete(card);
      card.classList.remove('is-preview');
      card.closest('.product-card')?.classList.remove('is-hot');
      return;
    }
    shown.add(card);
    // Light the name as soon as the card is reached, even on a slow image load.
    card.closest('.product-card').classList.add('is-hot');
    const photo = warm(card);
    function reveal() {
      if (shown.has(card) && card.isConnected && photo.naturalWidth) {
        card.classList.add('is-preview');
      }
    }
    if (photo.complete) reveal();
    else
      photo.decode().then(reveal, () => {
        // Keep the composed photo intact if the expanded asset cannot be decoded.
        if (shown.has(card) && photo.complete) reveal();
      });
  }
  function reset() {
    for (const card of shown) preview(card, false);
    active = null;
  }
  function single(card) {
    if (suspended || card === active) return;
    reset();
    active = card;
    preview(card, true);
  }
  function sync() {
    raf = 0;
    if (
      suspended ||
      hold?.held ||
      document.hidden ||
      !mobile.matches ||
      document.documentElement.dataset.input === 'keyboard'
    )
      return;
    const frame = window.visualViewport;
    const w = frame?.width || innerWidth,
      h = frame?.height || innerHeight;
    const cx = (frame?.offsetLeft || 0) + w * 0.5,
      cy = (frame?.offsetTop || 0) + h * 0.5;
    const r = Math.min(w, h) * 0.5;
    active = null;
    for (const card of nearby) {
      const b = card.getBoundingClientRect();
      // The centre of each photo is its focus point. A full row can be active.
      preview(card, Math.abs(b.left + b.width * 0.5 - cx) <= r && Math.abs(b.top + b.height * 0.5 - cy) <= r);
    }
  }
  function schedule() {
    if (mobile.matches && !suspended && !raf) raf = requestAnimationFrame(sync);
  }
  const visible = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!root.contains(target)) continue;
        if (isIntersecting) {
          nearby.add(target);
          if (!navigator.connection?.saveData) warm(target);
        } else {
          nearby.delete(target);
          preview(target, false);
          if (active === target) active = null;
        }
      }
      schedule();
    },
    { rootMargin: '220px 0px' }
  );
  function finish() {
    clearTimeout(timer);
    if (hold?.held || hold?.moved) skipUntil = performance.now() + 430;
    if (hold?.held) reset();
    hold = null;
    schedule();
  }
  root.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || hold) return;
    single(lookup(e.target));
  });
  root.addEventListener('pointerout', (e) => {
    if (
      e.pointerType === 'mouse' &&
      !hold &&
      active &&
      !active.closest('.product-card').contains(e.relatedTarget)
    )
      single(null);
  });
  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    skipUntil = 0;
    const card = e.target.closest('.card-open');
    if (!card) return;
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, held: false, moved: false };
    warm(card);
    timer = setTimeout(() => {
      if (hold?.id === e.pointerId) {
        hold.held = true;
        single(card);
      }
    }, 230);
  });
  document.addEventListener(
    'pointermove',
    (e) => {
      if (hold?.id !== e.pointerId) return;
      const x = e.clientX - hold.x,
        y = e.clientY - hold.y;
      if (Math.hypot(x, y) > 9) {
        hold.moved = true;
        clearTimeout(timer);
        if (e.pointerType !== 'mouse' && !hold.held && Math.abs(y) > Math.abs(x)) {
          finish();
          return;
        }
        hold.held = true;
      }
      if (hold.held) single(lookup(document.elementFromPoint(e.clientX, e.clientY)));
    },
    { passive: true }
  );
  document.addEventListener(
    'pointerup',
    (e) => {
      if (hold?.id !== e.pointerId) return;
      finish();
      if (e.pointerType === 'mouse') single(lookup(document.elementFromPoint(e.clientX, e.clientY)));
    },
    { passive: true }
  );
  document.addEventListener(
    'pointercancel',
    (e) => {
      if (hold?.id === e.pointerId) finish();
    },
    { passive: true }
  );
  root.addEventListener(
    'click',
    (e) => {
      if (e.detail && e.target.closest('.card-open') && performance.now() < skipUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );
  root.addEventListener('focusin', (e) => {
    if (document.documentElement.dataset.input === 'keyboard') single(lookup(e.target));
  });
  root.addEventListener('focusout', () => {
    if (document.documentElement.dataset.input === 'keyboard') reset();
  });
  window.addEventListener('blur', finish);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('scroll', schedule, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? finish() : schedule()));
  mobile.addEventListener('change', () => {
    reset();
    schedule();
  });
  return {
    clear() {
      suspended = true;
      finish();
      reset();
    },
    resume() {
      suspended = false;
      schedule();
    },
    refresh() {
      finish();
      reset();
      nearby.clear();
      visible.disconnect();
      root.querySelectorAll('.card-open').forEach((el) => visible.observe(el));
    },
  };
}
