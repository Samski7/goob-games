export function session(game, players, rounds = []) {
  return { game, players, rounds, live: {}, names: {}, start: 0, done: false };
}
