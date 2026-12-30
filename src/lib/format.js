/** Getal met een echt minteken. */
export const num = n => String(n).replace('-', '−');
/** Getal met een plus of een min ervoor. */
export const signed = n => (n > 0 ? '+' + n : num(n));
/** CSS-klasse voor een positief of negatief getal. */
export const signClass = n => (n > 0 ? 'up' : n < 0 ? 'down' : '');

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const joinNames = names =>
  names.length < 2 ? names[0] || '' : names.slice(0, -1).join(', ') + ' en ' + names.at(-1);
export const initial = name => [...name][0]?.toUpperCase();

const dayFormat = new Intl.DateTimeFormat('nl-BE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const day = time => dayFormat.format(time);
