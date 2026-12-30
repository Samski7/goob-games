import { nameOf } from '../data/players.js';
import { roundScore, typeOf } from '../games/index.js';
import { esc } from '../lib/dom.js';
import { num, signClass, signed } from '../lib/format.js';

/** Alle rondes met de stand, de laatste bovenaan. Met editable kan je op een ronde tikken om ze te verbeteren. */
export function scoresheet(s, editable) {
  if (!s.rounds.length) return '';
  const { roundTag } = typeOf(s.game), isBid = s.game.type === 'bid', totals = {};

  const rows = s.rounds.map((r, i) => {
    const cells = s.players.map(p => {
      const n = roundScore(s, r, p);
      totals[p] = (totals[p] || 0) + n;
      return `<td><b>${num(totals[p])}</b><small><span class="${signClass(n)}">${r.out === p ? '–' : signed(n)}</span>${isBid ? ` (${r.tricks[p]}/${r.bids[p]})` : ''}</small></td>`;
    });
    const no = i + 1;
    return `<tr><th>${editable ? `<button data-a="editround" data-i="${i}" aria-label="Ronde ${no} verbeteren">${no}</button>` : no}
      ${roundTag ? `<small>${roundTag(r) || ''}</small>` : ''}</th>${cells.join('')}</tr>`;
  });

  return `<section class="card"><h2>Scoreblad</h2>
    <p class="soft">${isBid ? '(gehaald/gezegd)' : ''}${editable ? ' Fout? Tik op de ronde.' : ''}</p>
    <div class="scroll" tabindex="0"><table>
      <thead><tr><th>Ronde</th>${s.players.map(p => `<th>${esc(nameOf(p, s))}</th>`).join('')}</tr></thead>
      <tbody>${rows.reverse().join('')}</tbody></table></div></section>`;
}
