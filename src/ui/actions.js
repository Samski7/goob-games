/* Wat er gebeurt bij een tik op een knop met data-a. d = de data-attributen van de knop. */
import { COLORS } from '../config.js';
import { sessionEntries } from '../data/catalog.js';
import { canon, nameOf, updatePlayer } from '../data/players.js';
import { temporary } from '../data/temporary.js';
import { BID_DEFAULTS, bidsMatch, canTurn, cardLimit, maxCards, turnPlan } from '../games/bid.js';
import { isFinished, newRound, typeOf } from '../games/index.js';
import { CONTRACTS } from '../games/wiezen.js';
import { $ } from '../lib/dom.js';
import { plural } from '../lib/format.js';
import { clamp, clone, isObject, uid } from '../lib/objects.js';
import { saveBackup } from './backup.js';
import { errorBox } from './components.js';
import { currentRound, currentSession, finishedRound } from './current-round.js';
import { ask } from './dialog.js';
import { markSeen } from './live.js';
import { go, previousView } from './navigation.js';
import { draw, drawFromTop } from './render.js';
import { PAGE_SIZE } from './screens/history.js';
import { gameById, space } from './space.js';
import { ui } from './state.js';

/** Past de lopende ronde aan. Een ronde die je verbetert, wordt pas bij Opslaan bewaard. */
function changeRound(change) {
  const s = currentSession();
  if (!s || s.done) return draw();
  change(currentRound(s), s);
  if (!ui.view.edit) space().put('sessions', ui.view.id, s);
  draw();
}

function beginSession(game, players) {
  const id = uid(), rules = clone(game);
  delete rules.u;
  markSeen(id);
  space().put('sessions', id, {
    gid: game.id,
    game: rules,
    players: [...players],
    names: Object.fromEntries(players.map(p => [p, nameOf(p)])),
    rounds: [],
    live: {},
    start: Date.now(),
    done: false,
  });
  go('play', { id }, { replace: true });
}

/** Aantal kaarten in het boek; scope zie deckField in games/bid.js. */
export function setDeck(scope, cards) {
  if (scope === 'game') {
    const game = gameById(ui.view.id);
    if (!game) return;
    const { id, ...rules } = game;
    space().put('games', id, { ...rules, deck: cards });
  } else {
    const s = currentSession();
    if (!s || s.done || s.rounds.length) return draw();
    s.game.deck = cards;
    const c = currentRound(s);
    if (c.cards > maxCards(s)) c.cards = maxCards(s);
    space().put('sessions', ui.view.id, s);
  }
  draw();
}

/* ---------- schermen ---------- */
const navigationActions = {
  tab: d => go(d.k),
  home: () => go('home'),
  games: () => go('games', { temp: true }),
  leavegames: () => go('home', { temp: false }),
  play: d => go('play', { id: d.id }),
  show: d => go('done', { id: d.id }),
  player: d => go('player', { id: d.id }),
  toplayers: () => go('players'),
  history: () => go('history'),
  /* ligt het klassement niet onder de historiek, dan komt het in de plaats */
  torank: () => go('rank', {}, { replace: true }),
  tabhist() {
    const previous = previousView();
    if (previous?.name === 'player') go('player', { id: previous.id });
    else go('history');
  },
  highlight(d) {
    ui.view.highlight = ui.view.highlight === d.p ? null : d.p;
    draw();
  },
  more() {
    ui.view.limit = (ui.view.limit || PAGE_SIZE) + PAGE_SIZE;
    draw();
  },
  rankby(d) {
    ui.filter.metric = d.k;
    draw();
  },
  rankgame(d) {
    ui.filter.rankGame = d.k;
    draw();
  },
};

/* ---------- een spel kiezen, maken of aanpassen ---------- */
const gameActions = {
  start(d) {
    ui.picked = ui.picked.filter(p => !!ui.view.temp === !!temporary.players[p]);
    const latest = !ui.view.temp && sessionEntries(() => true)[0];
    if (!ui.picked.length && latest) ui.picked = latest[1].players.map(canon);
    go('start', { id: d.id });
  },
  pick(d) {
    ui.picked = ui.picked.includes(d.id) ? ui.picked.filter(p => p !== d.id) : [...ui.picked, d.id];
    draw();
  },
  reseat() {
    ui.picked = [];
    drawFromTop();
  },
  begin: () => beginSession(gameById(ui.view.id), ui.picked),
  again() {
    const s = currentSession();
    beginSession(gameById(s.gid) || s.game, s.players);
  },
  newgame() {
    ui.draft = {
      name: '', type: 'points', unit: 'punten', high: true, each: 1, ...BID_DEFAULTS,
      color: COLORS[Object.keys(space().games()).length % COLORS.length],
    };
    go('edit');
  },
  editgame(d) {
    ui.draft = clone(gameById(d.id));
    go('edit', { id: d.id });
  },
  editback() {
    if (ui.view.id) go('start', { id: ui.view.id });
    else go('home');
  },
  async delgame() {
    const { id } = ui.view;
    if (!await ask(`${space().data.games[id].name} verwijderen?${ui.view.temp ? '' : ' Scores blijven bewaard.'}`, 'Verwijderen')) return;
    space().remove('games', id);
    go('home');
  },
};

/* ---------- een ronde invullen ---------- */
const bidActions = {
  cards: d => changeRound((c, s) => {
    c.cards = clamp(c.cards + +d.d, 1, cardLimit(s.game, s.players.length));
    for (const p in c.bids) if (c.bids[p] > c.cards) delete c.bids[p];
    c.tricks = {};
  }),
  async turn() {
    const { id } = ui.view, session = () => space().data.sessions[id], plan = () => turnPlan(session(), currentRound(session()));
    const allowed = () =>
      ui.view.name === 'play' && ui.view.id === id && !ui.view.edit &&
      session() && !session().done && canTurn(session(), currentRound(session()));
    if (!allowed()) return;
    const rounds = session().rounds.length, { now, cards } = plan();
    if (!await ask(`Nu al dalen? ${now ? 'Deze' : 'De volgende'} ronde heeft dan ${plural(cards, 'kaart', 'kaarten')}.`, 'Dalen')) return;
    /* even wachten, zodat een dubbele tik niet meteen de tweede vraag beantwoordt */
    await new Promise(resolve => setTimeout(resolve, 300));
    if (!await ask('Zeker? Dit kan niet terug.', 'Ja, dalen')) return;
    if (!allowed() || session().rounds.length !== rounds) return draw();
    session().down = plan().at;
    space().put('sessions', id, session());
    draw();
  },
  bid: d => changeRound(c => { c.bids[d.p] = +d.n; }),
  trick: d => changeRound(c => { c.tricks[d.p] = +d.n; }),
  tricks() {
    changeRound((c, s) => { if (!bidsMatch(s, c)) c.phase = 'tricks'; });
    scrollTo(0, 0);
  },
  tobid: () => changeRound(c => { c.phase = 'bid'; }),
};

const wiezActions = {
  wiezContract: d => changeRound(c => {
    c.c = d.k;
    c.ok = {};
    const contract = CONTRACTS[d.k];
    if (!contract.multi && Object.keys(c.who).length > contract.players) c.who = {};
  }),
  wiezPlayer: d => changeRound(c => {
    if (c.who[d.p]) {
      delete c.who[d.p];
      delete c.ok[d.p];
      return;
    }
    const contract = CONTRACTS[c.c];
    if (contract && !contract.multi) {
      if (contract.players === 1) c.who = {};
      else if (Object.keys(c.who).length >= contract.players) return;
    }
    c.who[d.p] = 1;
  }),
  wiezOut: d => changeRound(c => {
    c.out = d.p;
    delete c.who[d.p];
    delete c.ok[d.p];
  }),
  wiezTricks: d => changeRound(c => { c.t = +d.n; }),
  wiezMade: d => changeRound(c => { c.ok[d.p] = d.n === '1'; }),
};

const otherRoundActions = {
  kingDeal: d => changeRound(c => {
    if (c.k === d.k) return;
    c.k = d.k;
    c.n = {};
  }),
  kingCount: d => changeRound(c => { c.n[d.p] = +d.n; }),
  tapPlayer: d => changeRound(c => { c.tap[d.p] = !c.tap[d.p]; }),
  negate: d => changeRound(c => { c.pts[d.p] = -(+c.pts[d.p] || 0) || ''; }),
};

/* ---------- rondes en spellen bewaren ---------- */
const sessionActions = {
  save() {
    const s = currentSession();
    if (!s || s.done) return draw();
    const c = currentRound(s);
    if (!typeOf(s.game).isComplete(s, c)) {
      if (s.game.type !== 'points') return draw();
      $('#rerr').innerHTML = errorBox('Vul een score in.');
      return;
    }
    const round = finishedRound(c);
    if (ui.view.edit) {
      s.rounds[c.idx] = round;
      ui.view.edit = null;
    } else {
      s.rounds.push(round);
      s.live = {};
    }
    space().put('sessions', ui.view.id, s);
    drawFromTop();
  },
  editround(d) {
    const s = currentSession(), round = { ...clone(s.rounds[d.i]), idx: +d.i };
    for (const [k, empty] of Object.entries(newRound(s))) if (isObject(empty)) round[k] ??= {};
    if (s.game.type === 'bid') round.phase = 'tricks';
    ui.view.edit = round;
    drawFromTop();
  },
  canceledit() {
    ui.view.edit = null;
    draw();
  },
  async finish() {
    const { id } = ui.view, s = space().data.sessions[id];
    const question = isFinished(s) ? 'Spel afronden?' : 'Spel afronden? De huidige ronde telt niet mee.';
    if (!await ask(question + (ui.view.temp ? ' Daarna wordt alles gewist.' : ''), 'Afronden')) return;
    Object.assign(s, { done: true, fin: !ui.view.temp, end: Date.now(), live: {} });
    space().put('sessions', id, s);
    go('done', { id }, { replace: true });
  },
  reopen() {
    const { id } = ui.view, s = space().data.sessions[id];
    Object.assign(s, { done: false, fin: !ui.view.temp });
    space().put('sessions', id, s);
    go('play', { id }, { replace: true });
  },
  async delsess() {
    /* een spel dat ooit afgerond is (fin), kan niemand nog weggooien */
    const { id } = ui.view, removable = () => space().data.sessions[id] && !space().data.sessions[id].fin;
    if (!removable() || space().data.sessions[id].done) return;
    if (!await ask('Spel weggooien? Alle rondes zijn dan weg.', 'Weggooien') || !removable()) return;
    space().remove('sessions', id);
    go('home');
  },
};

export const actions = {
  ...navigationActions,
  ...gameActions,
  ...bidActions,
  ...wiezActions,
  ...otherRoundActions,
  ...sessionActions,
  async delplayer(d) {
    if (!await ask(`${nameOf(d.id)} weghalen? Scores blijven bewaard.`, 'Weghalen')) return;
    updatePlayer(canon(d.id), p => { p.off = true; });
    go('players');
  },
  backup: saveBackup,
};
