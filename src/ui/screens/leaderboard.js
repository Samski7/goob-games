/* Klassement: scores van verschillende spellen zijn niet te vergelijken, dus 'Alles' bestaat enkel voor gewonnen spellen. */
import { sessionEntries } from '../../data/catalog.js';
import { people } from '../../data/players.js';
import { stats } from '../../data/stats.js';
import { ranking } from '../../games/index.js';
import { esc } from '../../lib/dom.js';
import { num, plural } from '../../lib/format.js';
import { byName, isNum } from '../../lib/objects.js';
import { heart } from '../art.js';
import { avatar, messageCard, on, topBar } from '../components.js';
import { ui } from '../state.js';

const METRICS = { won: 'Gewonnen', best: 'Beste score', average: 'Gemiddelde' };
/** Vanaf zoveel spellen telt een gemiddelde mee. */
const MIN_FOR_AVERAGE = 3;

const heading = topBar('Klassement', '', '<button class="b line" data-a="history">Historiek</button>');

export function leaderboard() {
  const sessions = sessionEntries(s => s.done && s.rounds.length && ranking(s).every(x => isNum(x.n))).map(([, s]) => s);
  if (!sessions.length) return heading + messageCard('Nog geen spellen.');

  const games = playedGames(sessions), names = [...games.keys()];
  const metric = METRICS[ui.filter.metric] ? ui.filter.metric : 'won';
  const game = names.includes(ui.filter.rankGame) ? ui.filter.rankGame : metric === 'won' ? '' : names[0];
  const highWins = metric === 'won' || !!games.get(game).rules.high;
  const entries = rank(sessions, { metric, game, highWins });

  const notes = [];
  if (!highWins) notes.push('De minste wint.');
  if (metric === 'average') notes.push(`Telt vanaf ${MIN_FOR_AVERAGE} spellen.`);
  const nobody = metric === 'average' ? `Nog niemand speelde dit ${MIN_FOR_AVERAGE} keer.` : 'Nog geen spellen.';

  return heading + `<div class="seg" role="group" aria-label="Vergelijk op">
      ${Object.entries(METRICS).map(([k, text]) => choice('rankby', k, text, k === metric)).join('')}</div>
    <div class="fil" role="group" aria-label="Spel">${metric === 'won' ? choice('rankgame', '', 'Alles', !game) : ''}
      ${names.map(n => choice('rankgame', n, n, n === game)).join('')}</div>
    ${entries.length ? standings(entries, metric, games.get(game)?.rules.unit) : messageCard(nobody)}
    ${notes.length ? `<p class="note">${notes.join(' ')}</p>` : ''}`;
}

const choice = (action, value, text, active) =>
  `<button data-a="${action}" data-k="${esc(value)}" class="${on(active)}" aria-pressed="${active}">${esc(text)}</button>`;

/** Per spelnaam hoe vaak het gespeeld is en de regels van de laatste keer; het meest gespeelde eerst. */
function playedGames(sessions) {
  const games = {};
  for (const s of sessions) (games[s.game.name] ??= { count: 0, rules: s.game }).count++;
  /* een Map, want in een object komen namen als '500' altijd eerst */
  return new Map(Object.entries(games).sort(([a, x], [b, y]) => y.count - x.count || a.localeCompare(b)));
}

function rank(sessions, { metric, game, highWins }) {
  /* scores van voor 'Wie wint?' veranderde, tellen niet mee */
  const comparable = metric === 'won' ? sessions : sessions.filter(s => !!s.game.high === highWins);
  const all = stats(comparable);
  const valueOf = {
    won: x => x.won,
    best: x => (highWins ? x.high : x.low),
    average: x => +(x.total / x.played).toFixed(1),
  }[metric];

  const entries = [];
  for (const { id, name } of people()) {
    const x = game ? all[id]?.games[game] : all[id];
    if (!x || (metric === 'average' && x.played < MIN_FOR_AVERAGE)) continue;
    entries.push({ id, name, played: x.played, winRate: x.won / x.played, value: valueOf(x) });
  }
  const better = (a, b) => (highWins ? b.value - a.value : a.value - b.value);
  entries.sort((a, b) => better(a, b) || (metric === 'won' ? b.winRate - a.winRate : 0) || byName(a, b));
  for (const x of entries) x.place = 1 + entries.findIndex(y => y.value === x.value);
  return entries;
}

/** De eerste drie op het podium, de anderen eronder. Wie nog niets won, staat niet op het podium. */
function standings(entries, metric, unit) {
  const podium = entries.slice(0, 3).filter(x => metric !== 'won' || x.value > 0), rest = entries.slice(podium.length);
  const show = n => num(metric === 'average' ? n.toFixed(1) : +n.toFixed(2)).replace('.', ',');
  const games = x => (metric === 'won' ? `van ${plural(x.played, 'spel', 'spellen')}` : plural(x.played, 'spel', 'spellen'));

  const step = x => `<div class="pod p${x.place}"><div>
    <span class="no">${x.place}<svg viewBox="-34 -34 68 70" aria-hidden="true">${heart('#b3122d')}</svg></span>${avatar(x.id)}
    <span class="nm">${esc(x.name)}</span><span class="v" style="--n:${show(x.value).length}">${show(x.value)}</span>
    <span class="soft">${metric === 'best' ? esc(unit) : games(x)}</span></div></div>`;
  const row = x => `<div class="row"><span class="no">${x.place}.</span>${avatar(x.id)}<span class="g">${esc(x.name)}</span>
    ${metric === 'best' ? '' : `<span class="soft">${metric === 'won' ? `van ${x.played}` : games(x)}</span>`}
    <span class="v">${show(x.value)}</span></div>`;

  return `<div>${podium.length ? `<div class="steps">${podium.map(step).join('')}</div>` : ''}
    ${rest.length ? `<div class="rest ${podium.length < 3 ? 'solo' : ''}">${rest.map(row).join('')}</div>` : ''}</div>`;
}
