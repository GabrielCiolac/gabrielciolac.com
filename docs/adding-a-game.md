# Adding a game to GabeOS 98

A game is one folder plus one line in the registry. The host builds the desktop
shortcut, the Start-menu item and the Win98 window chrome from that metadata;
the game only draws inside the window body and never touches the page markup.

Minesweeper is the reference implementation:

```
src/apps/minesweeper/
  app.js       metadata: id, title, order, width, menu, icons, deepLink
  index.js     export mount(root, ctx) and inject ./style.css?inline
  rules.js     optional pure game rules (kept out of the entry chunk)
  style.css    every .ms* rule, scoped to the game
```

## 1. Create the folder

Copy `src/apps/minesweeper/` to `src/apps/<dir>/` and rename the pieces.

### app.js

Export an `app` object:

```js
export const app = {
  id: 'snake',                 // unique, used for data-open, #win-<id>, taskbar
  title: 'Snake',              // window title, desktop label, Start-menu label
  order: 30,                   // desktop/Start-menu order (optional; default 100)
  width: 320,                  // window width in px; omit to use the CSS default
  menu: ['Game', 'Help'],      // optional .win-menu labels
  deepLink: 'snake',           // optional; #desk-snake opens the app
  icon: '<svg ...>...</svg>',        // desktop shortcut (32x32-ish)
  startIcon: '<svg ...>...</svg>',   // optional smaller Start-menu icon
};
```

Both icons are trusted strings inserted by the host. Keep them self-contained
SVGs with their own `viewBox`; `room.css` sizes `.wicon svg` and
`.start-item svg`.

### index.js

```js
import css from './style.css?inline';

let styleEl = null;
export function mount(root, ctx) {
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.append(styleEl);
  }
  root.innerHTML = '<div class="snake">...</div>';
  // Build everything with root.querySelector / data attributes. The module is
  // mounted once per window and must not use global IDs or document queries.

  const onKey = (e) => { /* ... */ };
  document.addEventListener('keydown', onKey);

  return function unmount() {
    // Stop timers, animation frames and any listeners you added outside root.
    document.removeEventListener('keydown', onKey);
  };
}
```

`mount(root, ctx)` receives:

- `root` — the window's `.win-body`. Fill it; the host owns the chrome.
- `ctx.sound(name, arg)` — play a sound through `window.RoomSound` (guarded;
  safe when sound is off or missing).
- `ctx.wizardSay(text)` — show a line from the Desk Wizard.
- `ctx.close()` — close the game's window.
- `ctx.setTitle(text)` — replace the window title text.

Return an `unmount()` that clears timers. The host calls it when the computer
shuts down and then removes the window and its taskbar button. Closing or
minimizing a window does not unmount it; reopening reuses the same window.

Put the game's rules in its own folder (e.g.
`src/apps/minesweeper/rules.js`) so they travel in the lazy chunk with the UI
and Node tests can import them without a DOM. Keep only rules shared by the
room itself in `src/scripts/win98.js` (Solitaire lives there). Minesweeper
imports `minesweeper/reveal/toggleFlag/chord/remaining` from `./rules.js`.

### style.css

Put every rule the game needs here, scoped under the game's own class
(`.ms ...` for Minesweeper). Remember the Win98 pieces that already exist
globally: `.w98-btn`, `.win-body`, the Tahoma font and the window chrome. The
module imports it as a string (`?inline`) and injects a `<style>` on first
mount, so the game's CSS travels in its lazy JS chunk and never bloats the
initial page.

## 2. Register it

Edit `src/apps/registry.js`:

```js
import { app as snake } from './snake/app.js';

export const APPS = [
  { ...mines, dir: 'minesweeper', load: () => import('./minesweeper/index.js') },
  { ...snake, dir: 'snake', load: () => import('./snake/index.js') },
];

export const appById = (id) => APPS.find((a) => a.id === id);
```

Do not add an icon or a window to `src/pages/index.astro`; the host renders the
shortcut into `#appIcons` and the Start-menu item into `#startApps`, and creates
the window on first open. Do not edit `room.js` for a new game. The host also
maps `#desk-<deepLink>` (or `#desk-<id>`) to the app; legacy hashes like
`#desk-sol` still work.

`openApp(id)` falls back to the legacy static windows, so IDs such as
`computer`, `about`, `display`, `recycle` and `shutdown` keep working. The
`wizard` shortcut is still a special pop-up, not a window.

## 3. Tests

`test/apps.test.js` checks the registry: unique IDs, required fields, a real
`load()` function, and an `index.js`/`style.css` in each `dir`. Add game-rule
tests next to `test/minesweeper.test.js` when the rules are non-trivial;
`test/win98.test.js` covers the shared Solitaire rules.

Run:

```sh
npm test
python3 -m unittest discover -s test -p 'test_*.py'
npm run build
```

## 4. The lazy chunk

`load: () => import('./snake/index.js')` is the only dynamic import. It becomes
a separate JS chunk under `dist/_astro/` with the game's CSS and its `rules.js`
inside it. The initial page chunk contains the registry metadata and icons but
not the game UI, styles or game-specific rules, so the room still boots without
downloading a game until someone opens it. After a build, confirm the new chunk
exists and that the entry script and HTML do not contain the game's board code
or rules.
