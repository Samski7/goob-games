import { esc } from '../../lib/dom.js';
import { bid } from './bid.js';
import { king } from './kingen.js';
import { points, tap } from './simple.js';
import { wiez } from './wiezen.js';

/**
 * Wat elk speltype op het scherm toont:
 *   entry(s, c, no)    het invulscherm van ronde c
 *   rules(g)           de uitleg
 *   settings(g)        de velden om de regels aan te passen
 *   setup(g, players)  extra keuzes voor de start, players in zitvolgorde (optioneel)
 */
const VIEWS = { bid, points, tap, wiez, king };

export const roundEntry = (s, c, no) => VIEWS[s.game.type].entry(s, c, no);
export const settingsFields = g => VIEWS[g.type].settings(g);
export const setupFields = (g, players) => VIEWS[g.type].setup?.(g, players) ?? '';
export const rulesText = g =>
  VIEWS[g.type].rules(g) + (g.target ? `<p>Stopt bij ${g.target} ${esc(g.unit)}.</p>` : '');
