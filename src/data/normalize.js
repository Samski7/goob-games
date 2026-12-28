/* Vult ontbrekende of foute delen van documenten aan en zet spellen uit de eerste versie om. */
import { TYPES } from '../games/index.js';
import { CONTRACTS } from '../games/wiezen.js';
import { DEALS } from '../games/kingen.js';
import { isNum, isObject } from '../lib/objects.js';

const isColor = c => /^#[0-9a-f]{6}$/i.test(c);
const text = (value, fallback, max) => String(value || fallback).slice(0, max);

const NUMBER_RULES = ['ok', 'okPer', 'bad', 'badPer', 'deck', 'max', 'target', 'each'];

function normalizeGame(g) {
  for (const k of NUMBER_RULES) if (k in g && !isNum(g[k])) g[k] = +g[k] || 0;
  if ('v' in g) {
    if (!isObject(g.v)) g.v = {};
    for (const k in g.v) if (!isNum(g.v[k])) g.v[k] = Math.max(0, +g.v[k] || 0);
  }
  if ('type' in g && !TYPES[g.type]) g.type = 'points';
  g.name = text(g.name, 'Spel', 40);
  g.unit = text(g.unit, 'punten', 20);
  if (!isColor(g.color)) g.color = '#b3122d';
  return g;
}

function normalizeRound(r) {
  if (!isObject(r)) return { bids: {}, tricks: {}, pts: {}, tap: {} };
  if ('cards' in r && !isNum(r.cards)) r.cards = 1;
  if ('c' in r && !CONTRACTS[r.c]) delete r.c;
  if ('k' in r && !DEALS[r.k]) delete r.k;
  if ('t' in r && !isNum(r.t)) delete r.t;
  if ('out' in r && typeof r.out !== 'string') delete r.out;
  for (const k of ['who', 'ok', 'tap']) if (k in r && !isObject(r[k])) r[k] = {};
  for (const k of ['bids', 'tricks', 'pts', 'n']) {
    if (!(k in r)) continue;
    if (!isObject(r[k])) r[k] = {};
    for (const p in r[k]) {
      const cleared = k === 'pts' && r[k][p] === '';
      if (!isNum(r[k][p]) && !cleared) delete r[k][p];
    }
  }
  return r;
}

function normalizePlayer(p) {
  p.name = text(p.name, 'Iemand', 40);
  if (!isColor(p.color)) p.color = '#74545b';
  return p;
}

function normalizeSession(s) {
  if (!isObject(s.game)) s.game = { type: 'points', high: true };
  normalizeGame(s.game);
  if (!isNum(s.start)) s.start = Date.now();
  if ('down' in s && !isNum(s.down)) delete s.down;
  if (!Array.isArray(s.players) || !s.players.length) s.players = ['x'];
  if (!Array.isArray(s.rounds)) s.rounds = [];
  if (!isObject(s.live)) s.live = {};
  s.names ??= {};
  s.rounds = s.rounds.map(normalizeRound);
  for (const k in s.live) s.live[k] = normalizeRound(s.live[k]);
  if (s.cur) {
    /* eerste versie: de lopende ronde stond in 'cur' */
    if (s.cur.idx == null && !s.done) s.live['r' + s.rounds.length] ??= s.cur;
    delete s.cur;
    delete s.stash;
  }
  return s;
}

const NORMALIZERS = { players: normalizePlayer, games: normalizeGame, sessions: normalizeSession };
export const normalize = (collection, doc) => NORMALIZERS[collection](doc);
