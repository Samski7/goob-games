/* Wat anderen doen, verschijnt vanzelf op het scherm. */
import { locked } from '../data/access.js';
import { openSessions } from '../data/catalog.js';
import { flush, onStore, refresh } from '../data/store.js';
import { dialogOpen } from './dialog.js';
import { go } from './navigation.js';
import { draw, showStatus } from './render.js';
import { ui } from './state.js';
import { keepAwake } from './wake-lock.js';

const FOLLOW_WINDOW = 6 * 36e5;

/* ---------- niet hertekenen terwijl iemand typt ---------- */
let stale = false;

function redraw() {
  stale = /INPUT|SELECT/.test(document.activeElement?.tagName) || ui.view.name === 'edit';
  if (!stale) draw();
}

/* ---------- start iemand anders een spel, dan opent het vanzelf op het beginscherm, één keer per spel ---------- */
const seen = new Set();
export const markSeen = id => seen.add(id);

function follow() {
  const recent = openSessions().filter(([, s]) => Date.now() - s.start < FOLLOW_WINDOW);
  const unseen = recent.filter(([id]) => !seen.has(id));
  unseen.forEach(([id]) => markSeen(id));
  if (recent.length === 1 && unseen.length === 1 && ui.view.name === 'home' && !locked() && !dialogOpen()) {
    go('play', { id: unseen[0][0] });
  }
}

export function startLive() {
  onStore({ changed: redraw, sessionsSynced: follow, statusChanged: showStatus, lockedOut: draw });
  document.addEventListener('focusout', () => setTimeout(() => stale && redraw(), 350));
  addEventListener('online', flush);
  document.addEventListener('visibilitychange', () => {
    flush();
    keepAwake();
    if (!document.hidden) refresh();
  });
}
