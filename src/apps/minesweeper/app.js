/* Metadata for the Minesweeper app. The host reads title, icons, menu and
   window size from here; the game itself lives in index.js and is loaded lazily. */
export const app = {
  id: 'mines',
  title: 'Minesweeper',
  order: 20,
  width: 310,
  menu: ['Game', 'Help'],
  deepLink: 'mines',

  /* Desktop shortcut icon (copied from the original page markup). */
  icon: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" fill="#c0c0c0" stroke="#000" stroke-width="1.5"/><rect x="3" y="3" width="26" height="3" fill="#fff"/><rect x="3" y="3" width="3" height="26" fill="#fff"/><rect x="3" y="26" width="26" height="3" fill="#808080"/><rect x="26" y="3" width="3" height="26" fill="#808080"/><path d="M16 8v18M7 17h18M10 11l12 12M22 11L10 23" stroke="#000" stroke-width="2"/><circle cx="16" cy="17" r="6" fill="#000"/><rect x="14" y="15" width="3" height="3" fill="#fff"/></svg>`,

  /* Start menu icon (the smaller, simpler version from the original page markup). */
  startIcon: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" fill="#c0c0c0" stroke="#000"/><circle cx="16" cy="17" r="6" fill="#000"/><path d="M16 8v18M7 17h18M10 11l12 12M22 11L10 23" stroke="#000" stroke-width="2"/></svg>`,
};
