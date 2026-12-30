import { edit } from './edit.js';
import { history } from './history.js';
import { home } from './home.js';
import { leaderboard } from './leaderboard.js';
import { player, players } from './players.js';
import { done, play } from './session.js';
import { start } from './start.js';

/** Elk scherm geeft HTML terug en leest wat het nodig heeft uit de opslag en uit ui (state.js). */
export const SCREENS = { home, start, edit, play, done, history, rank: leaderboard, players, player };
