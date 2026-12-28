/* De speltypes en de puntentelling die voor elk type geldt. */
import { bid, CHINEES_POEPEN } from './bid.js';
import { king, KINGEN } from './kingen.js';
import { points, tap } from './simple.js';
import { wiez, WIEZEN } from './wiezen.js';

/**
 * Elk speltype heeft:
 *   label, hint          tekst op het scherm
 *   custom               mag je er zelf een spel mee maken?
 *   seats                toegelaten aantal spelers (zonder: vanaf 2)
 *   alwaysPoints         eenheid is altijd punten en de meeste wint
 *   score(s, r, p)       punten van speler p in ronde r
 *   newRound(s)          een lege ronde
 *   isComplete(s, c)     mag de lopende ronde c bewaard worden?
 *   isFinished(s)        zijn alle rondes gespeeld? (optioneel)
 *   hasEnoughCards(g, n) zijn er kaarten genoeg voor n spelers? (optioneel)
 *   roundTag(r)          afkorting bij de ronde in het scoreblad (optioneel)
 * Wat elk type op het scherm toont, staat in src/ui/games/.
 */
export const TYPES = { bid, points, tap, wiez, king };
export const BUILTIN = { cp: CHINEES_POEPEN, wz: WIEZEN, kg: KINGEN };

export const typeOf = game => TYPES[game.type] ?? tap;

export const roundScore = (s, r, p) => typeOf(s.game).score(s, r, p);
export const newRound = s => typeOf(s.game).newRound(s);
export const isFinished = s => !!typeOf(s.game).isFinished?.(s);

const total = (s, p) => s.rounds.reduce((n, r) => n + roundScore(s, r, p), 0);

/** Alle spelers met hun totaal, de winnaar eerst. */
export const ranking = s =>
  s.players.map(p => ({ p, n: total(s, p) })).sort((a, b) => (s.game.high ? b.n - a.n : a.n - b.n));

export function winners(s, ranked = ranking(s)) {
  return ranked.filter(x => x.n === ranked[0].n).map(x => x.p);
}

export const seatsFit = (type, n) => (type.seats ? type.seats.includes(n) : n >= 2);
