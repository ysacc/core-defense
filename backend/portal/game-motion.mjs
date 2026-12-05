import { animate } from 'motion/mini';

const boardCells = {
  '2048': '#play .tile',
  memoria: '#play .tile',
  'tres-en-raya': '#play .tile',
  buscaminas: '#play .mine',
  sudoku: '#board button',
  'block-puzzle': '#area .cell',
  'merge-monsters': '#area .cell',
  'word-search': '#area .cell',
  'circuito-lunar': '#board button',
};
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const effects = new WeakMap();

function pulse(element, scale = 0.87) {
  if (preference.matches) return;
  effects.get(element)?.cancel();
  const animation = animate(element, {scale: [scale, 1]}, {
    duration: 0.24,
    ease: [0.2, 0.75, 0.3, 1],
  });
  effects.set(element, animation);
}

export function installGameMotion(page, slug) {
  const panel = page.querySelector('.nexus-game-tools');
  if (panel && !preference.matches) {
    animate(panel, {opacity: [0.7, 1], y: [6, 0]}, {duration: 0.25});
  }
  page.addEventListener('nexus-game-finished', () => {
    const status = page.querySelector('#status');
    if (status) pulse(status, 0.96);
  });
  const selector = boardCells[slug];
  if (!selector) return;
  const region = page.querySelector(selector.split(' ')[0]);
  if (!region) return;
  const read = () => Array.from(region.querySelectorAll(selector), cell => ({
    cell,
    value: [cell.textContent, cell.className, cell.style.background, cell.getAttribute('aria-pressed')].join('|'),
  }));
  let previous = read();
  // Several games replace their board on each move. Compare slot state so only
  // pieces that changed animate, including when the element itself is new.
  new MutationObserver(() => {
    const current = read();
    if (current.length === previous.length) {
      const changed = current.filter(({value}, index) => value !== previous[index].value);
      if (changed.length <= 20) for (const {cell} of changed) pulse(cell);
    }
    previous = current;
  }).observe(region, {
    childList: true, subtree: true, characterData: true, attributes: true,
    attributeFilter: ['class', 'aria-pressed'],
  });
}
