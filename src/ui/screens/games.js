/* Games: dezelfde spellen, rustiger en zonder sporen. Zie data/temporary.js. */
import { allGames } from '../../data/catalog.js';
import { temporary } from '../../data/temporary.js';
import { topBar } from '../components.js';
import { space } from '../space.js';
import { continueCard, gameTile, newGameTile } from './home.js';

export function games() {
  const open = Object.entries(temporary.sessions).filter(([, s]) => !s.done);
  return topBar('Games') + open.map(continueCard).join('') +
    `<div class="games">${allGames(space().games()).map(gameTile).join('')}${newGameTile}</div>
    <p class="note">Enkel op dit toestel. Na het spel wordt alles gewist.</p>
    <button class="b line" data-a="leavegames">Terug naar Goob Games</button>`;
}
