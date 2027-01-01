import { locked } from '../data/access.js';
import { statusText } from '../data/store.js';
import { $ } from '../lib/dom.js';
import { ICONS } from './art.js';
import { drawChart } from './chart.js';
import { on } from './components.js';
import { closeDialog } from './dialog.js';
import { gate } from './screens/gate.js';
import { SCREENS } from './screens/index.js';
import { ui } from './state.js';
import { keepAwake } from './wake-lock.js';

export const TABS = { home: 'Spelen', history: 'Historiek', rank: 'Klassement', players: 'Spelers' };
/** Welk tabblad oplicht bij schermen die er zelf geen zijn; de rest hoort bij Spelen. */
const PARENT_TAB = { done: 'history', player: 'players' };

export function draw() {
  const plain = !!ui.view.temp && !locked();
  document.body.classList.toggle('plain', plain);
  document.title = plain ? 'Games' : 'Goob Games';
  $('meta[name="theme-color"]')?.setAttribute('content', plain ? '#fdf1b8' : '#b3122d');
  $('#nav').hidden = locked();
  if (locked()) {
    closeDialog();
    if (!$('#pin')) $('#app').innerHTML = gate();
    return;
  }
  const { name } = ui.view, scroll = scrollY, focused = focusKey(document.activeElement);
  $('#app').innerHTML = (SCREENS[name] || SCREENS.home)();
  $('#nav').innerHTML = plain ? gamesNavigation : navigation(TABS[name] ? name : PARENT_TAB[name] || 'home');
  if (focused) {
    const again = [...document.querySelectorAll('[data-a],[id]')].find(el => focusKey(el) === focused);
    again?.focus({ preventScroll: true });
  }
  scrollTo(0, scroll);
  drawChart();
  keepAwake();
}

export function drawFromTop() {
  draw();
  scrollTo(0, 0);
}

const navigation = current => Object.entries(TABS).map(([k, text]) =>
  `<button data-a="tab" data-k="${k}" class="${on(k === current)}" ${k === current ? 'aria-current="page"' : ''}>${ICONS[k]}${text}</button>`).join('');

/* vanuit elk scherm van Games in één tik terug; een lopend spel blijft bewaard */
const gamesNavigation = `<button data-a="home" class="on" aria-current="page">${ICONS.home}Games</button>
  <button data-a="leavegames">${ICONS.back}Goob Games</button>`;

/** Herkent hetzelfde element na het hertekenen. */
function focusKey(el) {
  if (!el) return '';
  if (el.id) return el.id;
  const dataset = JSON.stringify(el.dataset || {});
  return dataset === '{}' ? '' : dataset;
}

export function showStatus() {
  const el = $('#sync');
  if (el) el.textContent = statusText();
}
