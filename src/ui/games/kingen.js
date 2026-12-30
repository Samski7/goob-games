import { nameOf } from '../../data/players.js';
import { DEALS, dealsLeft, KING_ROUNDS, kingBalance, kingMissing, kingPoints, kingScore } from '../../games/kingen.js';
import { esc } from '../../lib/dom.js';
import { isNum, sum } from '../../lib/objects.js';
import { avatar, errorBox, numberChips, on, saveButton, scoreBadge } from '../components.js';
import { pointFields } from '../fields.js';

export const king = {
  entry(s, c, no) {
    const deal = DEALS[c.k], left = dealsLeft(s, c), missing = kingMissing(s, c);
    const deals = Object.entries(DEALS).map(([k, x]) =>
      `<button class="pick txt ${on(c.k === k)}" data-a="kingDeal" data-k="${k}" aria-pressed="${c.k === k}" ${left[k] > 0 || c.k === k ? '' : 'disabled'}>
        ${x.name}${x.times > 1 ? ` (nog ${Math.max(0, left[k])})` : ''}</button>`);
    return `<p class="soft">${esc(nameOf(s.players[(no - 1) % 4], s))} kiest.</p>
      <h3>Welk spel?</h3><div class="wrap">${deals.join('')}</div>
      ${deal ? countsInput(s, c, deal) : ''}
      ${saveButton(!missing, missing || 'Opslaan')}`;
  },
  rules(g) {
    const deals = Object.entries(DEALS).map(([k, x]) => `<div class="row"><span class="g">${x.name}</span>
      <b class="${x.plus ? 'up' : 'down'}">${x.plus ? '+' : '−'}${kingPoints(g, k)} per ${x.unit[0]}</b></div>`);
    return `<ul><li>4 spelers, ${KING_ROUNDS} rondes.</li><li>Om de beurt kiest iemand een spel.</li>
      <li>Elk minspel 1 keer, troef 4 keer.</li></ul>${deals.join('')}`;
  },
  settings: g => `<h3>Min per</h3>${pointFields(kingPoints, g, {
      sl: 'Slag', ha: 'Harten', hb: 'Heer of boer', da: 'Dame', hk: 'Hartenheer', ls: '7de of laatste slag',
    })}
    <h3>Plus per</h3>${pointFields(kingPoints, g, { tf: 'Slag bij troef' })}
    <p class="info" id="ksum">${kingBalance(g)}</p>`,
};

function countsInput(s, c, deal) {
  const player = p => {
    const count = c.n[p], n = isNum(count) ? kingScore(s, c, p) : null;
    return `<div class="pl"><div class="row">${avatar(p, s)}<b class="g">${esc(nameOf(p, s))}</b>
      ${n == null ? '' : scoreBadge(n)}</div>
      ${numberChips('kingCount', deal.count, count, { player: p })}</div>`;
  };
  const total = sum(c.n);
  const wrong = s.players.every(p => isNum(c.n[p])) && total !== deal.count;
  return `<h3>Hoeveel ${deal.unit[1]}?</h3>${s.players.map(player).join('')}
    ${wrong ? errorBox(`Samen ${total} ${deal.unit[1]}, er zijn er ${deal.count}.`) : ''}`;
}
