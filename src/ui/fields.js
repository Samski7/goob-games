/* Velden om de regels van een spel aan te passen: data-k = veld van het spel, data-v = puntenwaarde in game.v. */
import { esc } from '../lib/dom.js';
import { option } from './components.js';

const field = (id, attribute, label, value, min = 0) =>
  `<label>${label}<input id="${id}" type="number" inputmode="numeric" min="${min}" max="999" ${attribute} value="${value}"></label>`;

export const twoColumns = (...fields) => `<div class="two">${fields.join('')}</div>`;

export const numberField = (g, k, label, min) => field(`g_${k}`, `data-k="${k}"`, label, g[k] ?? 0, min);

export const selectField = (g, k, label, options) =>
  `<label>${label}<select id="g_${k}" data-k="${k}">${Object.entries(options).map(([v, t]) => option(v, t, g[k])).join('')}</select></label>`;

/** labels = { waarde: tekst }; pointsOf haalt de huidige waarde op. */
export const pointFields = (pointsOf, g, labels) =>
  twoColumns(...Object.entries(labels).map(([k, label]) => field(`v_${k}`, `data-v="${k}"`, label, pointsOf(g, k))));

export const unitAndWinnerFields = g => `<label>Eenheid<input id="g_unit" data-k="unit" maxlength="14" value="${esc(g.unit)}" placeholder="punten, slokken, levens" autocomplete="off"></label>
  ${selectField(g, 'high', 'Wie wint?', { true: 'De meeste', false: 'De minste' })}`;
