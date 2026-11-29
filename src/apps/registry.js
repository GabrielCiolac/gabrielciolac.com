/* The app registry. Adding a game means adding a folder under src/apps/ and
   one entry here; the host builds the desktop icon, Start-menu item and window
   from this metadata and loads the app module only when it is opened.

   This file is imported by Node tests as well as by the browser, so it uses an
   explicit list instead of import.meta.glob: load() is the only dynamic import. */
import { app as mines } from './minesweeper/app.js';

export const APPS = [
  { ...mines, dir: 'minesweeper', load: () => import('./minesweeper/index.js') },
];

export const appById = (id) => APPS.find((a) => a.id === id);
