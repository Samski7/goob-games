/** Wat er op het scherm staat en nog nergens bewaard is. */
export const ui = {
  /* het open scherm: name, en naargelang het scherm id, edit (ronde die je verbetert), highlight en limit;
     temp = binnen Games, waar niets bewaard blijft */
  view: { name: 'home' },
  /* aangetikte spelers voor een nieuw spel, in zitvolgorde */
  picked: [],
  /* het spel waarvan je de regels aanpast */
  draft: null,
  /* keuzes in de historiek (who, game) en het klassement (metric, rankGame) */
  filter: { who: '', game: '', metric: 'won', rankGame: '' },
};
