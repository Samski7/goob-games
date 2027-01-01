/* Regels van een spel aanpassen of een nieuw spel maken. Wat je invult, staat in ui.draft. */
import { BUILTIN, typeOf, TYPES } from '../../games/index.js';
import { data } from '../../data/store.js';
import { esc } from '../../lib/dom.js';
import { topBar } from '../components.js';
import { numberField, selectField } from '../fields.js';
import { settingsFields } from '../games/index.js';
import { ui } from '../state.js';

const CUSTOM_TYPES = Object.fromEntries(Object.entries(TYPES).filter(([, t]) => t.custom).map(([k, t]) => [k, t.label]));

export function edit() {
  const g = ui.draft, { id } = ui.view, builtin = BUILTIN[id];
  /* vanuit Games blijft een gedeeld spel staan */
  const removable = id && !builtin && !(ui.view.temp && data.games[id]);
  return topBar(id ? 'Regels' : 'Nieuw spel', 'editback') + `<form class="card" data-f="savegame">
      <label>Naam<input id="g_name" data-k="name" maxlength="30" value="${esc(g.name)}" placeholder="Pesten, bierpong…" autocomplete="off"></label>
      ${builtin ? '' : `${selectField(g, 'type', 'Score', CUSTOM_TYPES)}<p class="soft">${typeOf(g).hint}</p>`}
      ${settingsFields(g)}
      ${numberField(g, 'target', 'Stopt bij score (0 = nooit)')}
      <p class="soft down" id="gerr" role="alert"></p><button class="b sun wide">Bewaren</button>
      ${removable ? '<button type="button" class="b lite" data-a="delgame">Spel verwijderen</button>' : ''}</form>
    <p class="note">Geldt vanaf het volgende spel.</p>`;
}
