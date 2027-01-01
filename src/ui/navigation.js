/**
 * De open schermen als stapel. syncHistory() brengt de browsergeschiedenis op dezelfde diepte, één stap tegelijk,
 * zodat de terugknop van de gsm altijd precies één scherm teruggaat, ook na snel klikken.
 */
import { forgetFinished, leaveTemporary } from '../data/temporary.js';
import { closeDialog } from './dialog.js';
import { drawFromTop, TABS } from './render.js';
import { ui } from './state.js';

/* ingebed deelt de app de geschiedenis met de pagina errond: afblijven */
const embedded = window !== top;
const stack = [ui.view];
let depth = 0, pendingBack = 0;

function changeHistory(method, ...args) {
  try {
    history[method](...args);
  } catch {}
}

function syncHistory() {
  if (pendingBack || embedded) return;
  const target = stack.length - 1;
  if (depth > target) {
    pendingBack = setTimeout(() => {
      pendingBack = 0;
      depth = target;
    }, 1500);
    changeHistory('go', target - depth);
  } else {
    while (depth < target) changeHistory('pushState', { d: ++depth }, '');
  }
}

function show(view) {
  ui.view = view;
  if (view.temp) forgetFinished(view.id);
  else leaveTemporary();
  drawFromTop();
}

/** Opent een scherm. Staat het al open, dan gaan de schermen erboven dicht. Met replace komt het in de plaats van het huidige. */
export function go(name, params = {}, { replace = false } = {}) {
  /* schermen die je vanuit Games opent, horen daar ook bij */
  const temp = params.temp ?? !!ui.view.temp;
  if (temp && name === 'home') name = 'games';
  const view = { name, ...params, temp }, last = stack.length - 1;
  const open = stack.findIndex(x => x.name === name && (x.id || '') === (view.id || ''));
  const betweenTabs = TABS[name] && last > 0 && TABS[ui.view.name];
  if (open >= 0) stack.splice(open, Infinity, view);
  else if (replace || betweenTabs) stack[last] = view;
  else stack.push(view);
  syncHistory();
  show(view);
}

/** Het scherm onder het huidige. */
export const previousView = () => stack.at(-2);

/** Na het herstellen van ui, als dat nodig is. */
export function startNavigation() {
  if (!embedded) changeHistory('replaceState', { d: 0 }, '');
  if (ui.view !== stack[0]) {
    stack.push(ui.view);
    syncHistory();
  }
  addEventListener('popstate', onPopState);
}

function onPopState(e) {
  if (embedded) return;
  depth = e.state?.d || 0;
  if (pendingBack) {
    clearTimeout(pendingBack);
    pendingBack = 0;
    return syncHistory();
  }
  if (depth >= stack.length - 1) return syncHistory();
  closeDialog();
  stack.length = depth + 1;
  stack[depth].edit = null;
  show(stack[depth]);
}
