import { OWN_SITE } from '../../config.js';
import { sessionEntries } from '../../data/catalog.js';
import { people, playedIn } from '../../data/players.js';
import { byName } from '../../lib/objects.js';
import { messageCard, option, sessionList, topBar } from '../components.js';
import { ui } from '../state.js';

export const PAGE_SIZE = 60;

export function history() {
  return topBar('Historiek', 'torank') + playedSessions() + (OWN_SITE ? backupCard : '');
}

function playedSessions() {
  const all = sessionEntries(s => s.done);
  if (!all.length) return messageCard('Nog geen spellen.');
  const names = [...new Set(all.map(([, s]) => s.game.name))].sort();
  const players = people().filter(x => x.played).sort(byName);

  const { filter } = ui, limit = ui.view.limit || PAGE_SIZE;
  if (!players.some(x => x.id === filter.who)) filter.who = '';
  if (!names.includes(filter.game)) filter.game = '';
  const found = all.filter(([, s]) =>
    (!filter.who || playedIn(s, filter.who)) && (!filter.game || s.game.name === filter.game));

  return `<div class="two">
      <label>Speler<select id="w_who" data-w="who">${option('', 'Iedereen', filter.who)}${players.map(x => option(x.id, x.name, filter.who)).join('')}</select></label>
      <label>Spel<select id="w_game" data-w="game">${option('', 'Alle spellen', filter.game)}${names.map(n => option(n, n, filter.game)).join('')}</select></label></div>
    ${found.length ? sessionList(found.slice(0, limit)) : messageCard('Niets gevonden.')}
    ${found.length > limit ? '<button class="b line" data-a="more">Meer tonen</button>' : ''}`;
}

const backupCard = `<div class="card"><h2>Reservekopie</h2><div class="wrap">
  <button class="b" data-a="backup">Bewaren</button>
  <label class="b lite filebtn">Terugzetten<input type="file" id="bfile" accept=".json,application/json"></label></div>
  <div id="bmsg" role="status"></div></div>`;
