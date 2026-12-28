/* Eén luisteraar per soort gebeurtenis voor de hele app, want de schermen worden telkens hertekend. */
import { put, saveLocally } from '../data/store.js';
import { DECK } from '../games/bid.js';
import { kingBalance } from '../games/kingen.js';
import { $ } from '../lib/dom.js';
import { actions, setDeck } from './actions.js';
import { restoreBackup } from './backup.js';
import { drawChart } from './chart.js';
import { currentRound, currentSession } from './current-round.js';
import { forms } from './forms.js';
import { draw } from './render.js';
import { ui } from './state.js';

const wholeNumber = input => Math.max(0, Math.round(+input.value) || 0);

function onInput({ target }) {
  const d = target.dataset;
  if (target.id === 'pin') {
    if (/^\d{4}$/.test(target.value)) forms.unlock();
  } else if (d.pt) {
    typePoints(d.pt, target.value);
  } else if (d.w) {
    ui.filter[d.w] = target.value;
    draw();
  } else if (ui.draft && ui.view.name === 'edit') {
    if (d.v) typePointValue(d.v, target);
    else if (d.k) typeGameField(d.k, target);
  }
}

/* tijdens het typen enkel op dit toestel bewaren; versturen gebeurt bij change */
function typePoints(player, value) {
  const { id, edit } = ui.view;
  currentRound(currentSession()).pts[player] = value === '' ? '' : +value;
  if (!edit) saveLocally('sessions', id);
}

function typePointValue(k, input) {
  ui.draft.v = { ...ui.draft.v, [k]: wholeNumber(input) };
  const balance = $('#ksum');
  if (balance) balance.textContent = kingBalance(ui.draft);
}

const YES_NO_FIELDS = ['high', 'hook'];

function typeGameField(k, input) {
  if (YES_NO_FIELDS.includes(k)) ui.draft[k] = input.value === 'true';
  else ui.draft[k] = input.type === 'number' ? wholeNumber(input) : input.value;
  if (k === 'type') draw();
}

function changeDeck(input) {
  const cards = +input.value;
  const valid = input.value !== '' && Number.isInteger(cards) && cards >= DECK.min && cards <= DECK.max;
  if (valid) setDeck(input.dataset.deck, cards);
  else $('#deckerr').textContent = `Geef ${DECK.min} tot ${DECK.max} kaarten.`;
}

function onChange({ target }) {
  if (target.dataset.deck) changeDeck(target);
  else if (target.id === 'bfile' && target.files[0]) restoreBackup(target.files[0]);
  else if (target.dataset.pt && !ui.view.edit) put('sessions', ui.view.id, currentSession());
}

export function startEvents() {
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-a]');
    if (button && !button.disabled) actions[button.dataset.a]?.(button.dataset);
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    forms[e.target.dataset.f]?.();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.dataset?.deck) return;
    e.preventDefault();
    changeDeck(e.target);
  });
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  addEventListener('resize', drawChart);
}
