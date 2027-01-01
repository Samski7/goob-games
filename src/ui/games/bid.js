import { nameOf } from '../../data/players.js';
import { allFilled, bannedBid, bid as rules, bidScore, bidsMatch, canTurn, cardLimit, DECK, falling, highestRound, maxCards, turnOrder } from '../../games/bid.js';
import { esc } from '../../lib/dom.js';
import { joinNames, plural, signed } from '../../lib/format.js';
import { sum } from '../../lib/objects.js';
import { avatar, errorBox, infoRow, numberChips, on, saveButton, scoreBadge } from '../components.js';
import { numberField, selectField, twoColumns } from '../fields.js';

const MAX_CHIPS = 7;

/** Tot 7 een knop per getal, daarboven min en plus. */
function numberInput(action, p, max, value, { said, banned } = {}) {
  if (max <= MAX_CHIPS) return numberChips(action, max, value, { player: p, said, banned });
  const start = said ?? 0, less = Math.max(0, (value ?? start + 1) - 1), more = Math.min(max, (value ?? start - 1) + 1);
  return `<div class="step">
    <button data-a="${action}" data-p="${esc(p)}" data-n="${less}" aria-label="Minder">−</button><b>${value ?? '?'}</b>
    <button data-a="${action}" data-p="${esc(p)}" data-n="${more}" aria-label="Meer">+</button></div>`;
}

const signedPer = (n, extra, per) => signed(n) + (extra ? `, ${signed(extra)} per ${per}` : '');

export const bid = {
  entry: (s, c, no) => (c.phase === 'bid' ? biddingPhase(s, c, no) : tricksPhase(s, c, no)),
  rules(g) {
    const steps = g.deal === 'one'
      ? '<li>Elke ronde 1 kaart.</li>'
      : `<li>Ronde 1: 1 kaart, niet kijken.</li>
         <li>Elke ronde 1 kaart meer${g.deal === 'updown' ? ' tot het maximum, dan terug naar 1' : ''}.</li>`;
    return `<ul>${steps}<li>Zeg hoeveel slagen je haalt.</li>
      ${g.hook === false ? '' : '<li>De slagen mogen nooit uitkomen: bij 3 kaarten samen geen 3 zeggen.</li>'}</ul>
      ${infoRow('Juist', signedPer(g.ok, g.okPer, 'slag'), 'up')}
      ${infoRow('Fout', signedPer(-g.bad, -g.badPer, 'slag ernaast'), 'down')}`;
  },
  settings: g => `<h3>Juist</h3>${twoColumns(numberField(g, 'ok', 'Punten erbij'), numberField(g, 'okPer', 'Per slag extra'))}
    <h3>Fout</h3>${twoColumns(numberField(g, 'bad', 'Punten eraf'), numberField(g, 'badPer', 'Per slag ernaast extra'))}
    ${selectField(g, 'deal', 'Kaarten per ronde', { updown: 'Omhoog en terug naar 1', up: 'Telkens 1 meer', one: 'Altijd 1' })}
    ${twoColumns(numberField(g, 'deck', 'Kaarten in boek', DECK.min), numberField(g, 'max', 'Hoogste ronde (0 = max.)'))}
    ${selectField(g, 'hook', 'Mogen de slagen uitkomen?', { true: 'Nee', false: 'Ja' })}`,
  setup: (g, players) => seating(players) + deckField(g.deck, 'game') + (players.length > 1 ? roundsInfo(g, players.length) : ''),
};

/* ---------- zitvolgorde ---------- */
const roleOf = (p, order) => (p === order.at(-1) ? 'deelt' : p === order[0] ? 'begint' : '');

/** De aangetikte spelers, met wie in ronde 1 begint en deelt. */
function seating(players) {
  if (!players.length) return '<p class="soft">Tik eerst de deler aan, dan de tafel rond.</p>';
  const order = turnOrder(players, 1);
  return `<div class="row"><h3 class="g">Tafelvolgorde</h3><button class="b lite" data-a="reseat">Opnieuw</button></div>
    <div class="pv" style="margin:0">${players.map((p, i) => infoRow(`${i + 1}. ${esc(nameOf(p))}`, roleOf(p, order))).join('')}</div>`;
}

/* ---------- kaarten in het boek ---------- */
/** scope: 'game' bewaart het aantal in het spel, 'session' enkel in dit lopende spel. */
const deckField = (cards, scope) => `<div class="row"><label class="g" for="deckin">Kaarten in boek</label>
  <input id="deckin" class="deckin" type="number" inputmode="numeric" min="${DECK.min}" max="${DECK.max}" value="${cards || DECK.standard}" data-deck="${scope}" aria-describedby="deckerr"></div>
  <p class="err-t" id="deckerr" role="alert"></p>`;

function cardLimitText(game, playerCount) {
  const limit = cardLimit(game, playerCount);
  return `Max. ${plural(limit, 'kaart', 'kaarten')} per speler (${playerCount} × ${limit} + 1 troef).`;
}

function roundsInfo(g, count) {
  if (!rules.hasEnoughCards(g, count)) return errorBox(`Te weinig kaarten voor ${count} spelers.`);
  const rounds = g.deal === 'updown' ? ` ${plural(2 * highestRound(g, count) - 1, 'ronde', 'rondes')}.` : '';
  return `<p class="info">${cardLimitText(g, count)}${rounds}</p>`;
}

/* ---------- fase 1: zeggen ---------- */
function biddingPhase(s, c, no) {
  const P = turnOrder(s.players, no), dealer = P.at(-1);
  const filled = allFilled(s, c.bids), match = bidsMatch(s, c), banned = bannedBid(s, c), total = sum(c.bids);
  const isNew = c.idx == null, previous = isNew && s.rounds.at(-1)?.cards;

  const player = p => {
    const tag = roleOf(p, P), no = banned?.player === p ? banned.n : undefined;
    return `<div class="pl"><div class="row">${avatar(p, s)}<b class="g">${esc(nameOf(p, s))}</b>${tag ? `<span class="tag">${tag}</span>` : ''}</div>
      ${no == null ? '' : `<p class="info">${esc(nameOf(p, s))} mag geen <b>${no}</b> zeggen.</p>`}
      ${numberInput('bid', p, c.cards, c.bids[p], { banned: no })}</div>`;
  };

  let summary = '', button = `Nog ${plural(P.filter(p => c.bids[p] == null).length, 'speler', 'spelers')}`;
  if (match) {
    summary = errorBox(`Samen ${total} bij ${plural(c.cards, 'kaart', 'kaarten')}. ${nameOf(dealer, s)} kiest een ander getal.`, 'Mag niet uitkomen.');
    button = 'Pas een getal aan';
  } else if (filled) {
    summary = `<p class="soft">Samen gezegd: ${total} van ${c.cards}</p>`;
    button = 'Spelen';
  }

  return `${cardsRow(s, c)}
    ${isNew && !s.rounds.length ? `${deckField(s.game.deck, 'session')}<p class="info">${cardLimitText(s.game, P.length)}</p>` : ''}
    ${s.game.deal === 'up' && previous && previous >= maxCards(s) ? '<p class="info">Hoogste ronde gespeeld. Rond af of speel verder.</p>' : ''}
    <h3>Hoeveel slagen zeg je?</h3>
    ${P.map(player).join('')}
    ${summary}
    <button class="b sun wide" data-a="tricks" ${filled && !match ? '' : 'disabled'}>${button}</button>`;
}

/** Het aantal kaarten: vast bij omhoog en omlaag, anders zelf te kiezen. */
function cardsRow(s, c) {
  const label = `<span class="g">Kaarten${c.cards === 1 ? '<br><span class="soft">Niet kijken</span>' : ''}</span>`;
  if (s.game.deal === 'updown' && c.idx == null) {
    const direction = c.cards >= maxCards(s) ? 'hoogste' : falling(s) ? 'omlaag' : 'omhoog';
    return `<div class="row">${label}${canTurn(s, c) ? '<button class="mini" data-a="turn">Nu al dalen</button>' : ''}
      <span class="soft">${direction}</span><b class="big">${c.cards}</b></div>`;
  }
  const atLimit = c.cards >= Math.max(1, cardLimit(s.game, s.players.length));
  return `<div class="row">${label}<div class="step">
      <button data-a="cards" data-d="-1" aria-label="Kaart minder" ${c.cards < 2 ? 'disabled' : ''}>−</button><b>${c.cards}</b>
      <button data-a="cards" data-d="1" aria-label="Kaart meer" ${atLimit ? 'disabled' : ''}>+</button></div></div>
    ${atLimit ? `<p class="info">${cardLimitText(s.game, s.players.length)}</p>` : ''}`;
}

/* ---------- fase 2: halen ---------- */
function tricksPhase(s, c, no) {
  const left = c.cards - sum(c.tricks), match = bidsMatch(s, c), ready = rules.isComplete(s, c);
  const problem = match
    ? `Samen ${sum(c.bids)} gezegd bij ${plural(c.cards, 'kaart', 'kaarten')}. Dat mag niet uitkomen, ga terug.`
    : tricksProblem(s, c);

  const player = p => {
    const said = c.bids[p], made = c.tricks[p], n = made == null ? null : bidScore(s.game, said, made);
    return `<div class="pl ${left < 0 && made > 0 ? 'wrong' : ''}"><div class="row">${avatar(p, s)}
      <span class="g"><b>${esc(nameOf(p, s))}</b><br><span class="soft">zei ${said}</span></span>
      ${n == null ? '' : scoreBadge(n)}
      <button class="hit ${on(made === said)}" data-a="trick" data-p="${esc(p)}" data-n="${said}">Gehaald</button></div>
      ${numberInput('trick', p, c.cards, made, { said })}</div>`;
  };

  const button = ready ? 'Opslaan'
    : match ? 'Ga terug en pas aan'
    : left > 0 ? `Nog ${plural(left, 'slag', 'slagen')}`
    : left < 0 ? `${plural(-left, 'slag', 'slagen')} te veel`
    : 'Vul iedereen in';

  return `<h3>Hoeveel slagen gehaald?</h3>
    ${turnOrder(s.players, no).map(player).join('')}
    ${problem ? errorBox(problem) : ''}${saveButton(ready, button)}
    <button class="b lite" data-a="tobid">Terug</button>`;
}

function tricksProblem(s, c) {
  const total = sum(c.tricks);
  if (total > c.cards) {
    const takers = joinNames(s.players.filter(p => c.tricks[p] > 0).map(p => nameOf(p, s)));
    return c.cards === 1 ? `Er is maar 1 slag. Nu bij ${takers}.` : `${total} slagen ingevuld, er zijn er ${c.cards}.`;
  }
  if (total < c.cards && allFilled(s, c.tricks)) {
    return c.cards === 1 ? 'Iemand moet de slag hebben.' : `Nog ${plural(c.cards - total, 'slag', 'slagen')} te weinig.`;
  }
  return '';
}
