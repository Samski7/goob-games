import { allGames, openSessions } from '../../data/catalog.js';
import { nameOf } from '../../data/players.js';
import { statusText } from '../../data/store.js';
import { typeOf } from '../../games/index.js';
import { esc } from '../../lib/dom.js';
import { initial } from '../../lib/format.js';
import { cardsArt, logo } from '../art.js';

export function home() {
  const [featured, ...others] = allGames();
  return `<div class="brand">${logo}<h1>Goob Games</h1><claude-share></claude-share></div>
    ${openSessions().map(continueCard).join('')}
    <button class="hero" data-a="start" data-id="${esc(featured.id)}">${cardsArt}
      <span class="cap"><b>${esc(featured.name)}</b>Voorspel je slagen</span></button>
    <div class="games">${others.map(gameTile).join('')}${newGameTile}</div>
    <button class="b line" data-a="games">Games</button>
    <p class="note" id="sync">${statusText()}</p>`;
}

export const continueCard = ([id, s]) => `<div class="card"><div class="row"><div class="g"><h3>${esc(s.game.name)}</h3>
  <p class="soft">Ronde ${s.rounds.length + 1}: ${esc(s.players.map(p => nameOf(p, s)).join(', '))}</p></div>
  <button class="b sun" data-a="play" data-id="${esc(id)}">Verder</button></div></div>`;

export const gameTile = g => `<button class="game" data-a="start" data-id="${esc(g.id)}">
  <i style="background:${esc(g.color)}">${esc(initial(g.name))}</i>
  <span>${esc(g.name)}<small>${typeOf(g).label}</small></span></button>`;

export const newGameTile = '<button class="game new" data-a="newgame"><i>+</i><span>Nieuw spel</span></button>';
