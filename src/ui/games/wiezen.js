import { nameOf } from '../../data/players.js';
import { activePlayers, CONTRACTS, declarersOf, wiezMissing, wiezPoints, wiezScores } from '../../games/wiezen.js';
import { esc } from '../../lib/dom.js';
import { signClass, signed } from '../../lib/format.js';
import { infoRow, numberChips, on, playerToggle, saveButton } from '../components.js';
import { pointFields } from '../fields.js';

export const wiez = {
  entry(s, c, no) {
    const contract = CONTRACTS[c.c], missing = wiezMissing(s, c);
    const sitsOut = s.players.length > 4
      ? `<h3>Wie slaat over?</h3><div class="wrap">${s.players.map(p => playerToggle('wiezOut', p, s, c.out === p)).join('')}</div>`
      : '';
    const contracts = Object.entries(CONTRACTS).map(([k, x]) =>
      `<button class="pick txt ${on(c.c === k)}" data-a="wiezContract" data-k="${k}" aria-pressed="${c.c === k}">${x.name}</button>`);
    return `<p class="soft">${esc(nameOf(s.players[(no - 1) % s.players.length], s))} deelt.</p>${sitsOut}
      <h3>Wat wordt er gespeeld?</h3><div class="wrap">${contracts.join('')}</div>
      ${contract ? declarersInput(s, c, contract) : ''}
      ${missing ? '' : preview(s, c)}
      ${saveButton(!missing, missing || 'Opslaan')}`;
  },
  rules(g) {
    const extra = wiezPoints(g, 'x');
    const contracts = Object.entries(CONTRACTS).map(([k, x]) => `<div class="row">
      <span class="g">${x.name}${x.need ? ` <span class="soft">(${x.need})</span>` : ''}</span>
      <b>${wiezPoints(g, k)}${x.extra && extra ? `, +${extra} per slag extra` : ''}</b></div>`);
    return `<ul><li>4 spelers, 13 slagen per ronde.</li><li>Met 5: de deler slaat over, elke ronde iemand anders.</li>
      <li>Kies het spel en wie speelt.</li><li>Wat de spelers winnen, verliezen de anderen.</li></ul>
      ${contracts.join('')}
      <p class="soft">Mislukt: evenveel eraf${extra ? `, bij vragen, troel en alleen ${extra} per slag te weinig extra` : ''}. Alleen spelen telt tegen elke tegenspeler. Alle 13 slagen samen: dubbel.</p>`;
  },
  settings(g) {
    const names = Object.fromEntries(Object.entries(CONTRACTS).map(([k, x]) => [k, x.name]));
    return `<h3>Punten</h3>${pointFields(wiezPoints, g, { ...names, x: 'Per slag extra' })}
      <p class="soft">Alleen spelen: per tegenspeler.</p>`;
  },
};

function declarersInput(s, c, contract) {
  const active = activePlayers(s, c), declarers = declarersOf(s, c);
  const question = contract.multi ? 'Wie speelt miserie?' : contract.players === 2 ? 'Wie spelen samen?' : 'Wie speelt?';
  let result = '';
  if (contract.multi) {
    result = declarers.map(p => madeOrFailed(s, c, p)).join('');
  } else if (declarers.length === contract.players) {
    result = `<h3>Hoeveel slagen${contract.players === 2 ? ' samen' : ''}? <span class="soft">${contract.need} nodig</span></h3>
      ${numberChips('wiezTricks', 13, c.t)}`;
  }
  return `<h3>${question}</h3>
    <div class="wrap">${active.map(p => playerToggle('wiezPlayer', p, s, c.who[p])).join('')}</div>${result}`;
}

function madeOrFailed(s, c, p) {
  const button = (made, style, text) =>
    `<button class="${style} ${on(c.ok[p] === made)}" data-a="wiezMade" data-p="${esc(p)}" data-n="${+made}" aria-pressed="${c.ok[p] === made}">${text}</button>`;
  return `<div class="row mt"><b class="g">${esc(nameOf(p, s))}</b>${button(true, 'hit', 'Gelukt')}${button(false, 'miss', 'Mislukt')}</div>`;
}

function preview(s, c) {
  const scores = wiezScores(s, c);
  return `<div class="pv">${activePlayers(s, c).map(p =>
    infoRow(esc(nameOf(p, s)), signed(scores[p]), signClass(scores[p]))).join('')}</div>`;
}
