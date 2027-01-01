/* Waar het open scherm zijn gegevens haalt en bewaart: de gedeelde scores, of bij Games (view.temp) enkel dit toestel. */
import { findGame } from '../data/catalog.js';
import { data, put, remove, saveLocally } from '../data/store.js';
import { putTemporary, removeTemporary, temporary } from '../data/temporary.js';
import { ui } from './state.js';

const shared = { data, put, remove, saveLocally, games: () => data.games };
const games = {
  data: temporary,
  put: putTemporary,
  remove: removeTemporary,
  saveLocally: (collection, id) => putTemporary(collection, id, temporary[collection][id]),
  /* aangepaste regels gelden hier enkel tijdelijk */
  games: () => ({ ...data.games, ...temporary.games }),
};

export const space = () => (ui.view.temp ? games : shared);
export const gameById = id => findGame(id, space().games());
