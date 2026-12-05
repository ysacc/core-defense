const key = 'nexus-2048-board-v1';

export function validBoard(value) {
  return value?.schema === 1 && Array.isArray(value.tiles) && value.tiles.length === 16 &&
    value.tiles.every(tile => tile === 0 || (Number.isSafeInteger(tile) && tile >= 2 &&
      tile <= 2 ** 40 && Number.isInteger(Math.log2(tile)))) &&
    value.tiles.filter(Boolean).length >= 2 &&
    Number.isSafeInteger(value.score) && value.score >= 0;
}

export function readBoard() {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return validBoard(value) ? value : null;
  } catch { return null; }
}

export function writeBoard(board) {
  if (!validBoard(board)) return false;
  try { localStorage.setItem(key, JSON.stringify(board)); return true; } catch { return false; }
}
