import { CAMPUS } from './campus-data.js';
import { campusArt } from './campus-art.js';

export function campusOverview(rooms, current) {
  const tile = ({ number, state, count, total }) => {
    const room = CAMPUS[number];
    const label = { active: 'En cours', completed: 'Terminé', locked: 'Verrouillé', available: 'Accessible' }[state];
    return `<article class="campus-card" data-state="${state}" style="--department:${room.color}">
      <button class="campus-card-link" data-world="${number}">
        <span class="campus-card-art loc-art loc-${number}">${campusArt(number)}</span>
        <span class="campus-card-main">
          <span class="campus-code">${room.code}</span>
          <span class="campus-title">${room.title}</span>
          <span class="campus-meta"><span class="campus-state">${label}</span><span class="campus-count">${count}/${total} énigmes</span></span>
        </span>
      </button>
    </article>`;
  };
  return `<section class="campus-overview">
    <header class="campus-head">
      <div class="campus-heading">
        <p class="campus-kicker">IUT d’Angoulême</p>
        <h1>Le campus de l’enquête</h1>
        <p class="campus-description">Suivez la piste de Dr B., de l’atelier au studio.</p>
      </div>
      ${current ? `<div class="campus-resume"><b>${CAMPUS[current.number].code} · ${CAMPUS[current.number].title}</b>
        <button class="campus-cta" data-id="${current.id}">${current.action}</button></div>` : '<div class="campus-resume"><b>Enquête terminée · Dr B. est libre</b></div>'}
    </header>
    <div class="campus-grid" aria-label="Lieux de l’enquête">${rooms.map(tile).join('')}</div>
    <footer class="campus-note">Campus fictif inspiré des départements de l’IUT d’Angoulême.</footer>
  </section>`;
}

export function campusStation(number, steps, { count, total, closed, completion, current }) {
  const room = CAMPUS[number];
  const step = ({ id, rank, title, state, detail }) => `<li class="step-entry" data-state="${state}">
    <button class="step-row" data-id="${id}" ${state === 'locked' ? 'disabled' : ''} ${state === 'active' ? 'aria-current="step"' : ''}>
      <span class="step-rank">${rank}</span><span class="step-title">${title}</span><span class="step-state">${detail}</span>
    </button>
  </li>`;
  return `<section class="station-page" style="--department:${room.color}">
    <button class="campus-return" data-campus>Carte du campus</button>
    <header class="station-hero">
      <div class="station-art loc-art loc-${number}">${campusArt(number)}</div>
      <div class="station-heading">
        <p class="campus-kicker">${room.code}</p>
        <h1>${room.title}</h1>
        <p class="campus-description">${room.mission}</p>
      </div>
    </header>
    <div class="station-body">
      <aside class="station-side">
        <h2>${completion ? 'Pièce au dossier' : 'Progression'}</h2>
        <p>${completion ? room.proof : closed ? `Terminez ${CAMPUS[number - 1].title} pour accéder à ce lieu.` : `${count} énigme${count === 1 ? '' : 's'} sur ${total} résolue${count === 1 ? '' : 's'}.`}</p>
        ${current ? `<button class="campus-cta" data-id="${current.id}">${current.action}</button>` : ''}
        ${completion ? '<button class="campus-cta" data-replay>Revoir le passage</button>' : ''}
      </aside>
      <section class="station-steps"><h2>Énigmes et sortie</h2><ol class="step-list">${steps.map(step).join('')}</ol></section>
    </div>
  </section>`;
}
