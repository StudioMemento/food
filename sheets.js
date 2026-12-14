import { mountProgress } from './scroll.js';

// The frame, close control and track stay mounted when cart contents change.
const sheets = new WeakMap();
function mount(panel) {
  const titleId = panel.getAttribute('aria-labelledby');
  const areaId = panel.id + '-scroll';
  panel.innerHTML = `
    <div class="sheet-heading">
      <h2 id="${titleId}"></h2>
      <button class="icon-button" autofocus type="button" data-close-dialog>
        <svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>
      </button>
    </div>
    <div class="sheet-scroll" id="${areaId}" role="region" aria-labelledby="${titleId}">
      <div class="sheet-flow"></div>
    </div>
    <div class="sheet-progress" role="scrollbar" tabindex="0" aria-orientation="horizontal"
         aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-controls="${areaId}"
         aria-labelledby="${titleId}" hidden><i></i></div>`;
  const scroll = panel.querySelector('.sheet-scroll');
  const flow = scroll.firstElementChild;
  const measure = mountProgress(panel.querySelector('.sheet-progress'), scroll, flow);
  const sheet = { heading:panel.querySelector('h2'), close:panel.querySelector('button'), scroll, flow, measure };
  sheets.set(panel,sheet);
  return sheet;
}

export function setSheet(panel, title, closeLabel, content) {
  const { heading, close, scroll, flow, measure } = sheets.get(panel) || mount(panel);
  const y = panel.open ? scroll.scrollTop : 0;
  heading.textContent = title;
  close.setAttribute('aria-label',closeLabel);
  if (typeof content === 'string') flow.innerHTML = content;
  else flow.replaceChildren(content);
  if (!panel.open) panel.showModal();
  scroll.scrollTop = y;
  measure();
}
