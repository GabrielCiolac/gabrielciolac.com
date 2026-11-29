/* The app host. It turns the registry into desktop shortcuts and Start-menu
   items, and opens an app's window on demand. Legacy windows that are not in
   the registry still go through api.openWindow. */
import { APPS } from './registry.js';

// Old hash names that predate the registry, kept working.
const LEGACY_ALIASES = { sol: 'solitaire' };

export function initAppHost(api) {
  const iconBox = document.getElementById('appIcons');
  const startBox = document.getElementById('startApps');
  const loading = new Map();

  const apps = [...APPS].sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
  const findApp = (id) => APPS.find((a) => a.id === id || a.deepLink === id);

  function openApp(id) {
    return openAppAsync(id).catch((err) => {
      console.error(`Could not open app "${id}"`, err);
    });
  }

  async function openAppAsync(id) {
    const app = findApp(id);
    if (!app) {
      // Not an app: a legacy window (computer, about, display, recycle, shutdown).
      api.openWindow(LEGACY_ALIASES[id] || id);
      return;
    }

    api.closeStart();
    const token = api.token();

    // Already mounted: just show/bring forward the existing window.
    if (api.windowFor(app.id)) {
      if (api.isActive(token)) api.openWindow(app.id);
      return;
    }

    // A concurrent click can arrive while the lazy chunk is loading.
    if (loading.has(app.id)) {
      await loading.get(app.id).catch(() => {});
      if (api.isActive(token) && api.windowFor(app.id)) api.openWindow(app.id);
      return;
    }

    const pending = (async () => {
      const mod = await app.load();
      if (!api.isActive(token)) return;  // the computer closed while the chunk loaded
      if (typeof mod.mount !== 'function') throw new Error(`${app.dir}/index.js must export mount(root, ctx)`);

      const win = api.createWindow({
        id: app.id,
        title: app.title,
        menu: app.menu,
        width: app.width,
      });
      win.dataset.dynamic = '1';
      const root = win.querySelector('.win-body');
      const ctx = {
        sound: (name, arg) => {
          if (typeof window !== 'undefined' && window.RoomSound) window.RoomSound.play(name, arg);
        },
        wizardSay: (text) => api.wizardSay(text),
        close: () => api.closeWindow(app.id),
        setTitle: (text) => api.setWindowTitle(app.id, text),
      };

      let unmount = null;
      try {
        const instance = await mod.mount(root, ctx);
        unmount = typeof instance === 'function'
          ? instance
          : instance && typeof instance.unmount === 'function'
            ? () => instance.unmount()
            : null;
      } catch (err) {
        api.destroyWindow(app.id);       // a half-mounted window must not poison retries
        throw err;
      }

      if (!api.isActive(token)) {        // the computer shut down during an async mount
        if (unmount) { try { unmount(); } catch (e) { /* keep cleaning */ } }
        api.destroyWindow(app.id);
        return;
      }
      if (unmount) win._appUnmount = unmount;
    })();

    loading.set(app.id, pending);
    try {
      await pending;
    } finally {
      loading.delete(app.id);
    }
    if (api.isActive(token) && api.windowFor(app.id)) api.openWindow(app.id);
  }

  function makeDesktopIcon(app) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'wicon';
    b.dataset.open = app.id;
    b.innerHTML = app.icon;
    const label = document.createElement('span');
    label.textContent = app.title;
    b.append(label);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openApp(app.id);
    });
    return b;
  }

  function makeStartItem(app) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'start-item';
    b.setAttribute('role', 'menuitem');
    b.dataset.open = app.id;
    b.innerHTML = app.startIcon || app.icon;
    b.append(document.createTextNode(app.title));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openApp(app.id);
    });
    return b;
  }

  if (iconBox) apps.forEach((app) => iconBox.append(makeDesktopIcon(app)));
  if (startBox) apps.forEach((app) => startBox.append(makeStartItem(app)));

  return { openApp };
}
