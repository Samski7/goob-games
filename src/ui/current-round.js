import { newRound } from '../games/index.js';
import { clone, isObject } from '../lib/objects.js';
import { space } from './space.js';
import { ui } from './state.js';

export const currentSession = () => space().data.sessions[ui.view.id];

/**
 * De ronde die nu wordt ingevuld.
 * Elke ronde heeft een eigen vak, zodat een late tik van een andere gsm nooit in de volgende ronde belandt.
 * Fase en kaarten komen als standaardwaarde mee zonder verstuurd te worden: anders zet een trage gsm de fase terug.
 */
export function currentRound(s) {
  if (ui.view.edit) return ui.view.edit;
  const round = (s.live['r' + s.rounds.length] ??= {}), defaults = newRound(s);
  for (const k in defaults) {
    if (!isObject(defaults[k])) continue;
    round[k] ??= {};
    delete defaults[k];
  }
  return Object.setPrototypeOf(round, defaults);
}

/** De ingevulde ronde zoals ze bewaard wordt, met de standaardwaarden erbij (for...in neemt die mee). */
export function finishedRound(c) {
  const round = {};
  for (const k in c) if (k !== 'idx' && k !== 'phase') round[k] = c[k];
  return clone(round);
}
