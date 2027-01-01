/* Games: dezelfde spellen, sober en zonder sporen. Zie data/temporary.js. */
import { allGames } from '../../data/catalog.js';
import { nameOf } from '../../data/players.js';
import { temporary } from '../../data/temporary.js';
import { esc } from '../../lib/dom.js';
import { topBar } from '../components.js';
import { space } from '../space.js';

export function games() {
  const open = Object.entries(temporary.sessions).filter(([, s]) => !s.done);
  return topBar('Games', 'leavegames') + open.map(continueRow).join('') +
    `<div class="card">${allGames(space().games()).map(gameRow).join('')}
      <button class="row who" data-a="newgame"><span class="g">Nieuw spel</span><span aria-hidden="true">+</span></button></div>
    <p class="note">Enkel op dit toestel. Na het spel wordt alles gewist.</p>`;
}

const continueRow = ([id, s]) => `<div class="card"><div class="row"><div class="g"><h3>${esc(s.game.name)}</h3>
  <p class="soft">Ronde ${s.rounds.length + 1}: ${esc(s.players.map(p => nameOf(p, s)).join(', '))}</p></div>
  <button class="b sun" data-a="play" data-id="${esc(id)}">Verder</button></div></div>`;

const gameRow = g => `<button class="row who" data-a="start" data-id="${esc(g.id)}"><span class="g">${esc(g.name)}</span>
  <span aria-hidden="true">›</span></button>`;
