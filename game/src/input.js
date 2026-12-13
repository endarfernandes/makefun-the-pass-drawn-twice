// input.js — keyboard only, one turn per keypress. Arrows and WASD walk,
// '.' waits, 'R' rests, digits answer encounters, Enter turns the page.

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
};

export function intentForKey(key) {
  if (DIRS[key]) return { type: 'step', dx: DIRS[key][0], dy: DIRS[key][1] };
  if (key === '.' || key === ' ') return { type: 'wait' };
  if (key === 'r' || key === 'R') return { type: 'rest' };
  if (key === 'Enter') return { type: 'confirm' };
  if (/^[1-5]$/.test(key)) return { type: 'choose', index: Number(key) - 1 };
  return null;
}

export function attachInput(onIntent) {
  const handler = (event) => {
    const intent = intentForKey(event.key);
    if (!intent) return;
    event.preventDefault();
    onIntent(intent);
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}
