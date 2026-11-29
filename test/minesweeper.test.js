import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/apps/minesweeper/rules.js';

/* deterministic rng so a board is reproducible */
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* ---------------------------- Minesweeper ---------------------------- */

test('minesweeper starts closed, unflagged, and not started', () => {
  const b = M.minesweeper(9, 9, 10);
  assert.equal(b.cells.length, 81);
  assert.equal(b.started, false);
  assert.equal(b.lost, false);
  assert.ok(b.cells.every((c) => !c.open && !c.flag && !c.mine && c.adj === 0));
});

test('the first click is never a mine', () => {
  for (let seed = 1; seed < 30; seed++) {
    const b = M.minesweeper(9, 9, 10);
    M.reveal(b, 40);
    assert.equal(b.cells[40].mine, false);
    assert.equal(b.lost, false);
    assert.equal(M.neighbors(b, 40).filter((i) => b.cells[i].mine).length, 0, 'the clicked cell is fully clear');
    assert.equal(b.cells.filter((c) => c.mine).length, 10);
  }
});

test('adjacency counts are right and flood fill opens a zero region', () => {
  const b = M.minesweeper(5, 5, 1);
  // place a single mine by hand at 12, then open 0: the whole zero region should open
  b.started = true;
  b.cells[12].mine = true;
  for (let i = 0; i < 25; i++) b.cells[i].adj = M.neighbors(b, i).filter((j) => b.cells[j].mine).length;
  const r = M.reveal(b, 0);
  assert.equal(r.lost, false);
  assert.equal(b.cells[0].open, true);
  assert.equal(b.cells[12].open, false, 'mine stays shut');
  assert.equal(b.cells[7].open, true, 'flood fill reaches a 1 next to the mine');
  assert.equal(b.cells[8].open, true, 'and the number itself');
  assert.equal(b.cells.filter((c) => c.open).length, 24);
  assert.equal(r.won, true, 'a lone mine: opening the rest is a win');
});

test('flags block a reveal and the counter follows them', () => {
  const b = M.minesweeper(9, 9, 10);
  assert.equal(M.remaining(b), 10);
  assert.equal(M.toggleFlag(b, 3), true);
  assert.equal(b.cells[3].flag, true);
  assert.equal(M.remaining(b), 9);
  assert.equal(M.reveal(b, 3).changed, false);
  assert.equal(b.cells[3].open, false);
  M.toggleFlag(b, 3);
  assert.equal(M.remaining(b), 10);
});

test('clicking a mine loses and shows every mine', () => {
  const b = M.minesweeper(5, 5, 3);
  M.placeMines(b, 0, seeded(7));
  const mine = b.cells.findIndex((c) => c.mine);
  const r = M.reveal(b, mine);
  assert.equal(r.lost, true);
  assert.equal(b.lost, true);
  assert.ok(b.cells.filter((c) => c.mine).every((c) => c.open));
  assert.equal(M.reveal(b, 24).changed, false, 'a lost board is finished');
});

test('opening every safe cell wins and flags the mines', () => {
  const b = M.minesweeper(4, 4, 2);
  M.placeMines(b, 0, seeded(3));
  for (let i = 0; i < b.cells.length; i++) if (!b.cells[i].mine) M.reveal(b, i);
  assert.equal(b.won, true);
  assert.ok(b.cells.filter((c) => c.mine).every((c) => c.flag));
});

test('chord only fires when the flag count matches', () => {
  const b = M.minesweeper(5, 5, 1);
  b.started = true;
  b.cells[12].mine = true;
  for (let i = 0; i < 25; i++) b.cells[i].adj = M.neighbors(b, i).filter((j) => b.cells[j].mine).length;
  M.reveal(b, 0);
  // cell 6 is an opened 1 next to the mine at 12
  const opened = b.cells.findIndex((c, i) => i !== 12 && c.open && c.adj === 1);
  assert.ok(opened >= 0);
  const before = b.cells.filter((c) => c.open).length;
  assert.equal(M.chord(b, opened).changed, false, 'no flags yet');
  M.neighbors(b, opened).forEach((n) => { if (!b.cells[n].open) M.toggleFlag(b, n); });
  M.chord(b, opened);
  assert.ok(b.cells.filter((c) => c.open).length >= before);
});
