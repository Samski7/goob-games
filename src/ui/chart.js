/* Grafiek met de stand per ronde */
import { nameOf } from '../data/players.js';
import { ranking, roundScore } from '../games/index.js';
import { $, esc } from '../lib/dom.js';
import { num } from '../lib/format.js';
import { clamp } from '../lib/objects.js';
import { on } from './components.js';
import { currentSession } from './current-round.js';
import { ui } from './state.js';

const HEIGHT = 240, LEFT = 38, RIGHT = 44, TOP = 12, BOTTOM = 26;
const MIN_LABEL_WIDTH = 34;

/* Vaste volgorde, gekozen om ook bij kleurenblindheid uit elkaar te houden. Vanaf de negende speler
   beginnen de kleuren opnieuw, met een streepjeslijn. */
const LINE_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];

/** Kleur en soort lijn hangen aan de plaats aan tafel, niet aan de stand: ze blijven het hele spel dezelfde. */
function lineStyle(s, p) {
  const seat = s.players.indexOf(p);
  return `stroke="${LINE_COLORS[seat % LINE_COLORS.length]}" ${seat < LINE_COLORS.length ? '' : 'stroke-dasharray="2 6"'}`;
}
const swatch = (s, p) =>
  `<svg class="key" width="22" height="12" aria-hidden="true"><line x1="3" x2="19" y1="6" y2="6" stroke-width="5" stroke-linecap="round" ${lineStyle(s, p)}/></svg>`;

/** Wie in de legende is aangetikt, of niemand. */
const highlighted = s => (s.players.includes(ui.view.highlight) ? ui.view.highlight : null);

export function chartCard(s) {
  if (s.rounds.length < 2) return '';
  const current = highlighted(s);
  const key = ({ p, n }) => `<button class="${on(p === current)}" data-a="highlight" data-p="${esc(p)}" aria-pressed="${p === current}">
    ${swatch(s, p)}<span>${esc(nameOf(p, s))}</span><b>${num(n)}</b></button>`;
  return `<section class="card"><h2>Stand per ronde</h2>
    <div id="chart"></div>
    <div class="legend" role="group" aria-label="Legende">${ranking(s).map(key).join('')}</div>
    <p class="soft">Tik op een naam om die lijn te volgen.</p></section>`;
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

  /* wie gelijk staat, krijgt een lijn net naast die van de ander in plaats van eronder */
  const middle = (s.players.length - 1) / 2, gap = Math.min(2.5, 9 / s.players.length);
  const lane = p => (s.players.indexOf(p) - middle) * gap;
  const line = p => `<polyline points="${totals[p].map((v, i) => `${x(i)},${y(v) + lane(p)}`).join(' ')}" fill="none"
    stroke-linejoin="round" stroke-linecap="round" ${lineStyle(s, p)} stroke-width="${p === current ? 4.5 : 2.5}"
    opacity="${current && p !== current ? 0.3 : 1}"/>`;
  const endLabel = current
    ? `<text class="v" x="${x(rounds) + 9}" y="${y(totals[current][rounds]) + lane(current) + 5}">${num(totals[current][rounds])}</text>`
    : '';

  el.innerHTML = `<svg width="${width}" height="${HEIGHT}" role="img" aria-label="Stand per ronde, één lijn per speler. Alle cijfers staan in het scoreblad.">
    ${grid}${s.players.filter(p => p !== current).map(line).join('')}${current ? line(current) : ''}${endLabel}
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
      `<div class="${p === current ? 'h' : ''}"><span>${swatch(s, p)}${esc(nameOf(p, s))}</span><span>${num(totals[p][i])}</span></div>`).join('');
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
