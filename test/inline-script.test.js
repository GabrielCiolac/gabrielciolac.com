import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const roomScript = path.join(root, 'src', 'scripts', 'room.js');

test('the room page script compiles (catches duplicate declarations, typos)', () => {
  assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', roomScript], { stdio: 'pipe' }));
});

test('the Astro page loads the room script through one script tag', () => {
  const page = fs.readFileSync(path.join(root, 'src', 'pages', 'index.astro'), 'utf8');
  assert.match(page, /import '\.\.\/scripts\/room\.js';/);
  assert.equal((page.match(/<script/g) || []).length, 1, 'the page has exactly one script tag');
  assert.doesNotMatch(page, /<script[^>]+src="room\//, 'no classic room/*.js script tags');
});
