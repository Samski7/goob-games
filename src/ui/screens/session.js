/* Een spel: tijdens het spelen en als het afgerond is. */
import { nameOf } from '../../data/players.js';
import { isFinished, ranking, winners } from '../../games/index.js';
import { esc } from '../../lib/dom.js';
import { day, joinNames, num, plural, signClass } from '../../lib/format.js';
import { chartCard } from '../chart.js';
import { avatar, topBar } from '../components.js';
import { currentRound, currentSession } from '../current-round.js';
import { roundEntry } from '../games/index.js';
import { scoresheet } from '../scoresheet.js';
import { ui } from '../state.js';
import { games } from './games.js';
import { history } from './history.js';
import { home } from './home.js';

export function play() {
  const s = currentSession();
  if (!s) return ui.view.temp ? games() : home();
  if (s.done) return done();
  const c = currentRound(s), editing = c.idx != null, no = (editing ? c.idx : s.rounds.length) + 1;
  const ranked = ranking(s), { target, unit, name } = s.game;
  const targetReached = !editing && target && ranked.some(x => x.n >= target);

  const standings = ranked.map(x => `<div class="${s.rounds.length && x.n === ranked[0].n ? 'first' : ''}">
    <span>${esc(nameOf(x.p, s))}</span><b>${num(x.n)}</b></div>`);
  const round = !editing && isFinished(s)
    ? '<div class="card"><h2>Alle rondes gespeeld!</h2><button class="b sun wide" data-a="finish">Afronden</button></div>'
    : `<section class="card"><div class="row"><h2 class="g">Ronde ${no}${editing ? ' verbeteren' : ''}</h2>
        ${editing ? '<button class="b lite" data-a="canceledit">Annuleren</button>' : ''}</div>${roundEntry(s, c, no)}</section>`;

  return topBar(name, 'home', `<button class="b line" data-a="finish" ${s.rounds.length ? '' : 'disabled hidden'}>Afronden</button>`) +
    `<div class="stand">${standings.join('')}</div>
    ${targetReached ? `<div class="card"><div class="row"><p class="g"><b>${target} ${esc(unit)} bereikt!</b></p>
      <button class="b sun" data-a="finish">Afronden</button></div></div>` : ''}
    ${round}${chartCard(s)}${scoresheet(s, true)}
    ${s.fin ? '' : '<div class="wrap"><button class="b line" data-a="delsess">Spel weggooien</button></div>'}`;
}

export function done() {
  const s = currentSession();
  if (!s) return ui.view.temp ? games() : history();
  const ranked = ranking(s), won = winners(s).map(p => nameOf(p, s));
  const place = x => `<div class="row"><b style="width:1.6em">${ranked.findIndex(y => y.n === x.n) + 1}.</b>${avatar(x.p, s)}
    <span class="g">${esc(nameOf(x.p, s))}</span><b class="${signClass(x.n)}">${num(x.n)}</b></div>`;
  return topBar(s.game.name, ui.view.temp ? 'home' : 'tabhist') +
    `<div class="card podium"><h1>${esc(joinNames(won))} ${won.length > 1 ? 'winnen' : 'wint'}!</h1>
      <p>${num(ranked[0].n)} ${esc(s.game.unit)} na ${plural(s.rounds.length, 'ronde', 'rondes')}, ${day(s.start)}</p></div>
    <div class="card">${ranked.map(place).join('')}</div>
    <button class="b sun wide" data-a="again">Nog eens</button>${chartCard(s)}${scoresheet(s)}
    <div class="wrap"><button class="b line" data-a="reopen">Verbeteren</button></div>
    ${ui.view.temp ? '<p class="note">Verlaat je dit scherm, dan is dit spel weg.</p>' : ''}`;
}
