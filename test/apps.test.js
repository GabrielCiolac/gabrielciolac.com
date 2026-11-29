// The app registry is the one place that knows which games exist. These checks
// keep a half-added game from shipping.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { APPS, appById } from '../src/apps/registry.js';

const root = path.join(import.meta.dirname, '..');
const page = fs.readFileSync(path.join(root, 'src', 'pages', 'index.astro'), 'utf8');

test('app ids are unique', () => {
  const ids = APPS.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length, `duplicate app id in ${ids.join(', ')}`);
});

test('every app has the metadata the host and its tests need', () => {
  for (const app of APPS) {
    for (const field of ['id', 'title', 'icon', 'load', 'dir']) {
      assert.ok(app[field], `${app.id || '(unnamed app)'} is missing ${field}`);
    }
    assert.equal(typeof app.icon, 'string');
    assert.equal(typeof app.load, 'function', `${app.id}.load must be a function`);
    assert.equal(typeof app.title, 'string');
    assert.equal(typeof app.dir, 'string');
  }
});

test('each app folder has the module its registry entry lazily loads', () => {
  for (const app of APPS) {
    const file = path.join(root, 'src', 'apps', app.dir, 'index.js');
    assert.ok(fs.existsSync(file), `missing src/apps/${app.dir}/index.js`);
    assert.ok(fs.existsSync(path.join(root, 'src', 'apps', app.dir, 'style.css')), `missing src/apps/${app.dir}/style.css`);
  }
});

test('Minesweeper is registered', () => {
  const mines = appById('mines');
  assert.ok(mines, 'the mines app should be in the registry');
  assert.equal(mines.title, 'Minesweeper');
  assert.equal(mines.dir, 'minesweeper');
});

test('the Astro page leaves app shortcuts and windows to the host', () => {
  assert.doesNotMatch(page, /data-open="mines"/, 'the page should not hardcode the Minesweeper shortcut');
  assert.doesNotMatch(page, /data-win="mines"/, 'the page should not hardcode the Minesweeper window');
  assert.match(page, /id="appIcons"/);
  assert.match(page, /id="startApps"/);
});

test('app ids do not collide with legacy window ids', () => {
  const legacy = new Set([...page.matchAll(/data-win="([^"]+)"/g)].map((m) => m[1]));
  for (const app of APPS) assert.ok(!legacy.has(app.id), `app id "${app.id}" collides with a legacy window`);
});

test('each app module exports mount', () => {
  for (const app of APPS) {
    const src = fs.readFileSync(path.join(root, 'src', 'apps', app.dir, 'index.js'), 'utf8');
    assert.match(src, /export\s+function\s+mount\s*\(/, `${app.dir}/index.js must export mount(root, ctx)`);
  }
});

test('the host renders both app surfaces', () => {
  const host = fs.readFileSync(path.join(root, 'src', 'apps', 'host.js'), 'utf8');
  assert.match(host, /getElementById\(['"]appIcons['"]\)/);
  assert.match(host, /getElementById\(['"]startApps['"]\)/);
  assert.match(host, /function\s+openApp\s*\(/);
});
