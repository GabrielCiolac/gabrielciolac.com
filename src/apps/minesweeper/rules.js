/* Pure Minesweeper rules, kept with the game so its lazy chunk carries its own
   logic. The UI never decides a rule on its own; the room tests import this too. */
function randInt(rng, n) { return Math.floor(rng() * n); }
function shuffled(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(rng, i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/* ------------------------------------------------------------------ *
 * Minesweeper
 * ------------------------------------------------------------------ */
function minesweeper(w, h, mineCount) {
  return {
    w, h, mineCount, started: false, lost: false, won: false,
    cells: Array.from({ length: w * h }, () => ({ mine: false, open: false, flag: false, adj: 0 })),
  };
}

function neighbors(board, i) {
  const x = i % board.w, y = Math.floor(i / board.w), out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < board.w && ny >= 0 && ny < board.h) out.push(ny * board.w + nx);
    }
  }
  return out;
}

/* Place the mines after the first click, keeping the clicked cell and its
   neighbours clear, so the first click always opens a patch of board. */
function placeMines(board, safe, rng) {
  rng = rng || Math.random;
  const banned = new Set([safe].concat(neighbors(board, safe)));
  let spots = board.cells.map((_, i) => i).filter((i) => !banned.has(i));
  if (spots.length < board.mineCount) {
    spots = board.cells.map((_, i) => i).filter((i) => i !== safe);
  }
  for (const i of shuffled(spots, rng).slice(0, board.mineCount)) board.cells[i].mine = true;
  for (let i = 0; i < board.cells.length; i++) {
    board.cells[i].adj = neighbors(board, i).filter((j) => board.cells[j].mine).length;
  }
  board.started = true;
  return board;
}

function flags(board) { return board.cells.filter((c) => c.flag).length; }
function remaining(board) { return board.mineCount - flags(board); }

function finishCheck(board) {
  const hidden = board.cells.filter((c) => !c.open && !c.mine).length;
  if (hidden > 0) return false;
  board.won = true;
  for (const c of board.cells) if (c.mine) c.flag = true;
  return true;
}

/* Open a cell. Returns what changed so the UI can draw and the wizard can talk. */
function reveal(board, i) {
  const res = { changed: false, lost: false, won: false };
  if (board.lost || board.won) return res;
  const c = board.cells[i];
  if (!c || c.open || c.flag) return res;
  if (!board.started) placeMines(board, i);
  if (c.mine) {
    board.lost = true;
    for (const x of board.cells) if (x.mine) x.open = true;
    res.changed = res.lost = true;
    return res;
  }
  const stack = [i];
  while (stack.length) {
    const k = stack.pop(), cell = board.cells[k];
    if (cell.open || cell.flag) continue;
    cell.open = true;
    res.changed = true;
    if (cell.adj === 0) {
      for (const n of neighbors(board, k)) {
        const nc = board.cells[n];
        if (!nc.open && !nc.flag && !nc.mine) stack.push(n);
      }
    }
  }
  res.won = finishCheck(board);
  return res;
}

function toggleFlag(board, i) {
  const c = board.cells[i];
  if (!c || c.open || board.lost || board.won) return false;
  c.flag = !c.flag;
  return true;
}

/* Middle-click / double-click on an opened number: open all neighbours once
   the right number of flags are planted. */
function chord(board, i) {
  const res = { changed: false, lost: false, won: false };
  const c = board.cells[i];
  if (!c || !c.open || !c.adj || board.lost || board.won) return res;
  const ns = neighbors(board, i);
  if (ns.filter((n) => board.cells[n].flag).length !== c.adj) return res;
  for (const n of ns) {
    const nc = board.cells[n];
    if (nc.open || nc.flag) continue;
    const r = reveal(board, n);
    res.changed = res.changed || r.changed;
    if (r.lost) { res.lost = true; return res; }
  }
  res.won = board.won;
  return res;
}

export { minesweeper, neighbors, placeMines, reveal, toggleFlag, chord, flags, remaining };
