import { OWN_SITE } from './config.js';
import { connect } from './data/store.js';
import { startEvents } from './ui/events.js';
import { startLive } from './ui/live.js';
import { startNavigation } from './ui/navigation.js';
import { draw } from './ui/render.js';
import { ui } from './ui/state.js';

function boot(restored) {
  if (restored?.view && restored.view.name !== 'home') Object.assign(ui, restored);
  startNavigation();
  draw();
}

/** Installeerbaar op de gsm en bruikbaar zonder internet. */
function installApp() {
  document.head.insertAdjacentHTML('beforeend', `<link rel="manifest" href="manifest.webmanifest">
    <link rel="apple-touch-icon" href="icon.png"><link rel="icon" href="icon.png"><meta name="theme-color" content="#b3122d">`);
  if (location.protocol === 'https:') navigator.serviceWorker?.register('sw.js').catch(() => {});
}

startEvents();
startLive();
if (OWN_SITE) installApp();

/* op claude.ai blijft het open scherm staan als er een nieuwe versie komt */
const hot = window.claude?.hot;
hot?.snapshot?.(() => ui);
if (hot?.ready) hot.ready(boot);
else boot(hot?.data);
connect();
