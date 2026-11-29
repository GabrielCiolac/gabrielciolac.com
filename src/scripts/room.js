/* The room's behaviour: hotspots, puppet animation, overlays, games, weather and the guestbook.
   The pure logic lives in sibling ES modules; they are assigned to window before the IIFE
   below so the (unchanged) page code keeps using window.RoomLogic, window.Win98, etc. */
import * as RoomLogic from './logic.js';
import * as Win98 from './win98.js';
import * as RoomAlbum from './album.js';
import { RoomSound } from './sound.js';

window.RoomLogic = RoomLogic;
window.Win98 = Win98;
window.RoomAlbum = RoomAlbum;
window.RoomSound = RoomSound;

(() => {
  const $ = (s) => document.querySelector(s);
  const svg = $('#room'), stage = $('#stage'), say = $('#say span'), balloon = $('#balloon');

  /* chunky inked arrow, pointing hand on hotspots */
  const cur = (s, x, y, fb) => `url("data:image/svg+xml,${encodeURIComponent(s)}") ${x} ${y}, ${fb}`;
  const arrow = `<svg xmlns='http://www.w3.org/2000/svg' width='34' height='38' viewBox='0 0 34 38'><path d='M4 3 L28 22 L17 23 L23 34 L17 36 L12 25 L4 32 Z' fill='#ffc24d' stroke='#1b0f24' stroke-width='3' stroke-linejoin='round'/></svg>`;
  const hand = `<svg xmlns='http://www.w3.org/2000/svg' width='38' height='40' viewBox='0 0 38 40'><path d='M13 4 C13 1 18 1 18 4 L18 17 L20 17 C20 14 25 14 25 17 L25 19 C25 16 30 16 30 19 L30 21 C30 18 35 18 35 22 L34 31 C33 36 29 38 24 38 L18 38 C14 38 11 36 9 33 L3 24 C1 21 5 18 8 21 L13 26 Z' fill='#fff' stroke='#1b0f24' stroke-width='3' stroke-linejoin='round'/><path d='M18 17 L18 26 M25 19 L25 26 M30 21 L30 27' stroke='#1b0f24' stroke-width='2' stroke-linecap='round'/></svg>`;
  // one cursor per kind of interaction, drawn in the same chunky ink as the room
  const sv = (w, h, body) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`;
  const INK = `stroke='#1b0f24' stroke-width='3' stroke-linejoin='round' stroke-linecap='round'`;
  const kGlasses = sv(44, 26, `<path d='M21 10 Q22 7 23 10' fill='none' ${INK}/><path d='M3 9 L1 4 M41 9 L43 4' fill='none' ${INK}/>`
    + `<circle cx='12' cy='14' r='9' fill='#dff1ff' ${INK}/><circle cx='32' cy='14' r='9' fill='#dff1ff' ${INK}/>`
    + `<path d='M7 11 Q9 8 12 8 M27 11 Q29 8 32 8' fill='none' stroke='#fff' stroke-width='2.5' stroke-linecap='round'/>`);
  const kCan = sv(44, 36, `<path d='M16 27 L5 11' fill='none' stroke='#1b0f24' stroke-width='7' stroke-linecap='round'/><path d='M16 27 L5 11' fill='none' stroke='#9fb8c4' stroke-width='3' stroke-linecap='round'/>`
    + `<path d='M1 9 L7 5 L9 12 Z' fill='#c7d6dc' ${INK}/>`
    + `<path d='M14 16 Q14 12 18 12 L32 12 Q36 12 36 16 L35 31 Q35 34 32 34 L18 34 Q15 34 15 31 Z' fill='#9fb8c4' ${INK}/>`
    + `<path d='M19 12 Q25 2 31 12' fill='none' ${INK}/><path d='M36 17 Q43 18 41 25 Q40 29 35 29' fill='none' ${INK}/>`
    + `<path d='M19 17 L19.5 29' stroke='#dbe8ed' stroke-width='2.5' stroke-linecap='round'/>`
    + `<path d='M3 16 Q2 18 3 19 Q4.5 18 3 16 Z M7 19 Q6 21 7 22 Q8.5 21 7 19 Z' fill='#7fc4f5' stroke='#1b0f24' stroke-width='1.2'/>`);
  const kPower = sv(34, 34, `<circle cx='17' cy='17' r='14' fill='#ffc24d' ${INK}/><path d='M11.5 11.5 A8 8 0 1 0 22.5 11.5' fill='none' ${INK}/><path d='M17 7 L17 17' fill='none' ${INK}/>`);
  const kQuill = sv(36, 36, `<path d='M33 2 Q18 6 10 20 L7 27 L14 24 Q28 16 33 2 Z' fill='#fff1d6' ${INK}/><path d='M31 5 L12 22' fill='none' stroke='#1b0f24' stroke-width='2' stroke-linecap='round'/>`
    + `<path d='M7 27 L3 33' fill='none' ${INK}/><circle cx='3' cy='33' r='1.6' fill='#1b0f24'/>`);
  const kTalk = sv(40, 34, `<path d='M6 3 L36 3 Q39 3 39 6 L39 21 Q39 24 36 24 L17 24 L8 31 L10 24 L6 24 Q3 24 3 21 L3 6 Q3 3 6 3 Z' fill='#fff' ${INK}/>`
    + `<path d='M12 12 L12 17 M12 14 L17 14 M17 12 L17 17 M23 12 L23 17 M29 11 L29 14.5' fill='none' stroke='#1b0f24' stroke-width='2.5' stroke-linecap='round'/><circle cx='29' cy='17.5' r='1.4' fill='#1b0f24'/>`);
  // patting hand: kPalm down, raised then lowered (swapped on a timer while over Muscles)
  // patting hand seen from above, palm down, fingers to the left; two frames swapped on a timer over Muscles
  const kPalm = `<path d='M24 9 Q20 2 15 5 Q12 7 15 11' fill='#fff' ${INK}/>`
    + `<path d='M22 12 L8 11 M22 17 L6 17 M22 22 L7 23 M23 27 L10 29' fill='none' stroke='#1b0f24' stroke-width='8' stroke-linecap='round'/>`
    + `<path d='M22 12 L8 11 M22 17 L6 17 M22 22 L7 23 M23 27 L10 29' fill='none' stroke='#fff' stroke-width='3.5' stroke-linecap='round'/>`
    + `<path d='M20 9 Q30 6 37 9 L38 29 Q30 33 20 30 Z' fill='#fff' ${INK}/><path d='M37 9 L41 9 L41 29 L38 29' fill='#5b7bd5' ${INK}/>`;
  const kPatUp = sv(44, 42, `<g transform='translate(0 -2) rotate(-12 30 20)'>${kPalm}</g>`);
  const kPatDown = sv(44, 42, `<g transform='translate(0 6)'>${kPalm}</g><path d='M6 3 Q8 0 10 3 M15 2 Q17 -1 19 2 M24 3 Q26 0 28 3' fill='none' stroke='#1b0f24' stroke-width='2' stroke-linecap='round'/>`);
  const kBulb = sv(32, 40, `<path d='M16 3 Q28 3 28 15 Q28 22 21 27 L21 31 L11 31 L11 27 Q4 22 4 15 Q4 3 16 3 Z' fill='#ffe066' ${INK}/>`
    + `<path d='M11 34 H21 M12 37 H20' fill='none' ${INK}/><path d='M10 12 Q11 8 15 7' fill='none' stroke='#fff' stroke-width='2.5' stroke-linecap='round'/>`);
  const kGuest = sv(44, 38, `<path d='M22 9 Q13 4 3 7 L3 31 Q13 28 22 32 Q31 28 41 31 L41 7 Q31 4 22 9 Z' fill='#fff1d6' ${INK}/>`
    + `<path d='M22 9 V32' fill='none' stroke='#1b0f24' stroke-width='2'/><path d='M7 13 H17 M7 17 H15 M26 13 H36' fill='none' stroke='#c9a46a' stroke-width='1.8' stroke-linecap='round'/>`
    + `<path d='M26 22 q2 -4 4 0 t4 0 q1 -3 3 -1' fill='none' stroke='#b3261e' stroke-width='2' stroke-linecap='round'/>`
    + `<path d='M37 26 L43 14' stroke='#1b0f24' stroke-width='5' stroke-linecap='round'/><path d='M37 26 L43 14' stroke='#ffc24d' stroke-width='2.4' stroke-linecap='round'/><path d='M36 28 L37 26' stroke='#1b0f24' stroke-width='2' stroke-linecap='round'/>`);
  const C = {
    read: cur(kGlasses, 22, 13, 'zoom-in'), water: cur(kCan, 3, 8, 'pointer'), power: cur(kPower, 17, 17, 'pointer'),
    write: cur(kQuill, 3, 33, 'pointer'), talk: cur(kTalk, 6, 3, 'pointer'), guest: cur(kGuest, 36, 28, 'pointer'), bulb: cur(kBulb, 16, 16, 'pointer'), patUp: cur(kPatUp, 22, 22, 'pointer'), patDown: cur(kPatDown, 22, 22, 'pointer'),
  };
  const KIND = { read: ['hot-news', 'hot-album', 'hot-frames', 'hot-plaque'], water: ['hot-plant'], power: ['hot-pc'], write: ['hot-mail'], guest: ['hot-guestbook'], talk: ['hot-me'], bulb: ['hot-lights'], patUp: ['hot-cat'] };
  const rules = Object.entries(KIND).map(([k, ids]) => ids.map((id) => `#${id},.slot[data-target="${id}"]`).join(',') + `{cursor:${C[k]}}`).join(' ');
  const css = document.createElement('style');
  css.textContent = `.wrap{cursor:${cur(arrow, 4, 3, 'default')}} .hot,.slot,.btn{cursor:${cur(hand, 15, 3, 'pointer')}} ${rules}`;
  document.head.appendChild(css);

  const MAIL_TO = ''; // set to an email address to make the mail table open a letter
  const IDLE = 'Look around. Click on anything that looks interesting.';
  const setSay = (t) => { say.textContent = t; };
  const NOTES = {
    'hot-news':   ['Thinking Outside My Room', 'The first issue is still at the printer. Check back soon.'],
    'hot-mail':   ['Write me a letter', MAIL_TO ? '' : 'The mailbox isn’t set up yet. For now, find me on LinkedIn through the computer.'],
    'hot-pc':     ['Booting up…', 'Opens a chunky old desktop: GitHub, LinkedIn, Minesweeper and Solitaire.'],
    'hot-plaque': ['Taiga Nomad, SN #013', 'March 18, 2022. Proud to be part of the realization of the first production electric snowmobile.'],
  };
  let bt;
  function speak(x, y, text) {
    const r = svg.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = r.width / 1536;
    balloon.textContent = text;
    balloon.style.left = Math.min(Math.max(r.left - s.left + x * k, 150), s.width - 150) + 'px';
    balloon.style.top = Math.max(r.top - s.top + y * k, 70) + 'px';
    balloon.classList.add('show'); clearTimeout(bt); bt = setTimeout(() => balloon.classList.remove('show'), 2800);
  }
  function boing(el) { const w = el.querySelector('.wig'); if (!w) return; w.classList.remove('boing'); void w.getBBox(); w.classList.add('boing'); setTimeout(() => w.classList.remove('boing'), 520); }
  let lastFocus, catT, meT, li = 0;
  const LINES = ['Hey! Welcome in.', 'Have a look at the computer. It still boots.', 'That\u2019s Muscles. She runs the place.', 'The letters by the door go straight to me.', 'Point at things. Most of them do something.'];
  const tip = $('#tip');
  function moveTip(e, label) {
    const s = stage.getBoundingClientRect(); tip.textContent = label;
    const x = Math.min(e.clientX - s.left + 18, s.width - tip.offsetWidth - 8), y = Math.max(e.clientY - s.top - 40, 6);
    tip.style.transform = `translate(${x}px, ${y}px)`; tip.classList.add('show');
  }
  const hideTip = () => tip.classList.remove('show');
  function openLayer(id, focusSel) { lastFocus = document.activeElement; hideTip(); $(id).hidden = false; (focusSel ? $(focusSel) : $(id)).focus(); }
  let quietClose = false; // the shutdown already played its own switch-off
  function closeLayers() {
    if (!$('#deskOv').hidden && !quietClose) window.RoomSound && window.RoomSound.play('crtoff');
    quietClose = false;
    ['#scrim', '#lightbox', '#deskOv'].forEach(s => $(s).hidden = true);
    const sm = $('#startMenu'); if (sm) sm.hidden = true;
    const sb = $('#startBtn'); if (sb) sb.setAttribute('aria-expanded', 'false');
    const wz = $('#wiz'); if (wz) wz.hidden = true;
    lastFocus && lastFocus.focus && lastFocus.focus();
  }
  /* --- Gabriel puppet --- */
  let waving = false, talkT, waveT;
  function wave() {
    waving = true; $('#meRest').style.display = 'none'; $('#meWave').style.display = '';
    const hand = $('#meHand'), t0 = performance.now();
    (function step(t) {
      if (!waving) { hand.removeAttribute('transform'); return; }
      const a = Math.sin((t - t0) / 1000 * 2 * Math.PI * 2.2) * 13;
      hand.setAttribute('transform', `rotate(${a.toFixed(1)} 822 645)`); requestAnimationFrame(step);
    })(t0);
    clearTimeout(waveT); waveT = setTimeout(() => { waving = false; $('#meRest').style.display = ''; $('#meWave').style.display = 'none'; }, 1900);
  }
  function talk(ms) {
    const m = $('#mouth'), shapes = [14, 6, 18, 9, 3, 15, 7]; let i = 0; m.style.display = '';
    clearInterval(talkT); talkT = setInterval(() => { m.setAttribute('ry', shapes[i++ % shapes.length]); if (i % 2) window.RoomSound && window.RoomSound.play('blip'); }, 110);
    setTimeout(() => { clearInterval(talkT); m.style.display = 'none'; }, ms);
  }
  (function blinkLoop() {
    setTimeout(() => { const l = $('#lids'); l.style.display = ''; setTimeout(() => { l.style.display = 'none'; blinkLoop(); }, 120); }, 2200 + Math.random() * 3200);
  })();

  function act(el) {
    if (!$('#outside').hidden) return;
    boing(el);
    if (el.id === 'hot-me') {
      const now = Date.now(), R = window.RoomLogic;
      annoy = R.pester(annoy, annoyAt, now); annoyAt = now;
      const mad = R.pesterLine(annoy);
      if (mad === 'kick') { kickOut(); return; }
      if (mad) { speak(612, 425, mad); talk(Math.min(2600, 600 + mad.length * 45)); return; }
      const greet = (HOLIDAY_ART[holiday] || {}).greet;
      const line = li === 0 && greet ? (li++, greet) : LINES[li++ % LINES.length];
      speak(612, 425, line);
      if (li % 2 === 1) wave(); else talk(Math.min(2600, 600 + line.length * 45));
      return;
    }
    if (el.id === 'hot-globe') {
      el.classList.add('spin'); window.RoomSound && window.RoomSound.play('click');
      setTimeout(() => el.classList.remove('spin'), 2200); setTimeout(openMap, 700); return;
    }
    if (el.id === 'hot-plant') { waterTheRoomPlant(); return; }
    if (el.id === 'hot-news') {
      if (catSpot === 'papers') {                         // Muscles was loafing on the papers: she is not pleased
        window.RoomSound && window.RoomSound.play('meow');
        speak(CAT_SPOTS.papers.x, CAT_SPOTS.papers.y, 'MRRROW.'); setSay('Muscles hops off the newspapers, deeply offended.');
        catEl.classList.add('away'); catPetAt = 0;
        setTimeout(() => { placeCat(pickSpot('papers')); catEl.classList.remove('away'); }, 700);
        setTimeout(() => openCourier(), 950); return;
      }
      openCourier(); return;
    }
    if (el.id === 'hot-guestbook') { openGuestbook(); return; }
    if (el.id === 'hot-album' || el.id === 'hot-frames') { openAlbum(); return; }
    if (el.id === 'hot-lights') { window.RoomSound && window.RoomSound.play('switch'); setLights(!lightsOn); setSay(lightsOn ? 'Click. The lights twinkle back on.' : 'Click. The lights go dark.'); return; }
    if (el.id === 'hot-cat') {
      const sp = CAT_SPOTS[catSpot]; catPetAt = Date.now();
      if (window.RoomSound) {
        window.RoomSound.play('pat');
        if (catSpot === 'sill' && $('#catSleep').style.display !== 'none') setTimeout(() => window.RoomSound.play('mrrp'), 250);
        else if (Math.random() < 0.2) setTimeout(() => window.RoomSound.play('meow'), 250);
        setTimeout(() => window.RoomSound.play('purr'), 450);
      }
      if (catSpot === 'sill') {
        $('#catSleep').style.display = 'none'; $('#catAwake').style.display = ''; $('#zzz').style.visibility = 'hidden';
        clearTimeout(catT); catT = setTimeout(() => { $('#catSleep').style.display = ''; $('#catAwake').style.display = 'none'; $('#zzz').style.visibility = ''; }, 3200);
      }
      speak(sp.x, sp.y, sp.say); setSay(sp.note);
      return;
    }
    if (el.id === 'hot-thermo') {
      const liq = $('#thermoLiquid'), y = Number(liq.getAttribute('y')), h = Number(liq.getAttribute('height'));
      liq.classList.add('bob'); liq.setAttribute('y', y - 5); liq.setAttribute('height', h + 5);
      setTimeout(() => { liq.setAttribute('y', y); liq.setAttribute('height', h); setTimeout(() => liq.classList.remove('bob'), 400); }, 380);
      const t = state.tSel === 'auto' ? state.tempC : Number(state.tSel), code = state.wxSel === 'auto' ? state.code : Number(state.wxSel);
      speak(612, 425, R.weatherLine(t, R.weatherFor(code))); talk(1800); return;
    }
    if (el.id === 'hot-window') { speak(840, 120, 'Toronto at night. The CN Tower is blinking.'); return; }
    if (el.id === 'hot-plaque') { $('#lightbox').tabIndex = -1; setTimeout(() => openLayer('#lightbox'), 200); return; }
    if (el.id === 'hot-pc') { setTimeout(openDesk, 200); return; }
    if (el.id === 'hot-mail' && MAIL_TO) { location.href = 'mailto:' + MAIL_TO + '?subject=' + encodeURIComponent('A letter from your website'); return; }
    const [t, b] = NOTES[el.id];
    setTimeout(() => { $('#noteTitle').textContent = t; $('#noteBody').textContent = b; openLayer('#scrim', '#noteClose'); }, 240);
  }
  $('#lightbox').addEventListener('click', closeLayers);

  /* ================= GabeOS 98 desktop ================= */
  const W98 = window.Win98;
  const deskOverlay = $('#deskOv'), deskRoot = $('#w98'), deskDesktop = $('#w98Desktop');
  const winNodes = Array.from(document.querySelectorAll('.win'));
  const taskBtns = $('#taskBtns'), startMenu = $('#startMenu'), startBtn = $('#startBtn');
  const WIN_TITLE = {};
  winNodes.forEach((w) => {
    const t = w.querySelector('.win-title .t');
    WIN_TITLE[w.dataset.win] = t ? t.textContent : w.dataset.win;
  });
  let zTop = 10;

  const deskNarrow = () => deskRoot.getBoundingClientRect().width < 560;
  const winNode = (id) => winNodes.find((w) => w.dataset.win === id);
  function bringFront(el) { zTop += 1; el.style.zIndex = String(zTop); }
  const TASKBAR_H = 30; // the taskbar sits inside the desktop area; windows keep clear of it
  function clampWin(el) {
    const box = deskDesktop.getBoundingClientRect();
    if (deskNarrow()) { el.style.left = '4px'; el.style.top = '4px'; el.style.width = 'calc(100% - 8px)'; el.dataset.mobile = '1'; return; }
    if (el.dataset.mobile) { el.style.width = ''; delete el.dataset.mobile; }
    const maxX = Math.max(0, box.width - el.offsetWidth - 4);
    const maxY = Math.max(0, box.height - TASKBAR_H - el.offsetHeight - 4);
    el.style.left = Math.min(Math.max(0, parseFloat(el.style.left) || 0), maxX) + 'px';
    el.style.top = Math.min(Math.max(0, parseFloat(el.style.top) || 0), maxY) + 'px';
  }
  function placeWin(el) {
    const box = deskDesktop.getBoundingClientRect();
    el.style.width = '';
    if (box.width < 560) { el.style.left = '4px'; el.style.top = '4px'; el.style.width = 'calc(100% - 8px)'; el.dataset.mobile = '1'; return; }
    const n = winNodes.filter((w) => !w.hidden).length - 1;
    const x = Math.max(6, Math.round((box.width - el.offsetWidth) / 2) + n * 18);
    const y = Math.max(6, Math.round((box.height - TASKBAR_H - el.offsetHeight) / 2) + n * 16);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    requestAnimationFrame(() => clampWin(el));
  }
  function taskButton(id) {
    let b = taskBtns.querySelector(`[data-task="${id}"]`);
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.className = 'taskbtn'; b.dataset.task = id;
      b.addEventListener('click', () => { const el = winNode(id); if (!el) return; if (el.hidden) openWin(id); else minimizeWin(id); });
      taskBtns.append(b);
    }
    b.textContent = WIN_TITLE[id] || id;
    return b;
  }
  function syncTasks() {
    winNodes.forEach((w) => {
      const b = taskBtns.querySelector(`[data-task="${w.dataset.win}"]`);
      if (b) b.setAttribute('aria-pressed', String(!w.hidden));
    });
  }
  function openWin(id) {
    const el = winNode(id); if (!el) return;
    hideWizard();
    if (id === 'mines' && !msState) msReset();
    if (id === 'solitaire' && !solState) solNew();
    const firstOpen = el.hidden;
    el.hidden = false;
    bringFront(el);
    taskButton(id).setAttribute('aria-pressed', 'true');
    if (firstOpen && !el.dataset.placed) { el.dataset.placed = '1'; placeWin(el); }
    syncTasks();
    const focusable = el.querySelector('button:not(.win-btn), a[href]');
    if (focusable) focusable.focus({ preventScroll: true });
    toggleStart(false);
  }
  function closeWin(id) {
    const el = winNode(id); if (!el) return;
    el.hidden = true;
    delete el.dataset.placed;
    const b = taskBtns.querySelector(`[data-task="${id}"]`);
    if (b) b.remove();
    syncTasks();
  }
  function minimizeWin(id) {
    const el = winNode(id); if (!el) return;
    el.hidden = true;
    syncTasks();
  }
  function toggleStart(force) {
    const show = force === undefined ? startMenu.hidden : force;
    startMenu.hidden = !show;
    startBtn.setAttribute('aria-expanded', String(show));
    if (show) { const first = startMenu.querySelector('button'); if (first) first.focus(); }
  }
  startBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleStart(); });
  deskRoot.addEventListener('click', (e) => {
    if (!e.target.closest('#startMenu') && !e.target.closest('#startBtn')) toggleStart(false);
  });
  document.querySelectorAll('[data-open]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.open;
      if (id === 'wizard') { summonWizard(); toggleStart(false); return; }
      openWin(id);
    });
  });
  winNodes.forEach((w) => {
    w.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeWin(w.dataset.win)));
    w.querySelectorAll('[data-min]').forEach((b) => b.addEventListener('click', () => minimizeWin(w.dataset.win)));
    w.addEventListener('pointerdown', () => bringFront(w), true);
    const bar = w.querySelector('.win-title');
    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('.win-btn')) return;
      bringFront(w);
      const box = deskDesktop.getBoundingClientRect(), wr = w.getBoundingClientRect();
      const dx = e.clientX - wr.left, dy = e.clientY - wr.top;
      bar.setPointerCapture(e.pointerId);
      const move = (ev) => {
        if (deskNarrow()) return;
        w.style.left = Math.max(-6, Math.min(box.width - 36, ev.clientX - box.left - dx)) + 'px';
        w.style.top = Math.max(0, Math.min(box.height - TASKBAR_H - 22, ev.clientY - box.top - dy)) + 'px';
      };
      const end = () => {
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', end);
        bar.removeEventListener('pointercancel', end);
        clampWin(w);
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', end);
      bar.addEventListener('pointercancel', end);
    });
  });
  window.addEventListener('resize', () => {
    if (deskOverlay.hidden) return;
    winNodes.forEach((w) => { if (!w.hidden) clampWin(w); });
  });
  deskOverlay.addEventListener('click', (e) => { if (e.target.id === 'deskOv') closeLayers(); });
  let powering = 'on'; // 'on' -> 'off-anim' (chime + CRT collapse) -> actually shut down
  function shutDownDesk() {
    const scr = document.querySelector('#deskOv .screen');
    if (powering === 'off-anim') return;            // already switching off
    if (powering === 'on' && scr) {
      powering = 'off-anim';
      window.RoomSound && window.RoomSound.play('shutdown');
      setTimeout(() => window.RoomSound && window.RoomSound.play('crtoff'), 900);
      scr.classList.add('crt-off');
      setTimeout(() => { powering = 'done'; quietClose = true; shutDownDesk(); scr.classList.remove('crt-off'); }, 1350);
      return;
    }
    powering = 'on';
    booted = false; try { sessionStorage.removeItem('gabe-booted'); } catch (e) { /* fine */ }
    winNodes.forEach((w) => { w.hidden = true; delete w.dataset.placed; });
    taskBtns.innerHTML = '';
    hideWizard();
    clearInterval(msTimer); msTimer = null;
    msState = null;
    $('#msBoard').innerHTML = '';
    solState = null; solSel = null; solHistory = []; solWon = false;
    $('#solMsg').textContent = ''; $('#solMsg').classList.remove('won');
    closeLayers();
  }
  $('#shutRoom').addEventListener('click', shutDownDesk);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!startMenu.hidden) { toggleStart(false); e.stopPropagation(); }
  }, true);

  /* clock in the tray */
  function tickDeskClock() {
    const el = $('#w98Clock'); if (!el) return;
    try {
      el.textContent = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' }).format(new Date());
    } catch (e) { el.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  }
  tickDeskClock();
  setInterval(tickDeskClock, 20000);

  /* recent GitHub repositories, as desktop shortcuts */
  let reposLoaded = false;
  async function loadRepos() {
    if (reposLoaded) return; reposLoaded = true;
    try {
      const r = await fetch('https://api.github.com/users/GabrielCiolac/repos?sort=pushed&per_page=8');
      if (!r.ok) throw new Error(r.status);
      const box = $('#repos');
      (await r.json()).filter((x) => !x.fork).slice(0, 8).forEach((x) => {
        const a = document.createElement('a');
        a.className = 'wicon'; a.href = x.html_url; a.target = '_blank'; a.rel = 'noopener'; a.title = x.description || x.name;
        a.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 8h11l3-3h14v22H2z" fill="#ffe08a" stroke="#000"/><path d="M2 12h28" stroke="#000"/><path d="M6 17h20v10H6z" fill="#ffc24d" stroke="#000"/><path d="M9 20h8M9 23h12" stroke="#000"/></svg>';
        const label = document.createElement('span');
        label.textContent = x.name.replace(/\./g, '.' + String.fromCharCode(8203));
        a.append(label);
        box.append(a);
      });
    } catch (e) { reposLoaded = false; }
  }

  /* the desk wizard: an original pixel assistant, not a paperclip */
  /* ---------- Wallpaper (right-click the desktop) ---------- */
  // Original wallpapers. To add one, drop an image in room/ and add a line here.
  const PAW = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'><g fill='#2f6f6f'><ellipse cx='14' cy='18' rx='5' ry='4'/><circle cx='8' cy='11' r='2'/><circle cx='12' cy='8' r='2'/><circle cx='17' cy='8' r='2'/><circle cx='21' cy='11' r='2'/></g><g fill='#2f6f6f' transform='translate(28 28)'><ellipse cx='14' cy='18' rx='5' ry='4'/><circle cx='8' cy='11' r='2'/><circle cx='12' cy='8' r='2'/><circle cx='17' cy='8' r='2'/><circle cx='21' cy='11' r='2'/></g></svg>`);
  const WALLPAPERS = [
    { id: 'teal', name: '(None)', css: 'none', bg: '#008080' },
    { id: 'hills', name: 'Hills', css: 'url("room/wall-hills.webp")', bg: '#4d8fd6' },
    { id: 'night', name: 'Toronto Nights', css: 'url("room/wall-night.webp")', bg: '#0b0a2a' },
    { id: 'linusxp', name: 'Linus XP', css: 'url("room/wallpapers/4k-version-of-linus-windows-xp-wallpaper-v0-u3e2l1jt0ar61.webp")', bg: '#2e6fd6' },
    { id: 'paws', name: 'Muscles Was Here', css: `url("data:image/svg+xml,${PAW}")`, bg: '#3a8a8a', tile: true },
  ];
  let wallId = (() => { try { return localStorage.getItem('gabe-wallpaper') || 'teal'; } catch (e) { return 'teal'; } })(), wallPick = wallId;
  function wallStyle(el, w) {
    el.style.backgroundColor = w.bg; el.style.backgroundImage = w.css === 'none' ? 'none' : w.css;
    el.style.backgroundSize = w.tile ? '56px 56px' : 'cover'; el.style.backgroundRepeat = w.tile ? 'repeat' : 'no-repeat';
  }
  function setWallpaper(id) {
    const w = WALLPAPERS.find((x) => x.id === id) || WALLPAPERS[0]; wallId = w.id;
    wallStyle(deskRoot, w); try { localStorage.setItem('gabe-wallpaper', w.id); } catch (e) { /* this visit only */ }
  }
  function renderWallList() {
    const list = $('#dispList'); list.textContent = '';
    WALLPAPERS.forEach((w) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'disp-opt'; b.setAttribute('role', 'option');
      b.textContent = w.name; b.setAttribute('aria-selected', String(w.id === wallPick));
      b.addEventListener('click', () => { wallPick = w.id; renderWallList(); });
      b.addEventListener('dblclick', () => { wallPick = w.id; setWallpaper(w.id); closeWin('display'); });
      list.appendChild(b);
    });
    wallStyle($('#dispPreview'), WALLPAPERS.find((x) => x.id === wallPick) || WALLPAPERS[0]);
  }
  function openDisplay() { wallPick = wallId; renderWallList(); openWin('display'); }
  $('#dispApply').addEventListener('click', () => setWallpaper(wallPick));
  $('#dispOk').addEventListener('click', () => { setWallpaper(wallPick); closeWin('display'); });
  setWallpaper(wallId);
  // the right-click (or long-press) menu on empty desktop
  const ctx = $('#deskCtx');
  const onDesktopBg = (t) => !t.closest('.win, .wicon, .start, .wiz, .taskbar, .ctx, #repos a');
  function showCtx(x, y) {
    const box = deskDesktop.getBoundingClientRect(); ctx.hidden = false;
    ctx.style.left = Math.min(x - box.left, box.width - ctx.offsetWidth - 4) + 'px';
    ctx.style.top = Math.min(y - box.top, box.height - 30 - ctx.offsetHeight - 2) + 'px';
    const first = ctx.querySelector('.ctx-item:not(:disabled)'); first && first.focus({ preventScroll: true });
  }
  const hideCtx = () => { ctx.hidden = true; };
  deskDesktop.addEventListener('contextmenu', (e) => { if (!onDesktopBg(e.target)) return; e.preventDefault(); toggleStart(false); showCtx(e.clientX, e.clientY); });
  let pressT;
  deskDesktop.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || !onDesktopBg(e.target)) return;
    const t = e.touches[0]; clearTimeout(pressT); pressT = setTimeout(() => showCtx(t.clientX, t.clientY), 550);
  }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach((ev) => deskDesktop.addEventListener(ev, () => clearTimeout(pressT), { passive: true }));
  document.addEventListener('pointerdown', (e) => { if (!ctx.hidden && !e.target.closest('.ctx')) hideCtx(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ctx.hidden) { e.stopPropagation(); hideCtx(); } }, true);
  ctx.addEventListener('click', (e) => {
    const it = e.target.closest('[data-ctx]'); if (!it) return; hideCtx();
    if (it.dataset.ctx === 'wallpaper') openDisplay();
    if (it.dataset.ctx === 'refresh') { deskDesktop.style.visibility = 'hidden'; setTimeout(() => { deskDesktop.style.visibility = ''; }, 90); }
  });
  const WIZ_TIPS = [
    'Right-click the desktop to change the wallpaper. Long-press works on a phone.',
    'Welcome to Gabriel’s PC. Double-click a shortcut. Or single-click — it’s your computer now.',
    'The games are real. Minesweeper: right-click to plant a flag. On a phone, turn on Flag mode.',
    'Solitaire: double-click a card to send it straight up to the foundations.',
    'The yellow folders are my latest GitHub projects. They open in a new tab.',
    'There is a cat in this room who has strong opinions about keyboards.',
    'Start ▸ Shut Down closes the computer and puts you back in the room.',
    'I’m not a paperclip. I’m a wizard. Completely different licensing.',
  ];
  const WIZ_KEY = 'gabe-w98-wizard';
  let wizDismissed = false;
  try { wizDismissed = localStorage.getItem(WIZ_KEY) === 'off'; } catch (e) { /* private mode */ }
  let wizIndex = 0, wizTimer = null, wizWelcomeT = null, wizardSeen = false;
  function hideWizard() {
    clearTimeout(wizTimer);
    clearTimeout(wizWelcomeT);
    wizWelcomeT = null;
    $('#wiz').hidden = true;
  }
  function wizardSay(text, force) {
    if (wizDismissed && !force) return;
    clearTimeout(wizWelcomeT);
    $('#wizText').textContent = text;
    $('#wiz').hidden = false;
    clearTimeout(wizTimer);
    wizTimer = setTimeout(() => { $('#wiz').hidden = true; }, 11000);
  }
  function summonWizard() {
    wizDismissed = false;
    try { localStorage.removeItem(WIZ_KEY); } catch (e) { /* private mode */ }
    wizardSay(WIZ_TIPS[wizIndex % WIZ_TIPS.length], true);
  }
  $('#wizNext').addEventListener('click', () => {
    wizIndex = (wizIndex + 1) % WIZ_TIPS.length;
    wizardSay(WIZ_TIPS[wizIndex], true);
  });
  $('#wizClose').addEventListener('click', () => {
    wizDismissed = true;
    clearTimeout(wizTimer);
    $('#wiz').hidden = true;
    try { localStorage.setItem(WIZ_KEY, 'off'); } catch (e) { /* private mode */ }
  });
  $('#wiz').addEventListener('pointerenter', () => clearTimeout(wizTimer));
  $('#wiz').addEventListener('pointerleave', () => {
    if (!$('#wiz').hidden) wizTimer = setTimeout(() => { $('#wiz').hidden = true; }, 6000);
  });
  deskRoot.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#wiz') && e.target.closest('.win')) hideWizard();
  }, true);

  /* ---- boot: BIOS check, GabeOS 98 splash, then the desktop with its chime ---- */
  const S = window.RoomSound;
  let booted = (() => { try { return sessionStorage.getItem('gabe-booted') === '1'; } catch (e) { return false; } })();
  let bootTimers = [], booting = false;
  const BIOS = [
    '<b>GabeBIOS</b> v4.98  (C) 1998 Gabe Industries, Toronto',
    '',
    'Main Processor : 233 MHz (probably)',
    'Memory Test    : <span id="biosMem">0</span>K',
    '',
    'Detecting IDE Primary Master ... <b>MUSCLES-HDD 2.1GB</b>',
    'Detecting IDE Primary Slave  ... None',
    'Keyboard ..................... <i>cat detected, ignoring</i>',
    '',
    'Press DEL to enter SETUP',
  ];
  function finishBoot() {
    if (!booting) return;
    booting = false; bootTimers.forEach(clearTimeout); bootTimers = [];
    $('#boot').hidden = true; booted = true; try { sessionStorage.setItem('gabe-booted', '1'); } catch (e) { /* fine */ }
    S && S.play('boot');
    afterBoot();
  }
  function runBoot() {
    booting = true; const boot = $('#boot'), bios = $('#bios'), splash = $('#splash');
    boot.hidden = false; splash.hidden = true; bios.hidden = false; bios.innerHTML = '';
    S && S.play('crt'); S && S.play('hdd', 3.2);
    const at = (ms, fn) => bootTimers.push(setTimeout(fn, ms));
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    BIOS.forEach((line, i) => at(120 + i * 110, () => {
      bios.innerHTML += line + '\n';
      if (line.includes('biosMem')) {
        const el = $('#biosMem'); let k = 0;
        const count = () => { k = Math.min(65536, k + 4096); if (el) el.textContent = k + (k === 65536 ? ' OK' : ''); if (k < 65536) at(28, count); };
        count();
      }
    }));
    at(reduce ? 900 : 1700, () => { bios.hidden = true; splash.hidden = false; });
    at(reduce ? 1700 : 4000, finishBoot);
  }
  ['click', 'keydown'].forEach((ev) => $('#boot').addEventListener(ev, finishBoot));
  document.addEventListener('keydown', () => { if (booting) finishBoot(); });
  function openDesk() {
    openLayer('#deskOv', '#startBtn');
    if (!booted) { runBoot(); return; }
    S && S.play('crt');
    afterBoot();
  }
  function afterBoot() {
    tickDeskClock();
    toggleStart(false);
    loadRepos();
    if (!wizardSeen) {
      wizardSeen = true;
      wizWelcomeT = setTimeout(() => { if (!deskOverlay.hidden) wizardSay(WIZ_TIPS[wizIndex]); }, 900);
    }
  }

  /* ---- Minesweeper ---- */
  let msState = null, msTimer = null, msSeconds = 0, msFlagMode = false;
  const MS_SIZE = 9, MS_MINES = 10;
  const msLed = (n) => (n < 0 ? '-' + String(Math.min(99, -n)).padStart(2, '0') : String(Math.min(999, n)).padStart(3, '0'));
  function msBuild() {
    const board = $('#msBoard');
    board.innerHTML = '';
    board.style.gridTemplateColumns = `repeat(${MS_SIZE}, var(--mc))`;
    for (let i = 0; i < MS_SIZE * MS_SIZE; i++) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ms-cell'; b.dataset.i = String(i);
      b.setAttribute('role', 'gridcell');
      board.append(b);
    }
  }
  function msReset() {
    msState = W98.minesweeper(MS_SIZE, MS_SIZE, MS_MINES);
    clearInterval(msTimer); msTimer = null; msSeconds = 0;
    $('#msFace').textContent = '🙂';
    $('#msTime').textContent = '000';
    msRender();
  }
  function msRender() {
    const board = $('#msBoard');
    if (!board.children.length) msBuild();
    msState.cells.forEach((c, i) => {
      const el = board.children[i];
      let cls = 'ms-cell';
      if (c.open) cls += ' open';
      if (c.flag) cls += ' flag';
      if (c.open && c.mine) cls += ' mine';
      if (c.open && c.adj) cls += ' n' + c.adj;
      if (msState.lost && c.mine && !c.flag) cls += ' boom';
      if (msState.lost && c.flag && !c.mine) cls += ' bad';
      el.className = cls;
      let text = '';
      if (msState.lost && c.flag && !c.mine) text = '✕';
      else if (c.open && c.mine) text = '✹';
      else if (c.flag) text = '⚑';
      else if (c.open && c.adj) text = String(c.adj);
      el.textContent = text;
      const what = c.open ? (c.mine ? 'mine' : c.adj ? c.adj + ' nearby mines' : 'empty') : c.flag ? 'flagged' : 'hidden';
      el.setAttribute('aria-label', `Row ${Math.floor(i / MS_SIZE) + 1}, column ${(i % MS_SIZE) + 1}: ${what}`);
    });
    $('#msMines').textContent = msLed(W98.remaining(msState));
  }
  function msTick() {
    if (msTimer) return;
    msTimer = setInterval(() => {
      msSeconds = Math.min(999, msSeconds + 1);
      $('#msTime').textContent = msLed(msSeconds);
    }, 1000);
  }
  function msStop() { clearInterval(msTimer); msTimer = null; }
  const snd = (n, a) => window.RoomSound && window.RoomSound.play(n, a);
  const msOpenCount = () => msState ? msState.cells.filter((c) => c.open).length : 0;
  function msSound(r, before) {
    if (r.lost) snd('boom');
    else if (r.won) snd('win');
    else if (r.changed) { const n = msOpenCount() - before; snd(n > 3 ? 'cascade' : 'tick', n); }
  }
  function msResult(r) {
    if (r.lost) { msStop(); $('#msFace').textContent = '😵'; wizardSay('Boom. That was a mine. Click the little face to start a new board.'); }
    else if (r.won) { msStop(); $('#msFace').textContent = '😎'; wizardSay('Minesweeper cleared. Extremely 1998 of you.'); }
  }
  $('#msBoard').addEventListener('click', (e) => {
    const cell = e.target.closest('.ms-cell');
    if (!cell || !msState || msState.lost || msState.won) return;
    const i = Number(cell.dataset.i);
    if (msFlagMode) { if (W98.toggleFlag(msState, i)) snd(msState.cells[i].flag ? 'flag' : 'unflag'); msRender(); return; }
    const wasStarted = msState.started, before = msOpenCount();
    const r = W98.reveal(msState, i);
    msSound(r, before);
    if (!wasStarted && msState.started) msTick();
    msRender();
    msResult(r);
  });
  $('#msBoard').addEventListener('contextmenu', (e) => {
    const cell = e.target.closest('.ms-cell');
    if (!cell || !msState) return;
    e.preventDefault();
    if (msState.lost || msState.won) return;
    const fi = Number(cell.dataset.i);
    if (W98.toggleFlag(msState, fi)) snd(msState.cells[fi].flag ? 'flag' : 'unflag');
    msRender();
  });
  $('#msBoard').addEventListener('dblclick', (e) => {
    const cell = e.target.closest('.ms-cell');
    if (!cell || !msState) return;
    const before = msOpenCount(), r = W98.chord(msState, Number(cell.dataset.i));
    if (r.changed) { msSound(r, before); msRender(); msResult(r); }
  });
  $('#msFace').addEventListener('click', () => { snd('click'); msReset(); });
  $('#msFlag').addEventListener('click', () => {
    msFlagMode = !msFlagMode;
    $('#msFlag').setAttribute('aria-pressed', String(msFlagMode));
    $('#msFlag').textContent = 'Flag mode: ' + (msFlagMode ? 'on' : 'off');
  });

  /* ---- Solitaire ---- */
  const SUIT_CHAR = ['♠', '♥', '♦', '♣'];
  let solState = null, solSel = null, solHistory = [], solWon = false;
  const solSnapshot = () => JSON.stringify(solState);
  function solRemember(snap) {
    solHistory.push(snap);
    if (solHistory.length > 80) solHistory.shift();
  }
  function solCheckWin() {
    if (solWon || !W98.isWon(solState)) return;
    solWon = true;
    $('#solMsg').textContent = 'You win!';
    $('#solMsg').classList.add('won');
    wizardSay('Solitaire solved. I knew you had it in you.');
  }
  function solCard(card, from) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'card';
    const selected = solSel && solSel.t === from.t && solSel.col === from.col &&
      (from.t !== 'tableau' || solSel.idx === from.idx);
    if (selected) el.classList.add('sel');
    if (!card.up) {
      el.classList.add('back');
      el.setAttribute('aria-label', 'Face-down card');
      return el;
    }
    if (W98.isRed(card)) el.classList.add('red');
    const rank = W98.RANKS[card.rank], suit = SUIT_CHAR[card.suit];
    const corner = document.createElement('span'); corner.className = 'r'; corner.textContent = rank + suit;
    const big = document.createElement('span'); big.className = 'big'; big.textContent = suit;
    const corner2 = document.createElement('span'); corner2.className = 's2'; corner2.textContent = rank + suit;
    el.append(corner, big, corner2);
    el.setAttribute('aria-label', `${rank} of ${W98.SUITS[card.suit]}`);
    el.addEventListener('click', (e) => { e.stopPropagation(); solClick(from); });
    el.addEventListener('dblclick', (e) => { e.preventDefault(); e.stopPropagation(); solAuto(from); });
    return el;
  }
  function solSelect(from) {
    const run = W98.runFrom(solState, from);
    solSel = run && W98.isRun(run) ? from : null;
    solRender();
  }
  function solTryMove(from, to) {
    if (!solState || solWon) return false;
    const snap = solSnapshot();
    if (!W98.move(solState, from, to)) return false;
    solRemember(snap);
    solSel = null;
    solRender(); solCheckWin();
    return true;
  }
  function solAuto(from) {
    if (!solState || solWon) return;
    const snap = solSnapshot();
    if (W98.auto(solState, from) < 0) return;
    solRemember(snap);
    solSel = null;
    solRender(); solCheckWin();
  }
  function solClick(from) {
    if (solWon) return;
    if (solSel) {
      const same = solSel.t === from.t && solSel.col === from.col &&
        (from.t !== 'tableau' || solSel.idx === from.idx);
      if (same) { solSel = null; solRender(); return; }
      if (from.t === 'tableau' || from.t === 'foundation') {
        if (solTryMove(solSel, { t: from.t, col: from.col })) return;
      }
    }
    solSelect(from);
  }
  function solNew() {
    solState = W98.newGame();
    solSel = null; solHistory = []; solWon = false;
    const msg = $('#solMsg');
    if (msg) { msg.textContent = ''; msg.classList.remove('won'); }
    solRender();
  }
  function solRender() {
    if (!solState) return;
    const stock = $('#solStock');
    stock.innerHTML = '';
    stock.classList.toggle('empty', !solState.stock.length);
    if (solState.stock.length) {
      const back = document.createElement('div'); back.className = 'card back'; stock.append(back);
      stock.setAttribute('aria-label', `Stock: ${solState.stock.length} cards. Click to draw.`);
    } else {
      stock.textContent = '↻';
      stock.setAttribute('aria-label', 'Recycle the waste pile');
    }
    const waste = $('#solWaste');
    waste.innerHTML = '';
    const wt = W98.top(solState.waste);
    if (wt) waste.append(solCard(wt, { t: 'waste' }));
    waste.setAttribute('aria-label', wt ? `Waste: ${W98.RANKS[wt.rank]} of ${W98.SUITS[wt.suit]}` : 'Waste pile: empty');

    document.querySelectorAll('.sol-found').forEach((box) => {
      const f = Number(box.dataset.col);
      box.innerHTML = '';
      const t = W98.top(solState.foundations[f]);
      if (t) {
        box.append(solCard(t, { t: 'foundation', col: f }));
        box.setAttribute('aria-label', `Foundation ${f + 1}: ${W98.RANKS[t.rank]} of ${W98.SUITS[t.suit]}`);
      } else {
        box.setAttribute('aria-label', `Foundation ${f + 1}: empty`);
      }
      box.onclick = (e) => {
        if (e.target.closest('.card')) return;
        if (solSel) solTryMove(solSel, { t: 'foundation', col: f });
      };
    });

    const tab = $('#solTableau');
    tab.innerHTML = '';
    solState.tableau.forEach((pile, col) => {
      const colEl = document.createElement('div');
      colEl.className = 'sol-col'; colEl.dataset.col = String(col);
      let y = 0, last = 0;
      pile.forEach((card, idx) => {
        const el = solCard(card, { t: 'tableau', col, idx });
        el.style.top = `calc(var(--cw) * ${y})`;
        last = y;
        colEl.append(el);
        y += card.up ? 0.44 : 0.22;
      });
      colEl.style.height = `calc(var(--cw) * ${last + 1.42})`;
      colEl.addEventListener('click', (e) => {
        if (e.target !== colEl || !solSel) return;
        solTryMove(solSel, { t: 'tableau', col });
      });
      tab.append(colEl);
    });
  }
  $('#solStock').addEventListener('click', () => {
    if (!solState || solWon) return;
    const snap = solSnapshot();
    if (!W98.draw(solState)) return;
    solRemember(snap);
    solSel = null;
    solRender();
  });
  $('#solNew').addEventListener('click', solNew);
  $('#solUndo').addEventListener('click', () => {
    if (!solHistory.length) return;
    solState = JSON.parse(solHistory.pop());
    solSel = null; solWon = false;
    $('#solMsg').textContent = '';
    $('#solMsg').classList.remove('won');
    solRender();
  });

  /* deep links for testing: #desk, #desk-mines, #desk-sol, #desk-about, #desk-wizard */
  if (location.hash.startsWith('#desk')) {
    setTimeout(() => {
      openDesk();
      if (location.hash.includes('mines')) openWin('mines');
      else if (location.hash.includes('sol')) openWin('solitaire');
      else if (location.hash.includes('about')) openWin('about');
      if (location.hash.includes('wizard')) summonWizard();
    }, 140);
  }
  document.querySelectorAll('.hot').forEach((el) => {
    el.addEventListener('pointerenter', (e) => { setSay(el.dataset.label); moveTip(e, el.dataset.label); });
    el.addEventListener('pointermove', (e) => moveTip(e, el.dataset.label));
    el.addEventListener('pointerleave', () => { setSay(IDLE); hideTip(); });
    el.addEventListener('focus', () => setSay(el.dataset.label));
    el.addEventListener('blur', () => setSay(IDLE));
    el.addEventListener('click', () => act(el));
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(el); } });
  });
  document.querySelectorAll('.slot[data-target]').forEach((b) => {
    b.addEventListener('pointerenter', () => setSay(b.dataset.label)); b.addEventListener('pointerleave', () => setSay(IDLE));
    b.addEventListener('click', () => act(document.getElementById(b.dataset.target)));
  });
  $('#noteClose').addEventListener('click', closeLayers);
  $('#scrim').addEventListener('click', (e) => { if (e.target.id === 'scrim') closeLayers(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLayers(); });

  /* ---------- Toronto time of day + live weather ---------- */
  const R = window.RoomLogic, NS = 'http://www.w3.org/2000/svg';
  const state = { tempC: null, code: null, sunriseMin: null, sunsetMin: null, phaseSel: 'auto', wxSel: 'auto', tSel: 'auto', fetched: false };
  const rand = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 60; i++) {
    const x = rand(670, 1000), y = rand(90, 470), l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', x - 3); l.setAttribute('y2', y + 13); l.setAttribute('class', 'drop');
    l.style.animationDuration = rand(.5, .85) + 's'; l.style.animationDelay = -rand(0, 1) + 's'; $('#wxRain').appendChild(l);
  }
  for (let i = 0; i < 55; i++) {
    const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', rand(670, 1000)); c.setAttribute('cy', rand(90, 470)); c.setAttribute('r', rand(1.2, 2.8));
    c.setAttribute('class', 'flake'); c.style.animationDuration = rand(4, 9) + 's'; c.style.animationDelay = -rand(0, 9) + 's'; $('#wxSnow').appendChild(c);
  }
  let flashT;
  function applyWeather() {
    const code = state.wxSel === 'auto' ? state.code : Number(state.wxSel), w = R.weatherFor(code);
    window.RoomSound && window.RoomSound.setRain(w.kind === 'rain' || w.kind === 'storm' ? w.intensity : 0);
    // snow day: a fire on the old CRT, and its crackle if sound is on
    const snowing = w.kind === 'snow';
    $('#crtFire').style.display = snowing ? '' : 'none'; document.documentElement.dataset.fire = snowing ? 'on' : 'off';
    $('#hot-pc').dataset.label = snowing ? 'Warm up by the screen (or boot it up)' : 'Boot up the computer';
    window.RoomSound && window.RoomSound.setFire(snowing);
    const tint = { clear: 0, clouds: .18 * w.intensity + .05, fog: .1, rain: .32, snow: .2, storm: .45 }[w.kind];
    $('#wxTint').setAttribute('opacity', tint);
    $('#wxClouds').setAttribute('opacity', w.kind === 'clear' ? 0 : w.kind === 'fog' ? .3 : Math.min(1, .45 + w.intensity * .5));
    $('#wxFog').setAttribute('opacity', w.kind === 'fog' ? .5 : 0);
    $('#wxRain').style.display = (w.kind === 'rain' || w.kind === 'storm') ? '' : 'none';
    $('#wxRain').setAttribute('opacity', w.kind === 'storm' ? .9 : .4 + w.intensity * .4);
    $('#wxSnow').style.display = w.kind === 'snow' ? '' : 'none';
    clearInterval(flashT);
    if (w.kind === 'storm' && !matchMedia('(prefers-reduced-motion: reduce)').matches) flashT = setInterval(() => {
      if (Math.random() > .35) return; const f = $('#wxFlash');
      f.setAttribute('opacity', .85); setTimeout(() => f.setAttribute('opacity', 0), 90); setTimeout(() => f.setAttribute('opacity', .6), 180); setTimeout(() => f.setAttribute('opacity', 0), 260);
    }, 2500);
    const t = state.tSel === 'auto' ? state.tempC : Number(state.tSel), top = R.thermoTopY(t == null ? -30 : t);
    $('#thermoLiquid').setAttribute('y', top.toFixed(1)); $('#thermoLiquid').setAttribute('height', (R.THERMO.bulbY - top).toFixed(1));
    $('#hot-thermo').dataset.label = t == null ? 'Check the thermometer' : `${Math.round(t)}°C outside`;
    return w;
  }
  function currentPhase() {
    if (state.phaseSel !== 'auto') return state.phaseSel;
    return R.phaseFor(R.torontoMinutes(new Date()), state.sunriseMin, state.sunsetMin);
  }
  function applyPhase() {
    const ph = currentPhase();
    document.documentElement.dataset.phase = ph;
    document.querySelectorAll('.room').forEach((img) => {
      const on = img.dataset.phase === ph;
      if (on && !img.getAttribute('href')) img.setAttribute('href', img.dataset.src);
      img.setAttribute('opacity', on ? 1 : 0);
    });
    return ph;
  }
  function status() {
    const w = applyWeather(), ph = applyPhase();
    if (!$('#preview').hidden) $('#wxStatus').textContent = state.fetched
      ? `Toronto now: ${state.tempC == null ? '?' : Math.round(state.tempC) + '°C'}, ${R.weatherFor(state.code).label}. Showing ${ph}, ${w.label}.`
      : `No live weather yet. Showing ${ph}, ${w.label}.`;
  }
  async function fetchWeather() {
    try {
      // The NAS refreshes /data/weather.json hourly; Open-Meteo directly is only a fallback.
      let r = await fetch('data/weather.json', { cache: 'no-cache' }).catch(() => null);
      if (!r || !r.ok) r = await fetch(R.openMeteoUrl());
      if (!r.ok) throw new Error(r.status);
      Object.assign(state, R.parseOpenMeteo(await r.json())); state.fetched = true;
    } catch (e) { /* keep the last reading; the room still follows the clock */ }
    status();
  }
  status(); fetchWeather();
  setInterval(fetchWeather, 10 * 60 * 1000); setInterval(status, 60 * 1000);
  // preview panel: open with #preview to flip through every time of day and weather
  function showPreview() { $('#preview').hidden = location.hash !== '#preview'; status(); }
  window.addEventListener('hashchange', showPreview); showPreview();
  const group = (attr, key) => document.querySelectorAll(`[${attr}]`).forEach((b, _, all) => b.addEventListener('click', () => {
    state[key] = b.getAttribute(attr); all.forEach(x => x.setAttribute('aria-pressed', String(x === b))); status();
  }));
  group('data-ph', 'phaseSel'); group('data-wx', 'wxSel'); group('data-t', 'tSel');

  /* ---------- Water the plant (per visitor, saved in localStorage) ---------- */
  const PKEY = 'gabe-plant';
  const loadPlant = () => { try { return JSON.parse(localStorage.getItem(PKEY)); } catch (e) { return null; } };
  const savePlant = (v) => { try { localStorage.setItem(PKEY, JSON.stringify(v)); } catch (e) { /* this visit only */ } };
  let plantSaved = loadPlant(), pouring = false, refusals = 0;
  const PLANT_NOTE = {
    wilted: ['Water the poor plant', 'The plant is wilted and very dramatic about it.'],
    droopy: ['Water the plant', 'The plant looks thirsty.'],
    ok:     ['Water the plant', 'The plant looks fine. A little water wouldn\u2019t hurt.'],
    bloom:  ['Water the plant', 'The plant is thriving. It even flowered.'],
  };
  const AFTER = {
    droopy: 'The plant perks up a little.',
    ok:     'The plant stands up straight again.',
    bloom:  'The plant is so happy it flowered!',
  };
  const REFUSE = ['It\u2019s drowning. Gabe says stop.', 'That plant has had enough water for a week.', 'You\u2019re making a swamp.', 'Glub.', 'Gabe confiscates the watering can.'];
  function showPlant() {
    const st = window.RoomLogic.plantStage(window.RoomLogic.plantMoisture(plantSaved, Date.now()));
    $('#sillPatch').style.display = st === 'ok' ? 'none' : '';
    $('#glassMaskImg').setAttribute('href', st === 'ok' ? 'room/glass-mask.png' : 'room/glass-mask-empty.png');
    document.querySelectorAll('#plantLayer image').forEach((im) => { im.style.display = im.dataset.stage === st ? '' : 'none'; });
    const locked = window.RoomLogic.plantLocked(plantSaved, Date.now());
    const pl = $('#hot-plant');
    pl.classList.toggle('off', locked); pl.tabIndex = locked ? -1 : 0;
    locked ? pl.setAttribute('aria-disabled', 'true') : pl.removeAttribute('aria-disabled');
    const [label, note] = PLANT_NOTE[st], el = $('#hot-plant');
    el.dataset.label = label; el.dataset.note = note;
    el.setAttribute('aria-label', 'The plant on the windowsill (' + (st === 'ok' ? 'doing fine' : st) + '): water it');
    return st;
  }
  function waterTheRoomPlant() {
    if (pouring || $('#hot-plant').classList.contains('off')) return;
    const r = window.RoomLogic.waterPlant(plantSaved, Date.now());
    if (r.refused) {
      // Gabe says stop once; the plant then ignores you until it has dried out a bit
      speak(905, 330, REFUSE[refusals++ % REFUSE.length]); setSay('The soil is soaked.');
      plantSaved = Object.assign({}, r.saved, { stopped: true }); savePlant(plantSaved); hideTip(); showPlant();
      return;
    }
    pouring = true; refusals = 0;
    const can = $('#can'), tilt = $('#canTilt'), drops = $('#drops'), NS2 = 'http://www.w3.org/2000/svg';
    drops.textContent = '';
    for (let i = 0; i < 6; i++) {
      const d = document.createElementNS(NS2, 'ellipse');
      d.setAttribute('cx', 930 + (i % 3) * 3); d.setAttribute('cy', 380); d.setAttribute('rx', 2); d.setAttribute('ry', 3);
      d.setAttribute('class', 'drop'); d.style.animationDelay = (i * 0.08) + 's'; drops.appendChild(d);
    }
    drops.style.display = 'none'; can.style.display = ''; setSay('Glug glug glug\u2026');
    setTimeout(() => window.RoomSound && window.RoomSound.play('glug'), 300);
    requestAnimationFrame(() => tilt.classList.add('pour'));
    setTimeout(() => { drops.style.display = ''; }, 300);
    setTimeout(() => {
      plantSaved = r.saved; savePlant(plantSaved);
      const st = showPlant(), pl = $('#plantLayer');
      pl.classList.remove('perk'); void pl.getBBox(); pl.classList.add('perk');
      tilt.classList.remove('pour'); drops.style.display = 'none';
      setSay(AFTER[st] || 'The plant drinks it up.');
    }, 1500);
    setTimeout(() => { can.style.display = 'none'; pouring = false; }, 1900);
  }
  $('#hot-plant').addEventListener('pointerenter', () => setSay($('#hot-plant').dataset.note));
  showPlant(); setInterval(showPlant, 5 * 60 * 1000);
  // preview panel: jump the plant to any state (sets the saved moisture)
  document.querySelectorAll('[data-plant]').forEach((b) => b.addEventListener('click', () => {
    plantSaved = { m: Number(b.dataset.plant), t: Date.now() }; savePlant(plantSaved); refusals = 0; showPlant();
    setSay('Plant set to ' + b.textContent.toLowerCase() + '.');
  }));
  /* ---------- Christmas lights ---------- */
  // swags hang between anchor points on the curtain rod and the top of the door frame
  const SWAGS = [
    [[684, 46], [760, 34], 18], [[760, 34], [840, 24], 18], [[840, 24], [920, 25], 18], [[920, 25], [1000, 36], 18], [[1000, 36], [1076, 52], 18],
    [[112, 66], [245, 58], 20], [[245, 58], [378, 72], 20],
  ];
  const BULB_COLORS = ['#ff4d4d', '#ffd24d', '#4dff88', '#4dc3ff', '#ff7ad9'];
  let lightsOn = (() => { try { return localStorage.getItem('gabe-lights') !== 'off'; } catch (e) { return true; } })();
  (function buildLights() {
    const NS4 = 'http://www.w3.org/2000/svg', mk = (tag, attrs, parent) => { const e = document.createElementNS(NS4, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
    let n = 0;
    SWAGS.forEach(([[x0, y0], [x1, y1], sag]) => {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + sag * 2, d = `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`;
      mk('path', { d }, $('#lightsWire')); mk('path', { d }, $('#lightsHit'));
      const count = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 18));
      for (let i = 1; i < count; i++) {
        const t = i / count, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
        const col = BULB_COLORS[n++ % BULB_COLORS.length], tilt = (Math.random() * 30 - 15).toFixed(0);
        const g = mk('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt})` }, $('#lightsBulbs'));
        mk('rect', { x: -1.8, y: -1, width: 3.6, height: 3, fill: '#2a2a2a', stroke: '#1b0f24', 'stroke-width': 1 }, g);
        mk('ellipse', { cx: 0, cy: 6, rx: 3.2, ry: 4.6, fill: col, stroke: '#1b0f24', 'stroke-width': 1.4 }, g);
        const glow = mk('circle', { cx: x.toFixed(1), cy: (y + 6).toFixed(1), r: 9, fill: col }, $('#lightsGlow'));
        glow.style.animationDelay = (-Math.random() * 2.4).toFixed(2) + 's';
      }
    });
  })();
  function setLights(on) {
    lightsOn = on; try { localStorage.setItem('gabe-lights', on ? 'on' : 'off'); } catch (e) { /* this visit only */ }
    const label = on ? 'Switch the lights off' : 'Switch the lights on';
    $('#hot-lights').classList.toggle('off', !on); $('#slotLights').classList.toggle('off', !on);
    $('#hot-lights').dataset.label = label; $('#slotLights').dataset.label = label;
    $('#hot-lights').setAttribute('aria-label', 'Christmas lights: ' + label.toLowerCase().replace('switch the lights ', 'switch them '));
  }
  setLights(lightsOn);

  /* ---------- Sound on/off (off until the visitor turns it on) ---------- */
  const soundBtn = $('#slotSound');
  function showSound() {
    const on = !!(window.RoomSound && window.RoomSound.isEnabled());
    soundBtn.setAttribute('aria-pressed', String(on)); soundBtn.setAttribute('aria-label', 'Sound: ' + (on ? 'on' : 'off'));
    soundBtn.dataset.label = on ? 'Turn the sound off' : 'Turn the sound on';
  }
  soundBtn.addEventListener('pointerenter', () => setSay(soundBtn.dataset.label)); soundBtn.addEventListener('pointerleave', () => setSay(IDLE));
  soundBtn.addEventListener('click', () => {
    if (!window.RoomSound) return;
    const on = window.RoomSound.setEnabled(!window.RoomSound.isEnabled()); showSound(); setSay(on ? 'Sound on.' : 'Sound off.');
    if (on) { window.RoomSound.play('click'); applyWeather(); }
  });
  showSound();

  /* ---------- Holidays ---------- */
  // Art that exists per holiday. Gabe's hat is in his sprite frame (1024x1536); hide = the bit of hair the hat squashes.
  // Muscles' hat: sprite size, brim centre and brim width in sprite px; it is placed on her head in every pose.
  const HOLIDAY_ART = {
    christmas: {
      decor: true, lights: true, catSpot: 'tree', dropSpots: ['rug'],
      gabeHat: { href: 'room/gabe-hat-christmas.webp', x: 249, y: 109, w: 443, h: 315, hide: { href: 'room/gabe-hide-christmas.png', x: 248, y: 39, w: 463, h: 604 } },
      catHat: { href: 'room/cathat-christmas.webp', w: 181, h: 134, cx: 59.6, cy: 103.1, bw: 113.8 },
      greet: 'Merry Christmas! Muscles already found the presents.',
    },
    halloween: {
      decor: true, dropSpots: ['rug'], 
      gabeHat: { href: 'room/gabe-hat-halloween.webp', x: 303, y: 168, w: 460, h: 556, hide: { href: 'room/gabe-hide-halloween.png', x: 248, y: 39, w: 463, h: 723 } },
      catHat: { href: 'room/cathat-halloween.webp', w: 171, h: 154, cx: 90.0, cy: 142.1, bw: 146.5, k: 1.15 },
      greet: 'Happy Halloween! Do you like my costume?',
    },
    newyear: {
      decor: true, dropSpots: ['rug'], 
      gabeHat: { href: 'room/gabe-hat-newyear.webp', x: 287, y: 44, w: 398, h: 319, hide: { href: 'room/gabe-hide-newyear.png', x: 248, y: 39, w: 463, h: 604 } },
      catHat: { href: 'room/cathat-newyear.webp', w: 132, h: 203, cx: 67.0, cy: 187.2, bw: 126.5, k: 1.15 },
      greet: 'Happy New Year! Muscles stayed up till midnight. Barely.',
    },
    easter: {
      decor: true, dropSpots: ['rug'], 
      gabeHat: { href: 'room/gabe-hat-easter.webp', x: 270, y: 15, w: 469, h: 627, hide: { href: 'room/gabe-hide-easter.png', x: 248, y: 39, w: 462, h: 604 } },
      catHat: { href: 'room/cathat-easter.webp', w: 142, h: 103, cx: 71, cy: 103.2, bw: 141.5, k: 1.05, drop: 0.2 },
      greet: 'Happy Easter! There are eggs hidden in here somewhere.',
    },
    stjean: {
      decor: true, 
      gabeHat: { href: 'room/gabe-hat-stjean.webp', x: 353, y: 158, w: 420, h: 230, hide: { href: 'room/gabe-hide-stjean.png', x: 248, y: 39, w: 463, h: 604 } },
      catHat: { href: 'room/cathat-stjean.webp', w: 153, h: 129, cx: 76.4, cy: 109.6, bw: 152.8, k: 0.9 },
      greet: 'Bonne Saint-Jean!',
    },
    canada: {
      decor: true, 
      gabeHat: { href: 'room/gabe-hat-canada.webp', x: 352, y: 129, w: 404, h: 262, hide: { href: 'room/gabe-hide-canada.png', x: 248, y: 39, w: 463, h: 604 } },
      catHat: { href: 'room/cathat-canada.webp', w: 127, h: 200, cx: 64.2, cy: 184.0, bw: 125.0, k: 1.15 },
      greet: 'Happy Canada Day!',
    },
    thanksgiving: {
      decor: true, dropSpots: ['rug'], 
      gabeHat: { href: 'room/gabe-hat-thanksgiving.webp', x: 288, y: 160, w: 429, h: 202, hide: { href: 'room/gabe-hide-thanksgiving.png', x: 248, y: 39, w: 462, h: 604 } },
      catHat: { href: 'room/cathat-thanksgiving.webp', w: 173, h: 111, cx: 86.5, cy: 66.9, bw: 173.0, k: 1.35 },
      greet: 'Happy Thanksgiving! I\u2019m thankful you stopped by.',
    },
    birthday: {
      decor: true, dropSpots: ['rug'], 
      gabeHat: { href: 'room/gabe-hat-birthday.webp', x: 509, y: 43, w: 231, h: 582, hide: { href: 'room/gabe-hide-birthday.png', x: 248, y: 39, w: 463, h: 604 } },
      catHat: { href: 'room/cathat-birthday.webp', w: 124, h: 191, cx: 62.1, cy: 175.5, bw: 123.2, k: 1.15 },
      greet: 'It\u2019s my birthday! Thanks for stopping by.',
    },
  };
  let holiday = null, holSel = 'auto';
  function setHref(el, href) { if (href) el.setAttribute('href', href); else el.removeAttribute('href'); }
  function applyHoliday() {
    const R2 = window.RoomLogic, t = R2.torontoDate(new Date());
    const next = holSel === 'auto' ? R2.holidayFor(t.y, t.m, t.d) : holSel === 'none' ? null : holSel;
    if (next === holiday && document.documentElement.dataset.holiday !== undefined) return;
    holiday = next; const art = HOLIDAY_ART[holiday] || {};
    if (holiday) document.documentElement.dataset.holiday = holiday; else document.documentElement.dataset.holiday = '';
    document.querySelectorAll('#decor > g').forEach((g) => { g.style.display = art.decor && g.dataset.holiday === holiday ? '' : 'none'; });
    $('#hot-lights').style.display = art.lights ? '' : 'none'; $('#slotLights').hidden = !art.lights;
    // Gabe's hat, and hide the hair it squashes
    const gh = art.gabeHat;
    $('#gabeHat').style.display = gh ? '' : 'none';
    if (gh) { const im = $('#gabeHatImg'); setHref(im, gh.href); ['x', 'y'].forEach((k) => im.setAttribute(k, gh[k])); im.setAttribute('width', gh.w); im.setAttribute('height', gh.h); }
    const hide = gh && gh.hide, hm = $('#gabeHideImg');
    if (hide) { setHref(hm, hide.href); hm.setAttribute('x', hide.x); hm.setAttribute('y', hide.y); hm.setAttribute('width', hide.w); hm.setAttribute('height', hide.h); }
    document.querySelectorAll('.headMask').forEach((el) => { if (hide) el.setAttribute('mask', 'url(#gabeHide)'); else el.removeAttribute('mask'); });
    // Muscles' hat on every pose that doesn't already have one painted in
    document.querySelectorAll('#hot-cat image.cathat').forEach((el) => el.remove());
    const ch = art.catHat;
    if (ch) {
      const NS3 = 'http://www.w3.org/2000/svg';
      const put = (parent, key) => {
        const [x, y, w, r] = CAT_HEAD[key], s = (w * (ch.k || 1.15)) / ch.bw, im = document.createElementNS(NS3, 'image');
        im.setAttribute('class', 'cathat'); im.setAttribute('href', ch.href);
        im.setAttribute('x', -ch.cx); im.setAttribute('y', -ch.cy); im.setAttribute('width', ch.w); im.setAttribute('height', ch.h);
        im.setAttribute('transform', `translate(${x} ${y + w * (ch.drop || 0.12)}) rotate(${r}) scale(${s.toFixed(3)})`);
        // ears and the like go behind her head so they look like they grow out of it
        if (ch.behind) parent.insertBefore(im, parent.firstChild); else parent.appendChild(im);
      };
      put($('#catSleep'), 'sill'); put($('#catAwake'), 'sillAwake');
      ['rug', 'papers', 'keys', 'door'].forEach((k) => put(document.querySelector(`#hot-cat .spot[data-spot="${k}"] .breathe`), k));
    }
    // if Muscles is somewhere that doesn't exist this holiday (or the holiday has a spot for her), move her
    if (typeof placeCat === 'function') { if (!catSpots().includes(catSpot) || (art.catSpot && catSpot !== art.catSpot && Math.random() < .5)) placeCat(pickSpot(null)); }
  }
  /* ---------- The globe opens a map of places Gabriel has been ---------- */
  // To add a place: { name, lat, lon, where?, when?, note? }. Toronto is home.
  const PLACES = [
    { name: 'Toronto', lat: 43.65, lon: -79.38, where: 'Ontario, Canada', note: 'Home. Muscles runs the place.', home: true },
    { name: 'Ottawa', lat: 45.42, lon: -75.7, where: 'Ontario, Canada' },
    { name: 'Montreal', lat: 45.5, lon: -73.57, where: 'Quebec, Canada' },
    { name: 'Calgary', lat: 51.05, lon: -114.07, where: 'Alberta, Canada' },
    { name: 'Banff', lat: 51.18, lon: -115.57, where: 'Alberta, Canada' },
    { name: 'Jasper', lat: 52.88, lon: -118.08, where: 'Alberta, Canada' },
    { name: 'New York City', lat: 40.71, lon: -74.01, where: 'New York, USA' },
    { name: 'Albany', lat: 42.65, lon: -73.76, where: 'New York, USA' },
    { name: 'Omaha', lat: 41.26, lon: -95.94, where: 'Nebraska, USA' },
    { name: 'Lincoln', lat: 40.81, lon: -96.7, where: 'Nebraska, USA' },
    { name: 'Bismarck', lat: 46.81, lon: -100.78, where: 'North Dakota, USA' },
    { name: 'San Francisco', lat: 37.77, lon: -122.42, where: 'California, USA' },
    { name: 'Los Angeles', lat: 34.05, lon: -118.24, where: 'California, USA' },
    { name: 'Las Vegas', lat: 36.17, lon: -115.14, where: 'Nevada, USA' },
    { name: 'Honolulu', lat: 21.31, lon: -157.86, where: 'Oʻahu, Hawaii' },
    { name: 'Maui', lat: 20.8, lon: -156.33, where: 'Hawaii' },
    { name: 'Cancún', lat: 21.16, lon: -86.85, where: 'Mexico' },
    { name: 'Montego Bay', lat: 18.47, lon: -77.92, where: 'Jamaica' },
    { name: 'Bucharest', lat: 44.43, lon: 26.1, where: 'Romania' },
    { name: 'Timișoara', lat: 45.75, lon: 21.23, where: 'Romania' },
    { name: 'Sibiu', lat: 45.79, lon: 24.15, where: 'Romania' },
    { name: 'Catania', lat: 37.5, lon: 15.09, where: 'Sicily, Italy' },
    { name: 'Paris', lat: 48.86, lon: 2.35, where: 'France' },
    { name: 'Lyon', lat: 45.76, lon: 4.84, where: 'France' },
    { name: 'Barcelonnette', lat: 44.39, lon: 6.65, where: 'Alpes, France' },
    { name: 'London', lat: 51.51, lon: -0.13, where: 'England' },
    { name: 'Manchester', lat: 53.48, lon: -2.24, where: 'England' },
    { name: 'Cockermouth', lat: 54.66, lon: -3.36, where: 'Lake District, England' },
    { name: 'Amsterdam', lat: 52.37, lon: 4.9, where: 'Netherlands' },
    { name: 'Copenhagen', lat: 55.68, lon: 12.57, where: 'Denmark' },
    { name: 'Stockholm', lat: 59.33, lon: 18.07, where: 'Sweden' },
    { name: 'Malmö', lat: 55.6, lon: 13.0, where: 'Sweden' },
    { name: 'Lisbon', lat: 38.72, lon: -9.14, where: 'Portugal' },
    { name: 'Faro', lat: 37.02, lon: -7.93, where: 'Algarve, Portugal' },
    { name: 'Seville', lat: 37.39, lon: -5.98, where: 'Spain' },
    { name: 'Granada', lat: 37.18, lon: -3.6, where: 'Spain' },
    { name: 'Málaga', lat: 36.72, lon: -4.42, where: 'Spain' },
    { name: 'Marbella', lat: 36.51, lon: -4.88, where: 'Spain' },
    { name: 'Istanbul', lat: 41.01, lon: 28.98, where: 'Türkiye' },
    { name: 'Cappadocia', lat: 38.64, lon: 34.83, where: 'Türkiye' },
    { name: 'Antalya', lat: 36.9, lon: 30.71, where: 'Türkiye' },
    { name: 'Dubai', lat: 25.2, lon: 55.27, where: 'UAE' },
    { name: 'Dhaka', lat: 23.81, lon: 90.41, where: 'Bangladesh' },
    { name: 'Bangkok', lat: 13.76, lon: 100.5, where: 'Thailand' },
    { name: 'Phuket', lat: 7.88, lon: 98.39, where: 'Thailand' },
    { name: 'Singapore', lat: 1.35, lon: 103.82, where: 'Singapore' },
  ];
  const TILT = 18;                                     // look down a little, like a desk globe
  let lon0 = -60, vel = 0, target = null, mapReady = false, globeRAF = 0, lastT = 0, idleAt = 0, dragging = null, openPin = null;
  let tex = null, geo = null, img = null;
  const gCanvas = $('#globe'), gctx = gCanvas.getContext('2d');
  async function buildTexture() {
    const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const t = c.getContext('2d');
    t.fillStyle = '#2f6fa0'; t.fillRect(0, 0, W, H);                                   // sea
    t.strokeStyle = 'rgba(255,255,255,.18)'; t.lineWidth = 1.2;                         // graticule
    for (let la = -60; la <= 60; la += 30) { t.beginPath(); t.moveTo(0, (90 - la) / 180 * H); t.lineTo(W, (90 - la) / 180 * H); t.stroke(); }
    for (let lo = -180; lo < 180; lo += 30) { t.beginPath(); t.moveTo((lo + 180) / 360 * W, 0); t.lineTo((lo + 180) / 360 * W, H); t.stroke(); }
    try {
      const r = await fetch('room/world-land.svgpath'); const land = new Path2D(await r.text());
      t.fillStyle = '#e4cf93'; t.fill(land); t.strokeStyle = '#3a2416'; t.lineWidth = 1.6; t.lineJoin = 'round'; t.stroke(land);
    } catch (e) { /* the sea and pins still work */ }
    tex = t.getImageData(0, 0, W, H); tex.W = W; tex.H = H;
  }
  function buildGeometry() {
    // everything about each pixel except the spin, computed once: texture row, longitude offset, light
    const N = gCanvas.width, R = N / 2 - 1, L = window.RoomLogic; geo = new Array(N * N); img = gctx.createImageData(N, N);
    const lx = -0.45, ly = 0.55, lz = 0.7, ln = Math.hypot(lx, ly, lz);
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      const x = (px + 0.5 - N / 2) / R, y = -(py + 0.5 - N / 2) / R, q = L.globeLatLon(x, y, TILT);
      if (!q) { geo[py * N + px] = null; continue; }
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const lit = Math.max(0, (x * lx + y * ly + z * lz) / ln), rim = Math.pow(z, 0.35);
      geo[py * N + px] = { v: Math.min(tex.H - 1, Math.floor((90 - q.lat) / 180 * tex.H)), dlon: q.dlon, shade: (0.4 + 0.7 * lit) * rim, spec: Math.pow(lit, 30) * 45 };
    }
  }
  function drawGlobe() {
    if (!tex) return;
    if (!geo) buildGeometry();
    const N = gCanvas.width, d = img.data, T = tex.data, TW = tex.W;
    for (let i = 0; i < N * N; i++) {
      const g = geo[i], o = i * 4;
      if (!g) { d[o + 3] = 0; continue; }
      let lon = g.dlon + lon0; lon = ((lon + 180) % 360 + 360) % 360;
      const u = Math.min(TW - 1, Math.floor(lon / 360 * TW)), s = (g.v * TW + u) * 4;
      d[o] = Math.min(255, T[s] * g.shade + g.spec); d[o + 1] = Math.min(255, T[s + 1] * g.shade + g.spec); d[o + 2] = Math.min(255, T[s + 2] * g.shade + g.spec); d[o + 3] = 255;
    }
    gctx.putImageData(img, 0, 0);
    placePins();
  }
  function placePins() {
    const L = window.RoomLogic;
    document.querySelectorAll('.gpin').forEach((b) => {
      const pl = PLACES[b.dataset.i], q = L.globePoint(pl.lat, pl.lon, lon0, TILT);
      b.style.left = (50 + q.x * 49) + '%'; b.style.top = (50 - q.y * 49) + '%';
      const vis = q.z > 0.08; b.style.opacity = vis ? Math.min(1, (q.z - 0.08) * 6) : 0; b.tabIndex = vis ? 0 : -1; b.style.pointerEvents = vis ? 'auto' : 'none';
      if (openPin === pl && !vis) $('#pinCard').hidden = true;
      if (openPin === pl && vis) positionCard(b);
    });
  }
  function positionCard(b) {
    const card = $('#pinCard'); card.style.left = b.style.left; card.style.top = b.style.top;
  }
  function showPlace(i) {
    const pl = PLACES[i], b = document.querySelector(`.gpin[data-i="${i}"]`); openPin = pl;
    $('#pinName').textContent = pl.name; $('#pinWhen').textContent = [pl.where, pl.when].filter(Boolean).join(' \u00b7 '); $('#pinNote').textContent = pl.note || '';
    $('#pinCard').hidden = false; positionCard(b);
    document.querySelectorAll('#placeChips button').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.i === String(i))));
  }
  function goTo(i) { target = window.RoomLogic.spinTarget(lon0, PLACES[i].lon); vel = 0; idleAt = performance.now() + 8000; kick(); setTimeout(() => showPlace(i), 450); }
  function step(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now; let speed = 0;
    if (target !== null) {                              // ease towards a place
      const d = target - lon0; speed = d * 4; lon0 += d * Math.min(1, dt * 4);
      if (Math.abs(d) < 0.05) { lon0 = target; target = null; speed = 0; }
    } else if (!dragging) {
      if (Math.abs(vel) > 0.5) { lon0 += vel * dt; vel *= Math.pow(0.12, dt); speed = vel; }   // coasting after a spin
      else if (now > idleAt) { lon0 += 6 * dt; vel = 0; }                                   // a slow idle turn
      else vel = 0;
    } else speed = dragging.v;
    window.RoomSound && window.RoomSound.setGlobeSpin(speed);
    drawGlobe();
    if (!$('#mapOv').hidden) globeRAF = requestAnimationFrame(step);
  }
  function kick() { cancelAnimationFrame(globeRAF); lastT = performance.now(); globeRAF = requestAnimationFrame(step); }
  const spinBy = (dir) => { target = null; vel += dir * 220; idleAt = performance.now() + 6000; $('#pinCard').hidden = true; openPin = null; kick(); };
  $('#spinLeft').addEventListener('click', () => spinBy(-1));
  $('#spinRight').addEventListener('click', () => spinBy(1));
  const gw = $('#globeWrap');
  gw.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.gpin, .pincard')) return;
    gw.setPointerCapture(e.pointerId); target = null; dragging = { x: e.clientX, t: performance.now(), v: 0 }; $('#pinCard').hidden = true; openPin = null;
  });
  gw.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - dragging.x, deg = -dx / gw.clientWidth * 180;
    lon0 += deg; dragging.v = deg / Math.max(0.008, (now - dragging.t) / 1000); dragging.x = e.clientX; dragging.t = now;
  });
  const endDrag = () => { if (!dragging) return; vel = Math.max(-500, Math.min(500, dragging.v)); dragging = null; idleAt = performance.now() + 6000; };
  gw.addEventListener('pointerup', endDrag); gw.addEventListener('pointercancel', endDrag);
  $('#mapOv').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); spinBy(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); spinBy(1); }
  });
  function buildPins() {
    const pins = $('#globePins'), chips = $('#placeChips'); pins.textContent = ''; chips.textContent = '';
    PLACES.forEach((pl, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gpin'; b.dataset.i = i; b.setAttribute('aria-label', [pl.name, pl.where, pl.when].filter(Boolean).join(', '));
      b.innerHTML = pl.home
        ? '<svg viewBox="-12 -30 24 32"><path d="M0 0 L-1.5 -10 L1.5 -10 Z" fill="#8a8a8a" stroke="#3a2416" stroke-width=".8"/><path class="head" d="M0 -28 L3 -20 L11 -19.5 L5 -14.5 L6.5 -6.5 L0 -11 L-6.5 -6.5 L-5 -14.5 L-11 -19.5 L-3 -20 Z" fill="#ffc24d" stroke="#3a2416" stroke-width="1.4" stroke-linejoin="round"/></svg>'
        : '<svg viewBox="-12 -30 24 32"><path d="M0 0 L-1.5 -12 L1.5 -12 Z" fill="#8a8a8a" stroke="#3a2416" stroke-width=".8"/><circle class="head" cx="0" cy="-17" r="7" fill="#d0342c" stroke="#3a2416" stroke-width="1.4"/><circle cx="-2.4" cy="-19.4" r="2" fill="#ff9b93"/></svg>';
      b.addEventListener('click', (e) => { e.stopPropagation(); showPlace(i); window.RoomSound && window.RoomSound.play('click'); });
      pins.appendChild(b);
      const c = document.createElement('button'); c.type = 'button'; c.dataset.i = i; c.textContent = (pl.home ? '\u2605 ' : '') + pl.name; c.setAttribute('aria-pressed', 'false');
      c.addEventListener('click', () => goTo(i)); chips.appendChild(c);
    });
  }
  async function openMap() {
    hideTip(); lastFocus = document.activeElement; $('#mapOv').hidden = false; $('#pinCard').hidden = true; openPin = null;
    if (!mapReady) { buildPins(); await buildTexture(); mapReady = true; }
    const n = PLACES.filter((p) => !p.home).length;
    $('#mapFoot').textContent = (n ? `${n} place${n === 1 ? '' : 's'} so far, plus home.` : 'Just home so far. More pins coming soon.') + ' Drag the globe or use the arrows.';
    lon0 = PLACES[0].lon + 20; idleAt = performance.now() + 1500; kick(); $('#spinRight').focus();
  }
  const closeMap = () => { $('#mapOv').hidden = true; cancelAnimationFrame(globeRAF); window.RoomSound && window.RoomSound.setGlobeSpin(0); lastFocus && lastFocus.focus && lastFocus.focus(); };
  $('#mapClose').addEventListener('click', closeMap);
  $('#mapOv').addEventListener('click', (e) => { if (e.target.id === 'mapOv') closeMap(); else if (!e.target.closest('.gpin, .place-chips, .pincard')) { $('#pinCard').hidden = true; openPin = null; } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#mapOv').hidden) closeMap(); });

  /* ---------- The guestbook: draw your mark; Gabe approves before it shows ---------- */
  const GB_API = 'api/collections/guestbook/records', GB_PER = 4;
  const gbC = $('#gbCanvas'), gbX = gbC.getContext('2d');
  const GB_COLORS = ['#1b0f24', '#6b2a1f', '#d0342c', '#ff7a1a', '#ffc24d', '#3aa655', '#2f6fa0', '#7a4c9a', '#e0548a', '#ffffff'];
  const STAMPS = {
    paw: 'M0 6 C-7 6 -9 0 -5 -3 C-2 -5 2 -5 5 -3 C9 0 7 6 0 6 Z M-9 -6 a3 3.5 0 1 0 .1 0 Z M-4 -11 a3 3.5 0 1 0 .1 0 Z M4 -11 a3 3.5 0 1 0 .1 0 Z M9 -6 a3 3.5 0 1 0 .1 0 Z',
    heart: 'M0 9 C-12 0 -11 -9 -5 -9 C-2 -9 0 -6 0 -4 C0 -6 2 -9 5 -9 C11 -9 12 0 0 9 Z',
    star: 'M0 -11 L3 -3.5 L11 -3.4 L4.8 1.6 L7 9.5 L0 4.8 L-7 9.5 L-4.8 1.6 L-11 -3.4 L-3 -3.5 Z',
    maple: 'M0 -12 L2 -6 L6 -8 L5 -3 L11 -4 L8 0 L10 2 L4 3 L5 6 L1 4 L1 11 L-1 11 L-1 4 L-5 6 L-4 3 L-10 2 L-8 0 L-11 -4 L-5 -3 L-6 -8 L-2 -6 Z',
    snow: 'M0 -11 V11 M-9.5 -5.5 L9.5 5.5 M-9.5 5.5 L9.5 -5.5 M-3 -9 L0 -6 L3 -9 M-3 9 L0 6 L3 9',
    smile: 'M0 -10 a10 10 0 1 0 .1 0 Z M-4 -3 a1.6 1.6 0 1 0 .1 0 Z M4 -3 a1.6 1.6 0 1 0 .1 0 Z M-5 3 Q0 8 5 3',
  };
  let gbTool = 'pencil', gbColor = GB_COLORS[0], gbSize = 2, gbStamp = 'paw', gbHistory = [], gbInk = 0, gbStroke = null, gbPage = 1, gbTotal = 0;
  // tool + colour + size + stamp pickers
  GB_COLORS.forEach((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'gb-swatch'; b.style.background = c; b.setAttribute('aria-label', 'Colour ' + (i + 1));
    b.setAttribute('aria-pressed', String(i === 0)); b.addEventListener('click', () => { gbColor = c; pressOnly('#gbColors', b); if (gbTool === 'eraser') setTool('pencil'); });
    $('#gbColors').appendChild(b);
  });
  Object.keys(STAMPS).forEach((k, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.stamp = k; b.setAttribute('aria-label', k + ' stamp'); b.setAttribute('aria-pressed', String(i === 0));
    b.innerHTML = `<svg viewBox="-12 -12 24 24" width="18" height="18"><path d="${STAMPS[k]}" fill="${k === 'snow' ? 'none' : '#3a2416'}" stroke="#3a2416" stroke-width="${k === 'snow' || k === 'smile' ? 1.8 : 0}"/></svg>`;
    b.addEventListener('click', () => { gbStamp = k; pressOnly('#gbStamps', b); }); $('#gbStamps').appendChild(b);
  });
  function pressOnly(sel, btn) { document.querySelectorAll(sel + ' button').forEach((x) => x.setAttribute('aria-pressed', String(x === btn))); }
  function setTool(t) { gbTool = t; pressOnly('#gbToolBtns', document.querySelector(`#gbToolBtns [data-tool="${t}"]`)); $('#gbStamps').hidden = t !== 'stamp'; }
  document.querySelectorAll('#gbToolBtns [data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));
  document.querySelectorAll('#gbSizes [data-size]').forEach((b) => b.addEventListener('click', () => { gbSize = +b.dataset.size; pressOnly('#gbSizes', b); }));
  // drawing
  const snap = () => { gbHistory.push(gbX.getImageData(0, 0, gbC.width, gbC.height)); if (gbHistory.length > 30) gbHistory.shift(); };
  const pt = (e) => { const r = gbC.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * gbC.width, y: (e.clientY - r.top) / r.height * gbC.height }; };
  function dab(a, b) {
    const w = [3, 7, 14][gbSize - 1]; gbX.globalCompositeOperation = gbTool === 'eraser' ? 'destination-out' : 'source-over';
    gbX.strokeStyle = gbX.fillStyle = gbColor; gbX.lineCap = gbX.lineJoin = 'round';
    if (gbTool === 'pencil' || gbTool === 'marker' || gbTool === 'eraser') {
      gbX.globalAlpha = gbTool === 'marker' ? 0.85 : 1; gbX.lineWidth = gbTool === 'pencil' ? Math.max(2, w * 0.45) : gbTool === 'eraser' ? w * 2.2 : w * 1.6;
      gbX.beginPath(); gbX.moveTo(a.x, a.y); gbX.lineTo(b.x, b.y); gbX.stroke();
    } else if (gbTool === 'crayon') {                   // waxy: lots of small offset dots along the stroke
      gbX.globalAlpha = 0.55; const n = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y) / 1.5);
      for (let i = 0; i < n; i++) { const t = i / n; for (let k = 0; k < w; k++) gbX.fillRect(a.x + (b.x - a.x) * t + (Math.random() - .5) * w * 1.4, a.y + (b.y - a.y) * t + (Math.random() - .5) * w * 1.4, 1.6, 1.6); }
    } else if (gbTool === 'spray') {
      gbX.globalAlpha = 0.9; const r = w * 2.6;
      for (let k = 0; k < w * 6; k++) { const ang = Math.random() * 6.283, d = Math.random() * r; gbX.fillRect(b.x + Math.cos(ang) * d, b.y + Math.sin(ang) * d, 1.4, 1.4); }
    }
    gbX.globalAlpha = 1; gbX.globalCompositeOperation = 'source-over';
    if (gbTool !== 'eraser') gbInk += 1;
  }
  function stampAt(p) {
    const s = [1.4, 2.2, 3.4][gbSize - 1]; gbX.save(); gbX.translate(p.x, p.y); gbX.rotate((Math.random() - .5) * .5); gbX.scale(s, s);
    const path = new Path2D(STAMPS[gbStamp]); gbX.fillStyle = gbX.strokeStyle = gbColor;
    if (gbStamp === 'snow' || gbStamp === 'smile') { gbX.lineWidth = 1.8; gbX.lineCap = 'round'; gbX.stroke(path); } else gbX.fill(path);
    gbX.restore(); gbInk += 5; window.RoomSound && window.RoomSound.play('stamp');
  }
  gbC.addEventListener('pointerdown', (e) => {
    e.preventDefault(); gbC.setPointerCapture(e.pointerId); snap(); const p = pt(e);
    if (gbTool === 'stamp') { stampAt(p); return; }
    gbStroke = p; dab(p, p);
  });
  gbC.addEventListener('pointermove', (e) => { if (!gbStroke) return; const p = pt(e); dab(gbStroke, p); gbStroke = p; if (Math.random() < 0.08) window.RoomSound && window.RoomSound.play('scribble'); });
  const endStroke = () => { gbStroke = null; };
  gbC.addEventListener('pointerup', endStroke); gbC.addEventListener('pointercancel', endStroke);
  $('#gbUndo').addEventListener('click', () => { const s = gbHistory.pop(); if (s) gbX.putImageData(s, 0, 0); });
  $('#gbClear').addEventListener('click', () => { snap(); gbX.clearRect(0, 0, gbC.width, gbC.height); gbInk = 0; });
  // reading approved signatures (and your own pending one, kept in your browser)
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mine = () => { try { return JSON.parse(localStorage.getItem('gabe-guestbook-mine')); } catch (e) { return null; } };
  async function loadSignatures(page) {
    const list = $('#gbList'); list.textContent = 'Turning pages…';
    let data = null;
    try { const r = await fetch(`${GB_API}?sort=-created&perPage=${GB_PER}&page=${page}&fields=id,name,message,drawing,created`); if (r.ok) data = await r.json(); } catch (e) { /* offline */ }
    list.textContent = '';
    const m = mine();
    if (page === 1 && m && !(data && data.items.some((x) => x.id === m.id))) {
      list.insertAdjacentHTML('beforeend', `<div class="gb-entry mine"><img src="${m.img}" alt="Your drawing"><b>${esc(m.name)}</b><em> waiting for Gabe</em>${m.message ? `<p>${esc(m.message)}</p>` : ''}</div>`);
    }
    if (!data) { list.insertAdjacentHTML('beforeend', '<div class="gb-empty">The book is stuck shut. Try again in a bit.</div>'); $('#gbPageNo').textContent = ''; return; }
    gbPage = data.page; gbTotal = data.totalPages;
    if (!data.items.length && !(page === 1 && m)) list.insertAdjacentHTML('beforeend', '<div class="gb-empty">No signatures yet. Be the first to sign!</div>');
    data.items.forEach((x) => {
      const d = new Date(x.created.replace(' ', 'T')), when = isNaN(d) ? '' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
      list.insertAdjacentHTML('beforeend', `<div class="gb-entry"><img src="api/files/guestbook/${esc(x.id)}/${esc(x.drawing)}" alt="Drawing by ${esc(x.name)}" loading="lazy"><b>${esc(x.name)}</b><time>${esc(when)}</time>${x.message ? `<p>${esc(x.message)}</p>` : ''}</div>`);
    });
    $('#gbPageNo').textContent = gbTotal > 1 ? `${gbPage} / ${gbTotal}` : '';
    $('#gbPrev').disabled = gbPage <= 1; $('#gbNext').disabled = gbPage >= gbTotal;
  }
  $('#gbPrev').addEventListener('click', () => { window.RoomSound && window.RoomSound.play('page'); loadSignatures(gbPage - 1); });
  $('#gbNext').addEventListener('click', () => { window.RoomSound && window.RoomSound.play('page'); loadSignatures(gbPage + 1); });
  // signing
  $('#gbForm').addEventListener('submit', async (e) => {
    e.preventDefault(); const st = $('#gbStatus'), name = $('#gbName').value.trim(), message = $('#gbMsg').value.trim();
    if (!name) { st.textContent = 'Sign your name, please.'; $('#gbName').focus(); return; }
    if (gbInk < 3) { st.textContent = 'Make your mark first. Draw something!'; return; }
    if ($('#gbWebsite').value) { st.textContent = 'Thanks!'; return; }          // a bot filled the hidden field
    $('#gbSend').disabled = true; st.textContent = 'Blotting the ink…';
    const blob = await new Promise((res) => gbC.toBlob(res, 'image/png'));
    const fd = new FormData(); fd.append('name', name); if (message) fd.append('message', message); fd.append('drawing', blob, 'drawing.png');
    let r = null; try { r = await fetch(GB_API, { method: 'POST', body: fd }); } catch (err) { /* offline */ }
    $('#gbSend').disabled = false;
    if (r && r.ok) {
      const rec = await r.json(); const thumb = document.createElement('canvas'); thumb.width = 360; thumb.height = 220; thumb.getContext('2d').drawImage(gbC, 0, 0, 360, 220);
      try { localStorage.setItem('gabe-guestbook-mine', JSON.stringify({ id: rec.id, name, message, img: thumb.toDataURL('image/png') })); } catch (err) { /* fine */ }
      st.textContent = 'Thanks! Gabe glues new pages in once he’s had a look.';
      gbX.clearRect(0, 0, gbC.width, gbC.height); gbInk = 0; gbHistory = []; $('#gbMsg').value = '';
      window.RoomSound && window.RoomSound.play('page'); loadSignatures(1);
    } else if (r && r.status === 429) st.textContent = 'Whoa, that’s a lot of signing. Try again in a few minutes.';
    else st.textContent = 'The pen ran dry. Try again in a bit.';
  });
  function openGuestbook() {
    hideTip(); lastFocus = document.activeElement; $('#gbOv').hidden = false; $('#gbStatus').textContent = '';
    window.RoomSound && window.RoomSound.play('page'); loadSignatures(1); $('#gbName').focus({ preventScroll: true });
  }
  const closeGuestbook = () => { $('#gbOv').hidden = true; lastFocus && lastFocus.focus && lastFocus.focus(); };
  $('#gbClose').addEventListener('click', closeGuestbook);
  $('#gbOv').addEventListener('click', (e) => { if (e.target.id === 'gbOv') closeGuestbook(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#gbOv').hidden) closeGuestbook(); });

  /* ---------- Thinking Outside My Room: Gabriel's blog, written in PocketBase, printed as a broadsheet ---------- */
  const POSTS = 'api/collections/posts/records';
  let issues = null;
  const safeSlug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80);
  const longDate = (d) => { const x = new Date(String(d).replace(' ', 'T')); return isNaN(x) ? '' : x.toLocaleDateString('en-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); };
  // posts are written by Gabriel, but keep only plain article markup anyway
  function cleanHTML(html) {
    const ok = new Set(['P', 'BR', 'H2', 'H3', 'H4', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'A', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'CODE', 'PRE', 'IMG', 'FIGURE', 'FIGCAPTION', 'HR']);
    const doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html'), root = doc.body.firstChild;
    (function walk(n) {
      [...n.children].forEach((c) => {
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|NOSCRIPT|TEMPLATE|SVG|MATH|FORM|INPUT|BUTTON|TEXTAREA|SELECT)$/.test(c.tagName)) { c.remove(); return walk(n); }
        if (!ok.has(c.tagName)) { c.replaceWith(...c.childNodes); return walk(n); }
        [...c.attributes].forEach((a) => {
          const keep = (c.tagName === 'A' && a.name === 'href') || (c.tagName === 'IMG' && (a.name === 'src' || a.name === 'alt'));
          if (!keep || /^\s*javascript:/i.test(a.value)) c.removeAttribute(a.name);
        });
        if (c.tagName === 'A') { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
        walk(c);
      });
    })(root);
    // the editor leaves empty paragraphs (<p>&nbsp;</p>) and stray line breaks behind: drop them
    root.querySelectorAll('p, h2, h3, h4, li').forEach((el) => { if (!el.querySelector('img') && !el.textContent.replace(/\u00a0/g, ' ').trim()) el.remove(); });
    root.querySelectorAll('br').forEach((br) => { const nx = br.nextSibling; if (!br.previousSibling || !nx || (nx.nodeName === 'BR') || (nx.nodeType === 3 && !nx.textContent.trim() && !nx.nextSibling)) br.remove(); });
    return root.innerHTML;
  }
  async function loadIssues() {
    if (issues) return issues;
    try { const r = await fetch(`${POSTS}?sort=-published_at&perPage=60&fields=id,title,slug,published_at`); if (r.ok) issues = (await r.json()).items; } catch (e) { /* offline */ }
    return issues || [];
  }
  async function showIssue(slug) {
    const story = $('#story'), list = await loadIssues();
    if (!list.length) {
      story.innerHTML = '<p class="printing">The first issue is still at the printer.<br>Subscribe with RSS and it’ll land on your doorstep.</p>';
      $('#paperIssue').textContent = 'No. 0'; $('#paperDate').textContent = longDate(new Date().toISOString()); $('#backIssues').textContent = ''; return;
    }
    const i = Math.max(0, list.findIndex((x) => x.slug === slug)), meta = list[i];
    story.innerHTML = '<p class="printing">Hot off the press…</p>';
    let post = null;
    try { const r = await fetch(`${POSTS}?perPage=1&filter=${encodeURIComponent(`slug="${safeSlug(meta.slug)}"`)}&fields=id,title,slug,body,cover,published_at`); if (r.ok) post = (await r.json()).items[0]; } catch (e) { /* offline */ }
    if (!post) { story.innerHTML = '<p class="printing">The presses jammed. Try again in a bit.</p>'; return; }
    $('#paperIssue').textContent = 'No. ' + (list.length - i); $('#paperDate').textContent = longDate(post.published_at);
    const cover = post.cover ? `<figure><img src="api/files/posts/${encodeURIComponent(post.id)}/${encodeURIComponent(post.cover)}?thumb=800x0" alt=""></figure>` : '';
    const h = document.createElement('h3'); h.textContent = post.title;
    story.innerHTML = ''; story.append(h);
    story.insertAdjacentHTML('beforeend', `<div class="byline">By Gabriel Ciolac · ${longDate(post.published_at)}</div>${cover}<div class="cols">${cleanHTML(post.body)}</div>`);
    $('#backIssues').innerHTML = '';
    list.forEach((x, k) => {
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
      b.textContent = x.title; b.setAttribute('aria-current', String(k === i));
      const sm = document.createElement('small'); sm.textContent = 'No. ' + (list.length - k) + ' · ' + longDate(x.published_at); b.append(sm);
      b.addEventListener('click', () => { window.RoomSound && window.RoomSound.play('page'); showIssue(x.slug); $('#paper').scrollTop = 0; });
      li.append(b); $('#backIssues').append(li);
    });
    history.replaceState(null, '', '#paper/' + post.slug);
  }
  function openCourier(slug) {
    hideTip(); lastFocus = document.activeElement; $('#courierOv').hidden = false;
    window.RoomSound && window.RoomSound.play('page'); showIssue(slug); $('#courierClose').focus({ preventScroll: true });
  }
  function closeCourier() {
    $('#courierOv').hidden = true; if (/^#(paper|courier)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    lastFocus && lastFocus.focus && lastFocus.focus();
  }
  $('#courierClose').addEventListener('click', closeCourier);
  $('#courierOv').addEventListener('click', (e) => { if (e.target.id === 'courierOv') closeCourier(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#courierOv').hidden) closeCourier(); });
  // links like gabrielciolac.com/#paper/some-post open that issue (#courier/ from before the rename still works)
  const paperHash = () => /^#(paper|courier)(\/|$)/.test(location.hash);
  if (paperHash()) setTimeout(() => openCourier(safeSlug(location.hash.split('/')[1])), 400);
  window.addEventListener('hashchange', () => { if (paperHash() && $('#courierOv').hidden) openCourier(safeSlug(location.hash.split('/')[1])); });

  /* ---------- The photo book: a painted album that opens, prints with notes on the back ---------- */
  const PHOTOS = 'api/collections/photos/records', ALBUM = window.RoomAlbum;
  // the page rectangles, measured from the painted spread (percent of book-open.webp)
  const ALBUM_PAGES = {
    l: { left: 13.67, top: 15.14, width: 34.18, height: 65.92 },
    r: { left: 54.69, top: 15.14, width: 33.85, height: 65.92 },
  };
  const albumPageEls = { l: $('#bookPageL'), r: $('#bookPageR') };
  for (const k of ['l', 'r']) {
    Object.assign(albumPageEls[k].style, {
      left: ALBUM_PAGES[k].left + '%', top: ALBUM_PAGES[k].top + '%',
      width: ALBUM_PAGES[k].width + '%', height: ALBUM_PAGES[k].height + '%',
    });
  }
  let albumItems = null, albumError = false, albumLoading = null;
  let albumPage = 0, albumOpened = false, albumFlipping = false, albumFlipTimer = null, albumOpenTimer = null;
  const albumPreloaded = new Set();
  function preloadImage(src) {
    if (!src || albumPreloaded.has(src)) return;
    albumPreloaded.add(src);
    const img = new Image(); img.decoding = 'async'; img.src = src;
  }
  function preloadPhoto(rec) { preloadImage(ALBUM.photoUrl(rec)); }
  function preloadAlbumAssets() {
    preloadImage('room/book-open.webp');
    preloadImage('room/book-cover.webp');
    preloadImage('room/book-page-l.webp');
    preloadImage('room/book-page-r.webp');
  }

  async function loadPhotos() {
    if (albumItems) return albumItems;
    if (!albumLoading) albumLoading = (async () => {
      try {
        const r = await fetch(`${PHOTOS}?perPage=200&fields=id,title,note,place,taken_at,order,created,image`);
        if (!r.ok) throw new Error('photos ' + r.status);
        albumItems = ALBUM.sortPhotos(((await r.json()).items) || []);
        albumError = false;
      } catch (e) {
        albumError = true;   // leave albumItems empty so the next visit tries again
      } finally { albumLoading = null; }
      return albumItems || [];
    })();
    return albumLoading;
  }

  function printNode(rec, index, side) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'print ' + (side === 'l' ? 'rot-l' : 'rot-r');
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', `${ALBUM.altText(rec, index)}. Flip over to read the back.`);
    const inner = document.createElement('span'); inner.className = 'print-inner';
    const front = document.createElement('span'); front.className = 'print-face';
    const src = ALBUM.photoUrl(rec);
    if (src) {
      const img = document.createElement('img');
      img.src = src; img.alt = ALBUM.altText(rec, index); img.decoding = 'async';
      front.append(img);
    }
    const back = document.createElement('span'); back.className = 'print-back';
    const title = String(rec.title || '').trim();
    if (title) { const t = document.createElement('span'); t.className = 'print-title'; t.textContent = title; back.append(t); }
    const noteText = ALBUM.noteText(rec);
    const note = document.createElement('span'); note.className = 'print-note'; note.textContent = noteText; note.title = noteText;
    const meta = document.createElement('span'); meta.className = 'print-meta'; meta.textContent = ALBUM.backMeta(rec);
    const hint = document.createElement('span'); hint.className = 'print-flip'; hint.textContent = 'flip back';
    back.append(note, meta, hint);
    inner.append(front, back); b.append(inner);
    b.addEventListener('click', () => {
      const on = b.classList.toggle('flipped');
      b.setAttribute('aria-pressed', String(on));
      window.RoomSound && window.RoomSound.play('page');
    });
    return b;
  }

  /* A print for the turning sheet: flat, so it lies on the page instead of
     carrying its own 3D perspective into the turn. */
  function flatPrintNode(rec, index, side) {
    const b = document.createElement('span');
    b.className = 'print flat rot-' + side;
    b.setAttribute('aria-hidden', 'true');
    const face = document.createElement('span'); face.className = 'print-face';
    const src = ALBUM.photoUrl(rec);
    if (src) {
      const img = document.createElement('img');
      img.src = src; img.alt = ALBUM.altText(rec, index); img.decoding = 'async';
      face.append(img);
    }
    b.append(face);
    return b;
  }

  function renderAlbum() {
    const n = albumItems ? albumItems.length : 0;
    albumPageEls.l.textContent = ''; albumPageEls.r.textContent = '';
    $('#bookFlip').hidden = true; $('#bookFlip').textContent = '';
    albumPage = ALBUM.clampPage(albumPage, n);
    if (n) {
      const items = ALBUM.spreadAt(albumItems, albumPage);
      if (items[0]) albumPageEls.l.append(printNode(items[0], albumPage * 2, 'l'));
      if (items[1]) albumPageEls.r.append(printNode(items[1], albumPage * 2 + 1, 'r'));
    }
    $('#albumNav').hidden = !(albumOpened && n > 0);
    $('#albumPrev').disabled = albumPage <= 0 || albumFlipping;
    $('#albumNext').disabled = albumFlipping || albumPage >= ALBUM.spreadCount(n) - 1;
    const from = albumPage * 2 + 1, to = Math.min(n, (albumPage + 1) * 2);
    $('#albumPageNo').textContent = n ? (from === to ? `${from} of ${n}` : `${from}–${to} of ${n}`) : '';
    $('#albumStatus').textContent = n ? ''
      : albumError ? 'The book wouldn’t open. Try again in a little while.'
      : albumItems ? 'No prints in the book yet — the darkroom is still warming up.'
      : 'Opening the book…';
    $('#albumStatus').classList.toggle('empty', !n && !albumError && !!albumItems);
    // have the next spread decoded before anyone can turn to it
    if (n) {
      const ahead = albumPage + 1;
      if (ahead < ALBUM.spreadCount(n)) ALBUM.spreadAt(albumItems, ahead).forEach(preloadPhoto);
    }
  }

  function flipTo(delta) {
    if (!albumOpened || albumFlipping) return;
    const n = albumItems ? albumItems.length : 0;
    const next = ALBUM.clampPage(albumPage + delta, n);
    if (!n || next === albumPage) return;
    if (window.matchMedia && matchMedia('(max-width: 760px)').matches) {
      albumPage = next; renderAlbum();
      window.RoomSound && window.RoomSound.play('page');
      return;
    }
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { albumPage = next; renderAlbum(); return; }
    albumFlipping = true;
    $('#albumPrev').disabled = true; $('#albumNext').disabled = true;
    const forward = delta > 0;
    const srcSide = forward ? 'r' : 'l', backSide = forward ? 'l' : 'r';
    const src = ALBUM_PAGES[srcSide];
    const frontRec = albumItems[albumPage * 2 + (forward ? 1 : 0)];
    const backRec = albumItems[next * 2 + (forward ? 0 : 1)];
    // the destination page is already underneath, so it is revealed as the sheet lifts
    const revealedRec = albumItems[next * 2 + (forward ? 1 : 0)];
    albumPageEls[srcSide].textContent = '';
    if (revealedRec) albumPageEls[srcSide].append(printNode(revealedRec, next * 2 + (forward ? 1 : 0), srcSide));
    const flip = $('#bookFlip');
    flip.hidden = false; flip.textContent = ''; flip.setAttribute('aria-hidden', 'true');
    Object.assign(flip.style, {
      left: src.left + '%', top: src.top + '%', width: src.width + '%', height: src.height + '%',
      transformOrigin: forward ? 'left center' : 'right center',
      transition: 'none', transform: 'rotateY(0deg)',
    });
    const front = document.createElement('div'); front.className = 'flip-face flip-front';
    front.style.backgroundImage = `url(room/book-page-${srcSide}.webp)`;
    const back = document.createElement('div'); back.className = 'flip-face flip-back';
    back.style.backgroundImage = `url(room/book-page-${backSide}.webp)`;
    if (frontRec) front.append(flatPrintNode(frontRec, albumPage * 2 + (forward ? 1 : 0), srcSide));
    if (backRec) back.append(flatPrintNode(backRec, next * 2 + (forward ? 0 : 1), backSide));
    flip.append(front, back);
    void flip.offsetWidth;
    flip.style.transition = 'transform .68s cubic-bezier(.3,.7,.25,1)';
    flip.style.transform = `rotateY(${forward ? -180 : 180}deg)`;
    window.RoomSound && window.RoomSound.play('page');
    albumFlipTimer = setTimeout(() => {
      albumPage = next; albumFlipping = false; albumFlipTimer = null;
      flip.hidden = true; flip.textContent = '';
      flip.style.transition = 'none'; flip.style.transform = '';
      renderAlbum();
    }, 700);
  }

  function resetAlbumView() {
    clearTimeout(albumFlipTimer); albumFlipTimer = null;
    clearTimeout(albumOpenTimer); albumOpenTimer = null;
    albumOpened = false; albumPage = 0; albumFlipping = false;
    $('#albumBook').classList.remove('opened');
    $('#bookCover').hidden = false; $('#bookCover').classList.remove('opening');
    $('#albumNav').hidden = true; $('#albumStatus').textContent = '';
    albumPageEls.l.textContent = ''; albumPageEls.r.textContent = '';
    const flip = $('#bookFlip'); flip.hidden = true; flip.textContent = '';
    flip.style.transform = ''; flip.style.transition = 'none';
  }

  async function openAlbum() {
    hideTip(); lastFocus = document.activeElement;
    $('#albumOv').hidden = false; resetAlbumView();
    preloadAlbumAssets();
    $('#albumClose').focus({ preventScroll: true });
    await loadPhotos();
    if ($('#albumOv').hidden) return;    // closed again before the prints arrived
    renderAlbum();
    history.replaceState(null, '', '#album');
  }

  function openBook() {
    if (albumOpened) return;
    albumOpened = true;
    if (window.matchMedia && matchMedia('(max-width: 760px)').matches) {
      $('#albumBook').classList.add('opened');
      $('#bookCover').hidden = true;
      renderAlbum();
      window.RoomSound && window.RoomSound.play('page');
      $('#albumClose').focus({ preventScroll: true });
      return;
    }
    $('#albumBook').classList.add('opened');
    $('#bookCover').classList.add('opening');
    renderAlbum();                       // the prints are already in place behind the cover
    $('#albumNav').hidden = true;        // ...but the controls wait for the cover to finish
    window.RoomSound && window.RoomSound.play('page');
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    albumOpenTimer = setTimeout(() => {
      if (!albumOpened) return;
      $('#bookCover').hidden = true; $('#bookCover').classList.remove('opening');
      renderAlbum();
      $('#albumClose').focus({ preventScroll: true });
    }, reduce ? 0 : 900);
  }

  function closeAlbum() {
    $('#albumOv').hidden = true;
    resetAlbumView();
    if (/^#album(\/|$)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    lastFocus && lastFocus.focus && lastFocus.focus();
  }

  $('#albumOpen').addEventListener('click', openBook);
  $('#albumClose').addEventListener('click', closeAlbum);
  $('#albumOv').addEventListener('click', (e) => { if (e.target.id === 'albumOv') closeAlbum(); });
  $('#albumPrev').addEventListener('click', () => flipTo(-1));
  $('#albumNext').addEventListener('click', () => flipTo(1));
  document.addEventListener('keydown', (e) => {
    if ($('#albumOv').hidden) return;
    if (e.key === 'Escape') { closeAlbum(); return; }
    if (!albumOpened) return;
    if ((e.key === ' ' || e.key === 'Enter') && e.target.closest && e.target.closest('.print')) return; // the print button handles it
    if (e.key === 'ArrowLeft') { e.preventDefault(); flipTo(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); flipTo(1); }
  });
  // swipe sideways on the open book to turn the page; a tap still flips a print
  let albumSwipe = null;
  $('#bookSpread').addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; albumSwipe = { x: t.clientX, y: t.clientY }; }, { passive: true });
  $('#bookSpread').addEventListener('touchend', (e) => {
    if (!albumSwipe) return;
    const t = e.changedTouches[0], dx = t.clientX - albumSwipe.x, dy = t.clientY - albumSwipe.y;
    albumSwipe = null;
    if (albumOpened && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) flipTo(dx < 0 ? 1 : -1);
  }, { passive: true });
  // gabrielciolac.com/#album opens the book
  const albumHash = () => location.hash === '#album' || location.hash.startsWith('#album/');
  if (albumHash()) setTimeout(openAlbum, 400);
  window.addEventListener('hashchange', () => { if (albumHash() && $('#albumOv').hidden) openAlbum(); });

  /* ---------- Muscles wanders the room ---------- */
  const CAT_SPOTS = {
    sill:   { x: 770,  y: 362, say: 'Mrrrp.',     label: 'asleep on the windowsill',          note: 'Muscles gives you a slow blink.' },
    rug:    { x: 925,  y: 640, say: 'Mrraaaow.',  label: 'stretching on the rug',             note: 'Muscles finishes her stretch with an enormous yawn.' },
    papers: { x: 200,  y: 560, say: 'Mrp.',       label: 'loafing on the newspapers',         note: 'Muscles is guarding the newspapers. Nobody gets to read them.' },
    keys:   { x: 1250, y: 566, say: 'Mew!',       label: 'lying on the computer keyboard',    note: 'Muscles has typed \u201cffffffffjjjjjjj\u201d into the terminal.' },
    door:   { x: 356,  y: 480, say: '\u2026',     label: 'staring at the mail slot',          note: 'Muscles is waiting for the mail. It\u2019s always the mail.' },
    tree:   { x: 929,  y: 590, say: 'Mrrrrp.',    label: 'asleep under the Christmas tree',   note: 'Muscles is guarding the presents. Nothing gets opened before the 25th.' },
  };
  // where her head is in each pose (painting coords): x, y = top of head, w = head width, r = tilt in degrees
  const CAT_HEAD = {
    sill: [818, 418, 58, -7], sillAwake: [824, 405, 58, 5], rug: [922, 780, 52, -8],
    papers: [262, 583, 72, 12], keys: [1312, 588, 64, 12], door: [312, 510, 44, -25],
  };
  const catEl = $('#hot-cat');
  let patT;
  catEl.addEventListener('pointerenter', () => {
    let down = false; clearInterval(patT);
    patT = setInterval(() => { down = !down; catEl.style.cursor = down ? C.patDown : C.patUp; }, 230);
  });
  catEl.addEventListener('pointerleave', () => { clearInterval(patT); catEl.style.cursor = ''; });
  let catSpot = 'sill', catPetAt = 0;
  function placeCat(spot) {
    catSpot = spot;
    catEl.querySelectorAll('.spot').forEach((g) => { g.style.display = g.dataset.spot === spot ? '' : 'none'; });
    catEl.setAttribute('aria-label', 'Muscles the cat, ' + CAT_SPOTS[spot].label);
  }
  function catSpots() {
    const h = HOLIDAY_ART[holiday] || {}, drop = h.dropSpots || [];
    return Object.keys(CAT_SPOTS).filter((k) => !drop.includes(k) && (k !== 'tree' || h.catSpot === 'tree'));
  }
  function pickSpot(not) {
    const pool = catSpots().filter((k) => k !== not);
    const fav = (HOLIDAY_ART[holiday] || {}).catSpot || 'sill';
    pool.push(fav, fav); // her favourite spot (the sill, or the holiday spot) is likelier
    const next = pool[Math.floor(Math.random() * pool.length)];
    return next === not ? pool[0] : next;
  }
  function wander() {
    const busy = catEl.matches(':hover') || document.activeElement === catEl || Date.now() - catPetAt < 8000 || document.hidden;
    if (!busy) {
      catEl.classList.add('away');
      setTimeout(() => { placeCat(pickSpot(catSpot)); catEl.classList.remove('away'); }, 800);
    }
    setTimeout(wander, 45000 + Math.random() * 45000);
  }
  applyHoliday(); placeCat(pickSpot(null)); setTimeout(wander, 45000 + Math.random() * 45000);
  setInterval(applyHoliday, 10 * 60 * 1000);
  document.querySelectorAll('[data-hol]').forEach((b, _, all) => b.addEventListener('click', () => {
    holSel = b.dataset.hol; all.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); applyHoliday();
  }));
  /* ---------- Pester Gabriel too much and he kicks you out ---------- */
  const KEY = 'gabe-kicked-out', outside = $('#outside');
  let annoy = 0, annoyAt = null, outT, muffleT, typed = '';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode: cooldown lasts this visit only */ } };
  let kicked = load();
  const MUFFLED = ['Nobody\u2019s home.', 'I can hear you knocking.', 'Not yet!', 'Mmmph. Go away.', 'Muscles says no.'];
  function muffle(t) {
    const m = $('#muffle'); m.textContent = t; m.classList.add('show');
    clearTimeout(muffleT); muffleT = setTimeout(() => m.classList.remove('show'), 2200);
  }
  function tickOutside() {
    const left = window.RoomLogic.cooldownLeft(kicked, Date.now());
    $('#signBig').textContent = left ? 'GO AWAY' : 'OK FINE';
    $('#signSmall').textContent = left ? 'back in ' + window.RoomLogic.clock(left) : 'come in';
    $('#openDoor').hidden = !!left;
    if (!left) clearInterval(outT);
  }
  function showOutside(slam) {
    closeLayers(); hideTip(); balloon.classList.remove('show');
    $('#outImg').setAttribute('href', 'room/room-day.webp');
    outside.hidden = false; slam ? outside.setAttribute('data-slam', '') : outside.removeAttribute('data-slam');
    tickOutside(); clearInterval(outT); outT = setInterval(tickOutside, 250);
    $('#knock').focus();
  }
  function kickOut() {
    annoy = 0; annoyAt = null;
    kicked = window.RoomLogic.kick(kicked, Date.now()); save(kicked);
    speak(612, 425, 'That\u2019s it. OUT!'); talk(900);
    setTimeout(() => showOutside(true), 1000);
  }
  function comeBackIn(line) {
    clearInterval(outT); outside.hidden = true; annoy = 0; annoyAt = null;
    if (kicked) { kicked.untilMs = 0; save(kicked); }
    $('#hot-me').focus({ preventScroll: true });
    setTimeout(() => { speak(612, 425, line); talk(1400); }, 150);
  }
  /* Developer override: type "sudo" at the door. */
  function letMeIn() {
    kicked = null; try { localStorage.removeItem(KEY); } catch (e) { /* nothing stored */ }
    if (!outside.hidden) comeBackIn('Oh! Sorry, didn\u2019t realise you were staff.');
  }
  $('#knock').addEventListener('click', () => {
    const d = $('#outDoor'); d.classList.remove('knock'); void d.getBBox(); d.classList.add('knock');
    window.RoomSound && window.RoomSound.play('knock');
    muffle(window.RoomLogic.cooldownLeft(kicked, Date.now()) ? MUFFLED[Math.floor(Math.random() * MUFFLED.length)] : 'It\u2019s open\u2026');
  });
  $('#openDoor').addEventListener('click', () => comeBackIn('\u2026Fine. Welcome back. Hands to yourself.'));
  document.addEventListener('keydown', (e) => {
    if (outside.hidden || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'sudo') { typed = ''; letMeIn(); }
  });
  if (window.RoomLogic.cooldownLeft(kicked, Date.now())) showOutside(false);
  const pan = $('#pan'); requestAnimationFrame(() => { pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2; });
})();
