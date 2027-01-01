const host = globalThis.location?.hostname ?? '';

/** De eigen site (GitHub Pages of lokaal). De privéversie op claude.ai heeft haar eigen databank. */
export const OWN_SITE = /(^localhost|^127\.0\.0\.1|\.github\.io)$/.test(host) && !globalThis.claude;

/* Deze sleutel is publiek: zonder de code van de app doet geen enkele functie in de databank iets (zie server/supabase.sql). */
export const CLOUD = {
  url: 'https://vkcjjuzgepxjqojdsxnr.supabase.co',
  key: 'sb_publishable_nVDmsLNiLfNRpHGPE7iqog_HqwF4v2-',
};
export const USE_CLOUD = OWN_SITE && !!CLOUD.url;

/** Iedereen met de code deelt dezelfde scores: er is één gezamenlijke groep. */
export const GROUP = 'goob game';

/** Enkel voor de privéversie op claude.ai. Op de eigen site controleert de databank de code. */
export const PIN = '';

/* Niet hernoemen: onder deze namen staan de scores al op de toestellen. */
export const STORAGE = {
  data: 'drankspellen-v1',
  accessKey: 'goobgame-sleutel',
  enlisted: 'goobgame-samen',
  temporary: 'goobgame-tijdelijk',
};

export const COLLECTIONS = ['players', 'games', 'sessions'];

export const COLORS = [
  '#0b4f8a', '#8a2be2', '#0b6b4a', '#c2410c', '#be185d',
  '#334155', '#7a4524', '#0e7490', '#4d5d0b', '#6d28d9',
];
