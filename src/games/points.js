import { isNum } from '../lib/objects.js';

/** Punten die je per spel kan aanpassen (game.v), met de standaardwaarden voor wat niet is ingevuld. */
export const pointsWithDefaults = defaults => (game, k) => (isNum(game.v?.[k]) ? game.v[k] : defaults[k]);
