/* De eenvoudige eigen spellen: punten invullen of namen aantikken. */
export const points = {
  label: 'Punten invullen',
  hint: 'Vul per ronde punten in.',
  custom: true,
  score: (s, r, p) => +r.pts?.[p] || 0,
  newRound: () => ({ pts: {} }),
  isComplete: (s, c) => Object.values(c.pts).some(v => v !== ''),
};

export const tap = {
  label: 'Namen aantikken',
  hint: 'Tik aan wie wint of verliest.',
  custom: true,
  score: (s, r, p) => (r.tap?.[p] ? s.game.each : 0),
  newRound: () => ({ tap: {} }),
  isComplete: (s, c) => Object.values(c.tap).some(Boolean),
};
