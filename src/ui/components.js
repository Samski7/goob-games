/* Stukjes HTML die op meerdere schermen terugkomen. Alles wat iemand kan intypen gaat door esc(). */
import { colorOf, nameOf } from '../data/players.js';
import { ranking, winners } from '../games/index.js';
import { esc } from '../lib/dom.js';
import { day, initial, joinNames, num, signClass, signed } from '../lib/format.js';

export const on = active => (active ? 'on' : '');

export const topBar = (title, backAction, extra = '') => `<div class="top">
  ${backAction ? `<button class="back" data-a="${backAction}" aria-label="Terug">‹</button>` : ''}
  <h1>${esc(title)}</h1>${extra}</div>`;

export const messageCard = text => `<div class="card"><p>${text}</p></div>`;
export const errorBox = (text, title = 'Dit klopt niet.') =>
  `<p class="err" role="alert"><b>${title}</b> ${esc(text)}</p>`;

export const avatar = (p, s) =>
  `<span class="av" style="background:${esc(colorOf(p))}" aria-hidden="true">${esc(initial(nameOf(p, s)))}</span>`;

export const option = (value, text, current) =>
  `<option value="${esc(value)}" ${String(current) === value ? 'selected' : ''}>${esc(text)}</option>`;

/** Knop met een speler die aan of uit staat. */
export const playerToggle = (action, p, s, active) =>
  `<button class="pick ${on(active)}" data-a="${action}" data-p="${esc(p)}" aria-pressed="${!!active}">${avatar(p, s)}${esc(nameOf(p, s))}</button>`;

/** Knoppen 0 tot en met max. said = eerder gezegd, banned = mag niet. */
export function numberChips(action, max, value, { player, said, banned } = {}) {
  const buttons = Array.from({ length: max + 1 }, (_, i) =>
    `<button data-a="${action}" ${player == null ? '' : `data-p="${esc(player)}"`} data-n="${i}"
      class="${on(value === i)} ${said === i ? 'said' : ''}" ${banned === i ? 'disabled' : ''} aria-pressed="${value === i}">${i}</button>`);
  return `<div class="chips">${buttons.join('')}</div>`;
}

export const infoRow = (label, value, style = '') =>
  `<div class="row"><span class="g">${label}</span><b class="${style}">${value}</b></div>`;
export const scoreBadge = n => `<b class="${signClass(n)}" style="font-size:20px">${signed(n)}</b>`;

export const saveButton = (ready, text) =>
  `<button class="b sun wide" data-a="save" ${ready ? '' : 'disabled'}>${text}</button>`;

export const addPlayerForm = `<form class="row" data-f="addplayer">
  <input id="pname" class="g" maxlength="20" placeholder="Nieuwe speler" aria-label="Naam van een speler" autocomplete="off">
  <button class="b lite">Toevoegen</button></form>`;

/* ---------- lijst van gespeelde spellen ---------- */
const NIGHT = 6 * 36e5; /* na middernacht hoort nog bij de avond ervoor */

export function sessionList(entries) {
  let previousDay = '';
  return entries.map(([id, s]) => {
    const date = day(s.start - NIGHT), heading = date === previousDay ? '' : `<h3>${date}</h3>`;
    previousDay = date;
    const scores = ranking(s).map(x => `${nameOf(x.p, s)} ${num(x.n)}`).join(', ');
    return `${heading}<button class="card game1" data-a="show" data-id="${esc(id)}"><span class="row">
      <span class="g"><b>${esc(s.game.name)}</b><br><span class="soft">${esc(scores)}</span></span>
      <span class="tag" style="background:var(--sun)">${esc(joinNames(winners(s).map(p => nameOf(p, s))))}</span>
    </span></button>`;
  }).join('');
}
