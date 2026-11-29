/* Minesweeper. The rules are pure (src/scripts/win98.js); this module only
   builds and draws the board inside the window body it is handed. */
import { minesweeper, reveal, toggleFlag, chord, remaining } from './rules.js';
// Keep the game's styles in its lazy chunk rather than the initial page.
import css from './style.css?inline';

let styleEl = null;

const SIZE = 9;
const MINES = 10;

export function mount(root, ctx) {
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.dataset.app = 'minesweeper';
    styleEl.textContent = css;
    document.head.append(styleEl);
  }

  root.innerHTML = `
    <div class="ms">
      <div class="ms-top">
        <div class="ms-led" data-ms="mines" aria-label="Mines remaining">010</div>
        <button class="ms-face" data-ms="face" type="button" aria-label="New game">🙂</button>
        <div class="ms-led" data-ms="time" aria-label="Seconds elapsed">000</div>
      </div>
      <div class="ms-board" data-ms="board" role="grid" aria-label="Minesweeper board"></div>
      <div class="ms-foot"><button class="w98-btn" data-ms="flag" type="button" aria-pressed="false">Flag mode: off</button><span class="ms-hint">Right-click plants a flag</span></div>
    </div>`;

  const boardEl = root.querySelector('[data-ms="board"]');
  const faceEl = root.querySelector('[data-ms="face"]');
  const minesEl = root.querySelector('[data-ms="mines"]');
  const timeEl = root.querySelector('[data-ms="time"]');
  const flagEl = root.querySelector('[data-ms="flag"]');

  let state = null;
  let timer = null;
  let seconds = 0;
  let flagMode = false;

  const led = (n) => (n < 0 ? '-' + String(Math.min(99, -n)).padStart(2, '0') : String(Math.min(999, n)).padStart(3, '0'));
  const sound = (name, arg) => ctx.sound(name, arg);
  const openCount = () => (state ? state.cells.filter((c) => c.open).length : 0);

  function build() {
    boardEl.innerHTML = '';
    boardEl.style.gridTemplateColumns = `repeat(${SIZE}, var(--mc))`;
    for (let i = 0; i < SIZE * SIZE; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ms-cell';
      b.dataset.i = String(i);
      b.setAttribute('role', 'gridcell');
      boardEl.append(b);
    }
  }

  function render() {
    if (!boardEl.children.length) build();
    state.cells.forEach((c, i) => {
      const el = boardEl.children[i];
      let cls = 'ms-cell';
      if (c.open) cls += ' open';
      if (c.flag) cls += ' flag';
      if (c.open && c.mine) cls += ' mine';
      if (c.open && c.adj) cls += ' n' + c.adj;
      if (state.lost && c.mine && !c.flag) cls += ' boom';
      if (state.lost && c.flag && !c.mine) cls += ' bad';
      el.className = cls;
      let text = '';
      if (state.lost && c.flag && !c.mine) text = '✕';
      else if (c.open && c.mine) text = '✹';
      else if (c.flag) text = '⚑';
      else if (c.open && c.adj) text = String(c.adj);
      el.textContent = text;
      const what = c.open ? (c.mine ? 'mine' : c.adj ? c.adj + ' nearby mines' : 'empty') : c.flag ? 'flagged' : 'hidden';
      el.setAttribute('aria-label', `Row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}: ${what}`);
    });
    minesEl.textContent = led(remaining(state));
  }

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  function tick() {
    if (timer) return;
    timer = setInterval(() => {
      seconds = Math.min(999, seconds + 1);
      timeEl.textContent = led(seconds);
    }, 1000);
  }

  function reset() {
    state = minesweeper(SIZE, SIZE, MINES);
    stopTimer();
    seconds = 0;
    faceEl.textContent = '🙂';
    timeEl.textContent = '000';
    render();
  }

  function result(r) {
    if (r.lost) {
      stopTimer();
      faceEl.textContent = '😵';
      ctx.wizardSay('Boom. That was a mine. Click the little face to start a new board.');
    } else if (r.won) {
      stopTimer();
      faceEl.textContent = '😎';
      ctx.wizardSay('Minesweeper cleared. Extremely 1998 of you.');
    }
  }

  function play(r, before) {
    if (r.lost) sound('boom');
    else if (r.won) sound('win');
    else if (r.changed) {
      const n = openCount() - before;
      sound(n > 3 ? 'cascade' : 'tick', n);
    }
  }

  boardEl.addEventListener('click', (e) => {
    const cell = e.target.closest('.ms-cell');
    if (!cell || !state || state.lost || state.won) return;
    const i = Number(cell.dataset.i);
    if (flagMode) {
      if (toggleFlag(state, i)) sound(state.cells[i].flag ? 'flag' : 'unflag');
      render();
      return;
    }
    const wasStarted = state.started;
    const before = openCount();
    const r = reveal(state, i);
    play(r, before);
    if (!wasStarted && state.started) tick();
    render();
    result(r);
  });

  boardEl.addEventListener('contextmenu', (e) => {
    const cell = e.target.closest('.ms-cell');
    if (!cell || !state) return;
    e.preventDefault();
    if (state.lost || state.won) return;
    const i = Number(cell.dataset.i);
    if (toggleFlag(state, i)) sound(state.cells[i].flag ? 'flag' : 'unflag');
    render();
  });

  boardEl.addEventListener('dblclick', (e) => {
    const cell = e.target.closest('.ms-cell');
    if (!cell || !state) return;
    const before = openCount();
    const r = chord(state, Number(cell.dataset.i));
    if (r.changed) {
      play(r, before);
      render();
      result(r);
    }
  });

  faceEl.addEventListener('click', () => {
    sound('click');
    reset();
  });

  flagEl.addEventListener('click', () => {
    flagMode = !flagMode;
    flagEl.setAttribute('aria-pressed', String(flagMode));
    flagEl.textContent = 'Flag mode: ' + (flagMode ? 'on' : 'off');
  });

  reset();

  return function unmount() {
    stopTimer();
  };
}
