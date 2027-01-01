import { canon, people } from '../../data/players.js';
import { temporary } from '../../data/temporary.js';
import { seatsFit, typeOf } from '../../games/index.js';
import { esc } from '../../lib/dom.js';
import { byName } from '../../lib/objects.js';
import { addPlayerForm, avatar, on, topBar } from '../components.js';
import { rulesText, setupFields } from '../games/index.js';
import { gameById } from '../space.js';
import { ui } from '../state.js';
import { games } from './games.js';
import { home } from './home.js';

export function start() {
  const g = gameById(ui.view.id);
  if (!g) return ui.view.temp ? games() : home();
  const everyone = ui.view.temp
    ? Object.entries(temporary.players).map(([id, { name }]) => ({ id, name }))
    : people().sort((a, b) => b.last - a.last || byName(a, b));
  const known = new Set(everyone.map(x => x.id));
  /* wie ondertussen samengevoegd of weggehaald is, valt uit de keuze */
  ui.picked = [...new Set(ui.picked.map(canon))].filter(p => known.has(p));

  const count = ui.picked.length, type = typeOf(g);
  const ready = seatsFit(type, count) && (type.hasEnoughCards?.(g, count) ?? true);

  return topBar(g.name, 'home') + `<div class="card"><h2>Wie doet mee?</h2>
      <p class="soft">${everyone.length ? 'Tik aan in zitvolgorde.' : 'Voeg de spelers toe in zitvolgorde.'}</p>
      ${everyone.length ? `<div class="wrap">${everyone.map(pickButton).join('')}</div>` : ''}
      ${addPlayerForm}<p class="soft down" id="perr" role="alert"></p>
      ${setupFields(g, ui.picked)}</div>
    <button class="b sun wide" data-a="begin" ${ready ? '' : 'disabled'}>${beginText(type, count)}</button>
    <div class="card"><h2>Regels</h2>${rulesText(g)}
      <div class="wrap"><button class="b lite" data-a="editgame" data-id="${esc(g.id)}">Aanpassen</button></div></div>`;
}

function pickButton({ id, name }) {
  const seat = ui.picked.indexOf(id) + 1;
  return `<button class="pick ${on(seat)}" data-a="pick" data-id="${esc(id)}" aria-pressed="${!!seat}">${seat ? `<span class="av">${seat}</span>` : avatar(id)}${esc(name)}</button>`;
}

function beginText(type, count) {
  if (seatsFit(type, count)) return `Start (${count} spelers)`;
  if (!type.seats) return 'Kies minstens 2 spelers';
  return `Kies ${type.seats.join(' of ')} spelers${count ? ` (nu ${count})` : ''}`;
}
