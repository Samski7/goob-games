import { sessionEntries } from '../../data/catalog.js';
import { canon, nameOf, people, playedIn } from '../../data/players.js';
import { mostFrequent, stats } from '../../data/stats.js';
import { esc } from '../../lib/dom.js';
import { num, signClass, signed } from '../../lib/format.js';
import { byName } from '../../lib/objects.js';
import { addPlayerForm, avatar, infoRow, messageCard, sessionList, topBar } from '../components.js';
import { ui } from '../state.js';

export function players() {
  const everyone = people().sort((a, b) => b.won - a.won || byName(a, b));
  return topBar('Spelers') + `<div class="card">${addPlayerForm}<p class="soft" id="perr" role="alert"></p>
    ${everyone.map(playerRow).join('') || '<p>Nog geen spelers.</p>'}</div>`;
}

const playerRow = x => `<button class="row who" data-a="player" data-id="${esc(x.id)}">${avatar(x.id)}
  <span class="g"><b>${esc(x.name)}</b><br><span class="soft">${x.played ? `${x.won} van ${x.played} gewonnen` : 'Nog niet gespeeld'}</span></span>
  <span aria-hidden="true">›</span></button>`;

export function player() {
  const id = canon(ui.view.id), person = people().find(x => x.id === id);
  if (!person) return players();
  const entries = sessionEntries(s => s.done && s.rounds.length && playedIn(s, id));
  const own = stats(entries.map(([, s]) => s))[id];
  return topBar(person.name, 'toplayers') +
    (own ? `${statistics(own)}<h2>Laatste spellen</h2>${sessionList(entries.slice(0, 10))}` : messageCard('Nog geen spellen.')) +
    `<div class="card"><h2>Naam</h2>
      <form class="row" data-f="rename"><input id="rname" class="g" maxlength="20" value="${esc(person.name)}" aria-label="Naam" autocomplete="off"><button class="b">Bewaar</button></form>
      <p class="soft">Dubbele speler? Geef beide dezelfde naam.</p><div id="rerr"></div>
      <button class="b lite" data-a="delplayer" data-id="${esc(id)}">Speler weghalen</button></div>`;
}

const percent = (n, total) => `${Math.round((n / total) * 100)}%`;

function statistics(own) {
  const games = Object.entries(own.games).sort((a, b) => b[1].played - a[1].played);
  const beat = mostFrequent(own.beat), lostTo = mostFrequent(own.lostTo);
  return `<div class="stand"><div><span>Gespeeld</span><b>${own.played}</b></div>
      <div class="first"><span>Gewonnen</span><b>${own.won}</b></div>
      <div><span>Winst</span><b>${percent(own.won, own.played)}</b></div></div>
    <div class="card"><h2>Per spel</h2>${games.map(([name, g]) => `<div class="bar"><span>${esc(name)}</span>
      <div><i style="width:${(g.won / g.played) * 60}%"></i><b>${g.won} van ${g.played}</b></div></div>`).join('')}</div>
    ${own.bids ? `<div class="card"><h2>Voorspellen</h2>${infoRow('Juist', percent(own.right, own.bids))}
      ${infoRow('Te veel gezegd', own.over)}${infoRow('Te weinig gezegd', own.under)}
      ${infoRow('Beste score', num(own.bestGame), signClass(own.bestGame))}
      ${own.worstRound < 0 ? infoRow('Slechtste ronde', signed(own.worstRound), 'down') : ''}</div>` : ''}
    ${beat || lostTo ? `<div class="card"><h2>Tegen de anderen</h2>
      ${beat ? infoRow(`Wint vaakst van ${esc(nameOf(beat[0]))}`, `${beat[1]}×`) : ''}
      ${lostTo ? infoRow(`Verliest vaakst van ${esc(nameOf(lostTo[0]))}`, `${lostTo[1]}×`) : ''}</div>` : ''}`;
}
