// Portraits de la BD et pictogrammes du carnet.
import { DRB_PORTRAIT } from './drb-portrait.js';

function portrait(name) {
  const src = name === 'drb' ? DRB_PORTRAIT : new URL(`../../assets/personnages/${name}.webp`, import.meta.url).href;
  return `<img class="portrait" src="${src}" alt="" width="64" height="64" draggable="false">`;
}
export const AV = {
  sigma: portrait('sigma'),
  sigma0: null,
  drb: portrait('drb'),
  jn: portrait('jn'),
  robot: `<svg viewBox="0 0 64 64"><line x1="32" y1="4" x2="32" y2="14" stroke="#555" stroke-width="3"/><circle cx="32" cy="4" r="3" fill="#e63946"/><rect x="10" y="14" width="44" height="36" rx="8" fill="#e76f51"/><rect x="16" y="22" width="32" height="14" rx="5" fill="#1d2733"/><circle cx="25" cy="29" r="4" fill="#7cf7ff"/><circle cx="39" cy="29" r="4" fill="#7cf7ff"/><rect x="22" y="40" width="20" height="4" rx="2" fill="#1d2733"/><rect x="18" y="50" width="28" height="10" rx="3" fill="#555"/></svg>`,
  approx: portrait('approx'),
  narr: `<svg viewBox="0 0 64 64"><rect x="12" y="8" width="40" height="48" rx="4" fill="#ede7d9"/><line x1="18" y1="20" x2="46" y2="20" stroke="#8a7f6a" stroke-width="3"/><line x1="18" y1="30" x2="46" y2="30" stroke="#8a7f6a" stroke-width="3"/><line x1="18" y1="40" x2="38" y2="40" stroke="#8a7f6a" stroke-width="3"/></svg>`,
  goal: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#ffd166"/><circle cx="32" cy="32" r="17" fill="#14202b"/><circle cx="32" cy="32" r="9" fill="#ffd166"/></svg>`,
};
AV.sigma0 = AV.narr;
export const NAMES = { sigma: 'SIGMA', sigma0: '', drb: 'Dr B.', robot: 'Robot', approx: 'L\'Approximateur', narr: '', goal: 'Objectif' };
