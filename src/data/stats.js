import { bidScore } from '../games/bid.js';
import { ranking, winners } from '../games/index.js';
import { canon } from './players.js';

const emptyStats = () => ({
  played: 0, won: 0, games: {}, beat: {}, lostTo: {},
  /* enkel bij slagen voorspellen */
  bids: 0, right: 0, over: 0, under: 0, bestGame: null, worstRound: null,
});
const count = (counts, k) => (counts[k] = (counts[k] || 0) + 1);

/** Statistieken per speler over deze afgeronde spellen, met per spel { played, won, total, low, high }. */
export function stats(sessions) {
  const all = {};
  for (const s of sessions) {
    const ranked = ranking(s), won = winners(s, ranked);
    for (const { p, n } of ranked) {
      const player = (all[canon(p)] ??= emptyStats());
      const game = (player.games[s.game.name] ??= { played: 0, won: 0, total: 0, low: n, high: n });
      player.played++;
      game.played++;
      game.total += n;
      game.low = Math.min(game.low, n);
      game.high = Math.max(game.high, n);
      if (won.includes(p)) {
        player.won++;
        game.won++;
      }
      for (const other of ranked) {
        if (other.p === p || other.n === n) continue;
        const lost = other.n > n === s.game.high;
        count(lost ? player.lostTo : player.beat, canon(other.p));
      }
      if (s.game.type === 'bid') addBids(player, s, p, n);
    }
  }
  return all;
}

function addBids(player, s, p, total) {
  player.bestGame = Math.max(player.bestGame ?? total, total);
  for (const r of s.rounds) {
    const bid = r.bids[p], tricks = r.tricks[p], score = bidScore(s.game, bid, tricks);
    player.bids++;
    if (bid === tricks) player.right++;
    else if (bid > tricks) player.over += bid - tricks;
    else player.under += tricks - bid;
    player.worstRound = Math.min(player.worstRound ?? score, score);
  }
}

/** Het [id, aantal] dat het vaakst voorkomt. */
export const mostFrequent = counts => Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
