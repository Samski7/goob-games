import { nameOf } from '../../data/players.js';
import { tap as tapRules } from '../../games/simple.js';
import { esc } from '../../lib/dom.js';
import { avatar, on, saveButton } from '../components.js';
import { numberField, unitAndWinnerFields } from '../fields.js';

const winnerRule = g => `${g.high ? 'Meeste' : 'Minste'} ${esc(g.unit)} wint.`;

export const points = {
  entry(s, c) {
    const player = p => {
      const name = esc(nameOf(p, s)), id = esc(p);
      return `<div class="row">${avatar(p, s)}<label class="g" for="pt_${id}">${name}</label>
        <button class="b lite" data-a="negate" data-p="${id}" aria-label="Plus of min voor ${name}">±</button>
        <input style="width:96px" id="pt_${id}" data-pt="${id}" type="number" inputmode="numeric" placeholder="0" value="${esc(c.pts[p] ?? '')}"></div>`;
    };
    return `${s.players.map(player).join('')}<div id="rerr"></div>${saveButton(true, 'Opslaan')}`;
  },
  rules: g => `<p>Vul per ronde ${esc(g.unit)} in. ${winnerRule(g)}</p>`,
  settings: unitAndWinnerFields,
};

export const tap = {
  entry(s, c) {
    const ready = tapRules.isComplete(s, c);
    const player = p =>
      `<button data-a="tapPlayer" data-p="${esc(p)}" class="${on(c.tap[p])}" aria-pressed="${!!c.tap[p]}">${esc(nameOf(p, s))}</button>`;
    return `<p>Wie krijgt ${s.game.each} ${esc(s.game.unit)}?</p>
      <div class="tap">${s.players.map(player).join('')}</div>${saveButton(ready, ready ? 'Opslaan' : 'Tik een naam aan')}`;
  },
  rules: g => `<p>Tik aan wie ${g.each} ${esc(g.unit)} krijgt. ${winnerRule(g)}</p>`,
  settings: g => numberField(g, 'each', 'Punten per tik', 1) + unitAndWinnerFields(g),
};
