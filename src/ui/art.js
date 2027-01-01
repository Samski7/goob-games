/* Tekeningen */
const FONT = 'Dela Gothic One,Arial Black';

export const heart = color => `<path d="M0 34C-58-8-26-44 0-16 26-44 58-8 0 34Z" fill="${color}"/>`;

const spade = `<g transform="rotate(180)">${heart('#22070d')}</g><path d="M-6 20h12l7 28h-26z" fill="#22070d"/>`;

const poop = `<g>
  <path d="M-44 44c-16-2-16-27 3-29-9-17 7-27 17-25-5-15 10-21 18-26 7-4 7-11 4-17 20 4 25 21 16 31 15 1 21 17 12 27 20-1 25 12 17 20 16 3 14 19-1 19Z" fill="#7a4524"/>
  <path d="M-41 15c22 9 55 8 69-3M-24-10c16 7 31 6 43-2" fill="none" stroke="#56301a" stroke-width="5" stroke-linecap="round"/>
  <path d="M-33 24c-8 2-9 8-7 12" fill="none" stroke="#b27a4f" stroke-width="5" stroke-linecap="round"/>
  <circle cx="-13" cy="18" r="9" fill="#fff"/><circle cx="15" cy="18" r="9" fill="#fff"/>
  <circle cx="-11" cy="20" r="4.5" fill="#22070d"/><circle cx="13" cy="20" r="4.5" fill="#22070d"/>
  <path d="M-12 32q13 11 26 0Z" fill="#fff"/>
</g>`;

const playCard = (x, y, angle, n, color, picture) => `<g transform="translate(${x} ${y}) rotate(${angle})">
  <rect x="-57" y="-85" width="120" height="176" rx="13" fill="#7d0a1d" opacity=".25"/>
  <rect x="-62" y="-90" width="124" height="180" rx="13" fill="#fff"/>
  <g fill="${color}" font-family="${FONT}" font-size="24">
    <text x="-51" y="-62">${n}</text><text x="-51" y="-62" transform="rotate(180)">${n}</text>
  </g>${picture}</g>`;

export const cardsArt = `<svg viewBox="0 0 400 235" aria-hidden="true">
  <rect width="400" height="235" fill="#ffd3dc"/><circle cx="200" cy="215" r="172" fill="#ffb3c2"/>
  ${playCard(88, 158, -24, '3', '#22070d', spade)}
  ${playCard(312, 158, 24, '2', '#b3122d', heart('#b3122d'))}
  ${playCard(200, 128, 0, '1', '#7a4524', poop)}
</svg>`;

const logoCard = (x, y, angle, color) => `<g transform="translate(${x} ${y}) rotate(${angle})">
  <rect x="-38" y="-57" width="82" height="122" rx="13" fill="#22070d" opacity=".3"/>
  <rect x="-41" y="-61" width="82" height="122" rx="13" fill="#fff" stroke="#b3122d" stroke-width="4"/>
  <text y="22" text-anchor="middle" font-family="${FONT},sans-serif" font-size="62" fill="${color}">G</text>
</g>`;

export const logo = `<svg viewBox="0 0 184 150" role="img" aria-label="GG">
  ${logoCard(51, 79, -8, '#b3122d')}${logoCard(133, 79, 8, '#22070d')}
</svg>`;

/* iconen van het hoofdmenu */
const icon = shapes => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes}</svg>`;
export const ICONS = {
  home: icon('<rect x="3" y="5" width="11" height="15" rx="2"/><path d="M14 4l6 2-4 14"/>'),
  history: icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'),
  rank: icon('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3c0 4 2 6 4 6M17 6h4c0 4-2 6-4 6M12 15v5M8 20h8"/>'),
  back: icon('<path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10"/>'),
  players: icon('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-9 16-9 16 0"/>'),
};
