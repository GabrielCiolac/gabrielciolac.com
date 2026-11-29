import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/scripts/win98.js';

/* deterministic rng so a deal is reproducible */
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* ---------------------------- Solitaire ---------------------------- */

test('a new deal has 1..7 cards per column with only the last one face up', () => {
  const s = W.newGame(seeded(11));
  s.tableau.forEach((pile, col) => {
    assert.equal(pile.length, col + 1);
    pile.forEach((c, k) => assert.equal(c.up, k === col));
  });
  assert.equal(s.stock.length, 24);
  assert.equal(s.waste.length, 0);
  assert.equal(s.stock.every((c) => !c.up), true);
  assert.equal(new Set(s.tableau.flat().concat(s.stock).map((c) => c.suit * 100 + c.rank)).size, 52);
});

test('tableau stacking is descending and alternating', () => {
  const pile = [{ suit: 0, rank: 10, up: true }];
  assert.equal(W.canTableau({ suit: 1, rank: 9, up: true }, pile), true, 'red 9 on black 10');
  assert.equal(W.canTableau({ suit: 3, rank: 9, up: true }, pile), false, 'same colour');
  assert.equal(W.canTableau({ suit: 1, rank: 8, up: true }, pile), false, 'wrong rank');
  assert.equal(W.canTableau({ suit: 0, rank: 13, up: true }, []), true, 'only a king on an empty column');
  assert.equal(W.canTableau({ suit: 0, rank: 12, up: true }, []), false);
  assert.equal(W.canTableau({ suit: 1, rank: 9, up: false }, pile), false, 'face down moves nowhere');
});

test('foundations build ace to king in one suit', () => {
  assert.equal(W.canFoundation({ suit: 2, rank: 1, up: true }, []), true);
  assert.equal(W.canFoundation({ suit: 2, rank: 2, up: true }, []), false);
  assert.equal(W.canFoundation({ suit: 2, rank: 1, up: false }, []), false, 'face down');
  const pile = [{ suit: 2, rank: 1, up: true }];
  assert.equal(W.canFoundation({ suit: 2, rank: 2, up: true }, pile), true);
  assert.equal(W.canFoundation({ suit: 1, rank: 2, up: true }, pile), false);
});

test('a face-up run moves as a group and exposes the next card', () => {
  const s = W.newGame(seeded(5));
  // build a known tableau: hidden king, face-up queen of hearts, jack of spades
  s.tableau[0] = [
    { suit: 0, rank: 13, up: false },
    { suit: 1, rank: 12, up: true },
    { suit: 0, rank: 11, up: true },
  ];
  s.tableau[1] = [{ suit: 3, rank: 13, up: true }];
  assert.equal(W.move(s, { t: 'tableau', col: 0, idx: 1 }, { t: 'tableau', col: 1 }), true);
  assert.deepEqual(s.tableau[1].map((c) => c.rank), [13, 12, 11]);
  assert.equal(s.tableau[0].length, 1);
  assert.equal(s.tableau[0][0].up, true, 'the hidden king turns over');
});

test('illegal moves are refused and leave the board untouched', () => {
  const s = W.newGame(seeded(9));
  const before = JSON.stringify(s);
  assert.equal(W.move(s, { t: 'tableau', col: 0, idx: 0 }, { t: 'tableau', col: 0 }), false);
  assert.equal(W.move(s, { t: 'waste' }, { t: 'tableau', col: 0 }), false, 'empty waste');
  assert.equal(W.move(s, { t: 'tableau', col: 0, idx: 0 }, { t: 'foundation', col: 0 }), false, 'not an ace');
  assert.equal(JSON.stringify(s), before);
});

test('stock draws one card, then turns the waste back over', () => {
  const s = W.newGame(seeded(2));
  const n = s.stock.length;
  assert.equal(W.draw(s), 'draw');
  assert.equal(s.stock.length, n - 1);
  assert.equal(s.waste.length, 1);
  assert.equal(s.waste[0].up, true);
  while (s.stock.length) W.draw(s);
  assert.equal(W.draw(s), 'recycle');
  assert.equal(s.stock.length, n);
  assert.equal(s.waste.length, 0);
  assert.equal(s.stock.every((c) => !c.up), true);
  assert.equal(W.draw(s) === false, false);
});

test('auto sends an ace to a foundation', () => {
  const s = W.newGame(seeded(4));
  s.tableau[0] = [{ suit: 0, rank: 1, up: true }];
  assert.equal(W.auto(s, { t: 'tableau', col: 0, idx: 0 }), 0);
  assert.equal(s.foundations[0].length, 1);
  assert.equal(s.tableau[0].length, 0);
  assert.equal(W.auto(s, { t: 'tableau', col: 0 }), -1, 'nothing left there');
});

test('a full set of foundations is a win', () => {
  const s = W.newGame(seeded(6));
  s.foundations = [0, 1, 2, 3].map((suit) =>
    Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1, up: true })));
  assert.equal(W.isWon(s), true);
  s.foundations[3].pop();
  assert.equal(W.isWon(s), false);
});
