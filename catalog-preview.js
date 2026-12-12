/* One gesture owner for all cards, including cards rebuilt after a language change. */
export function initCatalogPreview(root) {
  let current = null,
    gesture = null,
    holdTimer = 0,
    suppressClickUntil = 0;
  const cardAt = (target) => target?.closest?.('.card-open');
  const valid = (card) => card && root.contains(card);

  function load(card) {
    const image = card.querySelector('.card-b');
    if (!image) return Promise.resolve(false);
    if (!image.dataset.loading) {
      image.dataset.loading = 'true';
      image.src = image.dataset.src;
    }
    return image.decode().then(
      () => true,
      () => false
    );
  }
  function clear() {
    current?.classList.remove('is-preview');
    current = null;
  }
  async function show(card) {
    if (!valid(card) || current === card) return;
    clear();
    current = card;
    if ((await load(card)) && current === card && card.isConnected) card.classList.add('is-preview');
  }
  function finish() {
    clearTimeout(holdTimer);
    if (gesture?.preview || gesture?.moved) suppressClickUntil = performance.now() + 450;
    gesture = null;
    clear();
  }

  // Warm only nearby B images, unless the visitor has requested data saving.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          if (!navigator.connection?.saveData) load(entry.target);
        }
    },
    { rootMargin: '200px 0px' }
  );

  root.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || gesture) return;
    const card = cardAt(e.target);
    if (valid(card) && !card.contains(e.relatedTarget)) show(card);
  });
  root.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse' || gesture) return;
    if (current && !current.contains(e.relatedTarget)) clear();
  });
  root.addEventListener('pointerdown', (e) => {
    const card = cardAt(e.target);
    if (!valid(card) || e.button !== 0 || !e.isPrimary) return;
    suppressClickUntil = 0;
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, card, preview: false, moved: false };
    load(card);
    holdTimer = setTimeout(() => {
      if (!gesture || gesture.id !== e.pointerId) return;
      gesture.preview = true;
      show(card);
    }, 230);
  });
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!gesture || gesture.id !== e.pointerId) return;
      const dx = e.clientX - gesture.x,
        dy = e.clientY - gesture.y;
      if (Math.hypot(dx, dy) > 9) {
        gesture.moved = true;
        clearTimeout(holdTimer);
        // Before the hold, vertical movement belongs to the page's native scroll.
        if (e.pointerType !== 'mouse' && !gesture.preview && Math.abs(dy) > Math.abs(dx)) {
          finish();
          return;
        }
        gesture.preview = true;
      }
      if (gesture.preview) {
        const card = cardAt(document.elementFromPoint(e.clientX, e.clientY));
        if (valid(card)) show(card);
        else clear();
      }
    },
    { passive: true }
  );
  document.addEventListener(
    'pointerup',
    (e) => {
      if (!gesture || gesture.id !== e.pointerId) return;
      finish();
      if (e.pointerType === 'mouse') {
        const card = cardAt(document.elementFromPoint(e.clientX, e.clientY));
        if (valid(card)) show(card);
      }
    },
    { passive: true }
  );
  document.addEventListener(
    'pointercancel',
    (e) => {
      if (gesture?.id === e.pointerId) finish();
    },
    { passive: true }
  );
  root.addEventListener(
    'click',
    (e) => {
      if (e.detail > 0 && cardAt(e.target) && performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );
  root.addEventListener('focusin', (e) => {
    if (document.documentElement.dataset.input === 'keyboard') {
      const card = cardAt(e.target);
      if (valid(card)) show(card);
    }
  });
  root.addEventListener('focusout', (e) => {
    if (cardAt(e.target)) clear();
  });
  window.addEventListener('blur', finish);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) finish();
  });

  return {
    clear: finish,
    refresh() {
      finish();
      observer.disconnect();
      root.querySelectorAll('.card-open').forEach((card) => observer.observe(card));
    },
  };
}
