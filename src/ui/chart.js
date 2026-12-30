/* Grafiek met de stand per ronde */
import { nameOf } from '../data/players.js';
import { ranking, roundScore } from '../games/index.js';
import { $, esc } from '../lib/dom.js';
import { num } from '../lib/format.js';
import { clamp } from '../lib/objects.js';
import { playerToggle } from './components.js';
import { currentSession } from './current-round.js';
import { ui } from './state.js';

const HEIGHT = 220, LEFT = 38, RIGHT = 44, TOP = 12, BOTTOM = 26;
const MIN_LABEL_WIDTH = 34;

const highlighted = s => (s.players.includes(ui.view.highlight) ? ui.view.highlight : ranking(s)[0].p);

export function chartCard(s) {
  if (s.rounds.length < 2) return '';
  const current = highlighted(s);
  return `<section class="card"><h2>Stand per ronde</h2>
    <div class="wrap">${s.players.map(p => playerToggle('highlight', p, s, p === current)).join('')}</div>
    <div id="chart"></div></section>`;
}

/** Mooie stapgrootte voor een as van low tot high. */
function axis(low, high) {
  const raw = (high - low || 1) / 4, magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map(k => k * magnitude).find(k => k >= raw));
  const min = Math.floor(low / step) * step;
  return { min, max: Math.max(min + step, Math.ceil(high / step) * step), step };
}

/** Tekent in #chart; dat kan pas als het op het scherm staat, want de breedte telt mee. */
export function drawChart() {
  const el = $('#chart'), s = currentSession();
  if (!el || !s) return;
  const width = el.clientWidth, plotWidth = width - LEFT - RIGHT, rounds = s.rounds.length, current = highlighted(s);

  const totals = {};
  for (const p of s.players) {
    let total = 0;
    totals[p] = [0, ...s.rounds.map(r => (total += roundScore(s, r, p)))];
  }
  const all = Object.values(totals).flat();
  const { min, max, step } = axis(Math.min(...all), Math.max(...all));
  const x = i => LEFT + (i / rounds) * plotWidth;
  const y = v => TOP + ((max - v) / (max - min)) * (HEIGHT - TOP - BOTTOM);

  let grid = '';
  for (let v = min; v <= max + 1e-9; v += step) {
    grid += `<line x1="${LEFT}" x2="${width - RIGHT}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? '#74545b' : '#ecdadd'}"/>
      <text x="${LEFT - 8}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`;
  }
  const every = Math.ceil(rounds / Math.max(2, Math.floor(plotWidth / MIN_LABEL_WIDTH)));
  for (let i = every; i <= rounds; i += every) {
    grid += `<text x="${x(i)}" y="${HEIGHT - 6}" text-anchor="middle">${i}</text>`;
  }

  const line = p => `<polyline points="${totals[p].map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none"
    stroke-linejoin="round" stroke-linecap="round" stroke="${p === current ? '#b3122d' : '#a58d93'}" stroke-width="${p === current ? 3.5 : 2}"/>`;
  const end = totals[current][rounds];

  el.innerHTML = `<svg width="${width}" height="${HEIGHT}" role="img" aria-label="Stand per ronde, ${esc(nameOf(current, s))} opgelicht. Alle cijfers staan in het scoreblad.">
    ${grid}${s.players.filter(p => p !== current).map(line).join('')}${line(current)}
    <circle cx="${x(rounds)}" cy="${y(end)}" r="5" fill="#b3122d" stroke="#fff" stroke-width="2"/>
    <text class="v" x="${x(rounds) + 9}" y="${y(end) + 5}">${num(end)}</text>
    <line id="cross" y1="${TOP}" y2="${HEIGHT - BOTTOM}" stroke="#22070d" hidden/></svg><div id="tip" hidden></div>`;

  const svg = el.firstChild, cross = $('#cross'), tip = $('#tip');
  const show = e => {
    const pointer = e.clientX - svg.getBoundingClientRect().left;
    const i = clamp(Math.round(((pointer - LEFT) / plotWidth) * rounds), 1, rounds);
    cross.setAttribute('x1', x(i));
    cross.setAttribute('x2', x(i));
    cross.removeAttribute('hidden');
    tip.hidden = false;
    const best = (p, q) => (s.game.high ? totals[q][i] - totals[p][i] : totals[p][i] - totals[q][i]);
    tip.innerHTML = `<b>Ronde ${i}</b>` + [...s.players].sort(best).map(p =>
      `<div class="${p === current ? 'h' : ''}"><span>${esc(nameOf(p, s))}</span><span>${num(totals[p][i])}</span></div>`).join('');
    tip.style.left = (x(i) > width / 2 ? Math.max(0, x(i) - tip.offsetWidth - 10) : x(i) + 10) + 'px';
  };
  svg.onpointerdown = show;
  svg.onpointermove = show;
  svg.onpointerleave = e => {
    if (e.pointerType !== 'mouse') return;
    cross.setAttribute('hidden', '');
    tip.hidden = true;
  };
}
