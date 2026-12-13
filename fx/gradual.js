// React Bits Gradual Blur · David Haz · fx/LICENSE.md
// Variances add across the masked layers. No tint or solid overlay.
export function mountEdges() {
  const count = 5;
  const level = (t) => (Math.pow(2, 4 * t) - 1) / 15;
  for (const [selector, edge] of [
    ['#topbar', 'top'],
    ['#dock', 'bottom'],
  ]) {
    const stack = document.createElement('div');
    stack.className = 'soft-edge';
    stack.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const from = i / count,
        to = (i + 1) / count;
      const step = document.createElement('i');
      const variance = level(to) ** 2 - level(from) ** 2;
      step.style.setProperty('--blur', Math.sqrt(variance).toFixed(4));
      step.style.setProperty(
        '--mask',
        `linear-gradient(to ${edge},transparent ${100 * from}%,black ${100 * to}%)`
      );
      stack.append(step);
    }
    document.querySelector(selector).prepend(stack);
  }
}
