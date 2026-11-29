import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RoomSound as S } from '../src/scripts/sound.js';

const root = path.join(import.meta.dirname, '..');

test('sound module loads without Web Audio and stays silent', () => {
  assert.equal(S.isEnabled(), false);              // off by default
  assert.equal(S.play('boot'), false);             // nothing plays while off
  S.setEnabled(true);
  assert.equal(S.play('boot'), false);             // no AudioContext in node: still a safe no-op
  assert.doesNotThrow(() => S.setRain(0.6));
  assert.doesNotThrow(() => { S.setFire(true); S.setFire(false); });
  S.setEnabled(false);
});

test('every sound the page asks for exists', () => {
  const room = fs.readFileSync(path.join(root, 'src', 'scripts', 'room.js'), 'utf8');
  const asked = new Set([...room.matchAll(/RoomSound\.play\('([a-z]+)'/g), ...room.matchAll(/S\.play\('([a-z]+)'/g)].map((m) => m[1]));
  for (const n of ['purr', 'meow']) asked.add(n);
  for (const name of asked) assert.ok(S.names.includes(name), `missing sound: ${name}`);
  assert.match(room, /import \{ RoomSound \} from '\.\/sound\.js';/);
  assert.match(room, /window\.RoomSound = RoomSound;/);
});
