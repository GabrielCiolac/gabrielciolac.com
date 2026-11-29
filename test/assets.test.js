// Every file the homepage references must exist, so a typo can't ship a broken room.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PHASES } from '../src/scripts/logic.js';

const root = path.join(import.meta.dirname, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');

const page = read('src', 'pages', 'index.astro');
const css = read('src', 'styles', 'room.css');
const room = read('src', 'scripts', 'room.js');
const scripts = fs.readdirSync(path.join(root, 'src', 'scripts'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => read('src', 'scripts', f))
  .join('\n');

test('all local assets referenced by the page, styles and scripts exist in public/', () => {
  const refs = new Set();
  // room/... paths in markup, CSS url()s and script strings (with or without ?v=)
  const roomRef = /(?:^|["'`(=])\/?(room\/[\w./-]+\.(?:webp|jpe?g|png|svg|svgpath))(?:[?#'"`)]|$)/g;
  for (const text of [page, css, scripts]) {
    for (const m of text.matchAll(roomRef)) refs.add(m[1]);
    for (const m of text.matchAll(/(?:href|src)="([^"#:]+?\.(?:webp|jpe?g|png|svg))(?:[?#][^"]*)?"/g)) refs.add(m[1]);
  }
  assert.ok(refs.size > 5, 'expected to find the room assets');
  for (const r of refs) assert.ok(fs.existsSync(path.join(root, 'public', r)), `missing public/${r}`);
});

test('there is a painted room for every time of day', () => {
  for (const p of PHASES) assert.ok(fs.existsSync(path.join(root, 'public', 'room', `room-${p}.webp`)), `missing room-${p}.webp`);
});

test('the Astro page loads the room script, which imports the logic modules before the page code', () => {
  assert.match(page, /import '\.\.\/scripts\/room\.js';/);
  const at = (needle) => room.indexOf(needle);
  const logic = at("from './logic.js'");
  const games = at("from './win98.js'");
  const album = at("from './album.js'");
  const sound = at("from './sound.js'");
  const body = at('(() => {');
  assert.ok(logic > 0 && logic < body, 'logic.js imports before the page code');
  assert.ok(games > logic && games < body, 'win98.js imports after logic.js and before the page code');
  assert.ok(album > games && album < body, 'album.js imports after win98.js and before the page code');
  assert.ok(sound > album && sound < body, 'sound.js imports after album.js and before the page code');
  for (const name of ['RoomLogic', 'Win98', 'RoomAlbum', 'RoomSound']) {
    assert.match(room, new RegExp(`window\\.${name} = ${name};`), `${name} is exposed on window`);
  }
});

test('every desktop shortcut opens a real window', () => {
  const opens = new Set([...page.matchAll(/data-open="([^"]+)"/g)].map((m) => m[1]));
  const wins = new Set([...page.matchAll(/data-win="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(opens.size > 3);
  for (const id of opens) {
    if (id === 'wizard') continue; // the wizard is a pop-up, not a window
    assert.ok(wins.has(id), `data-open="${id}" has no window with that data-win`);
  }
});

test('no internal network addresses in the shipped page, styles, scripts or nginx config', () => {
  const nginx = fs.readFileSync(path.join(root, 'nginx.conf'), 'utf8');
  for (const [name, text] of [['index.astro', page], ['room.css', css], ['scripts', scripts], ['nginx.conf', nginx]]) {
    assert.doesNotMatch(text, /\b(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b/, name);
  }
});

test('the Dockerfile builds the Astro site and serves dist with nginx', () => {
  const docker = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8');
  assert.match(docker, /FROM node:22-alpine AS build/);
  assert.match(docker, /RUN npm ci/);
  assert.match(docker, /RUN npm run build/);
  assert.match(docker, /FROM nginx:1\.27-alpine/);
  assert.match(docker, /COPY --from=build \/app\/dist\/ \/usr\/share\/nginx\/html\//);
  assert.doesNotMatch(docker, /sed -i/, 'the old ?v= cache-bust should be gone');
});
