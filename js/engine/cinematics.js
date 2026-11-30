import { AV } from './avatars.js';
import { campusArt } from './campus-art.js';
import { sfx } from './sound.js';

const speakers = {
  sigma: 'SIGMA',
  drb: 'Dr B.',
  approx: 'L’Approximateur',
};

const passages = {
  2: { effect: 'archives', label: 'Accès aux archives' },
  3: { effect: 'ascenseur', label: 'Étage −3' },
  4: { effect: 'relief', label: 'Relevé du terrain' },
  5: { effect: 'tour', label: 'Accès à la tour' },
  6: { effect: 'terminal', label: 'Terminal local' },
  fin: { effect: 'liberation', label: 'Dr B. retrouvé' },
};

function boldText(value) {
  const text = document.createElement('span');
  text.textContent = String(value ?? '');
  return text.innerHTML.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
}

function dialogue(lines, format) {
  const group = document.createElement('div');
  group.className = 'bd-cine-dialogue';
  for (const [speaker, text] of lines || []) {
    const block = document.createElement('div');
    block.className = 'bd-cine-line';
    if (Object.hasOwn(speakers, speaker)) {
      block.dataset.speaker = speaker;
      const name = document.createElement('b');
      name.className = 'bd-cine-speaker';
      const icon = document.createElement('span');
      icon.innerHTML = AV[speaker];
      name.append(icon, document.createTextNode(speakers[speaker]));
      block.append(name);
    }
    const paragraph = document.createElement('p');
    const escaped = boldText(text);
    paragraph.innerHTML = format ? format(escaped) : escaped;
    block.append(paragraph);
    group.append(block);
  }
  return group;
}

function picture(world, className) {
  return `<div class="bd-cine-panel ${className}">${campusArt(world, 'bd-cine-illustration')}</div>`;
}

function introArt(tablet) {
  if (!tablet) return `<div class="bd-cine-art bd-cine-art--intro" aria-hidden="true">
    ${picture(1, 'bd-cine-panel--full')}
    <div class="bd-cine-post bd-cine-post--warning">Accès bloqués</div>
    <div class="bd-cine-cast bd-cine-villain">${AV.approx}</div>
    <div class="bd-cine-blocker"><i></i><i></i><i></i></div>
  </div>`;
  return `<div class="bd-cine-art bd-cine-art--tablet" aria-hidden="true">
    ${picture(1, 'bd-cine-panel--full')}
    <div class="bd-cine-tablet">
      <div class="bd-cine-tablet-screen"><i class="bd-cine-lock"></i><b>Tablette de Dr B.</b></div>
    </div>
    <div class="bd-cine-cast bd-cine-sigma">${AV.sigma}</div>
  </div>`;
}

function passageArt(from, to, effect) {
  if (effect === 'arrivee') return `<div class="bd-cine-art bd-cine-art--arrival" aria-hidden="true">
    ${picture(from, 'bd-cine-panel--full')}
  </div>`;
  return `<div class="bd-cine-art bd-cine-art--passage" data-effect="${effect}" aria-hidden="true">
    ${picture(from, 'bd-cine-panel--from')}
    ${picture(to ?? from, 'bd-cine-panel--to')}
    <div class="bd-cine-doors"><i></i><i></i></div>
    <div class="bd-cine-route"><i></i><b></b></div>
    ${to == null ? '<div class="bd-cine-release"><i class="bd-cine-lock"></i></div>' : ''}
  </div>`;
}

function openCinematic(render) {
  return new Promise((resolve) => {
    const frame = document.createElement('dialog');
    frame.className = 'bd-cine';
    frame.setAttribute('aria-labelledby', 'bd-cine-title');
    frame.innerHTML = `<div class="bd-cine-layout">
      <header class="bd-cine-head"><span>Sauvez Dr B. !</span><button type="button" class="bd-cine-skip">Passer</button></header>
      <div class="bd-cine-visual"></div>
      <div class="bd-cine-story">
        <div class="bd-cine-copy"><h2 id="bd-cine-title" tabindex="-1"></h2><div class="bd-cine-lines"></div></div>
        <button type="button" class="bd-cine-action"></button>
      </div>
    </div>`;
    const visual = frame.querySelector('.bd-cine-visual');
    const title = frame.querySelector('#bd-cine-title');
    const lines = frame.querySelector('.bd-cine-lines');
    const action = frame.querySelector('.bd-cine-action');
    const close = () => frame.close();
    let advance = close;

    function show(shot) {
      visual.innerHTML = shot.art;
      if (shot.label) {
        const note = document.createElement('span');
        note.className = 'bd-cine-post';
        note.textContent = shot.label;
        visual.firstElementChild.append(note);
      }
      title.textContent = shot.title;
      lines.replaceChildren(dialogue(shot.lines, shot.format));
      action.textContent = shot.action;
      advance = shot.advance ?? close;
      if (frame.open) {
        frame.scrollTop = 0;
        title.focus({ preventScroll: true });
      }
      sfx(shot.sound);
    }

    frame.querySelector('.bd-cine-skip').addEventListener('click', close);
    action.addEventListener('click', () => advance());
    frame.addEventListener('close', () => { frame.remove(); resolve(); }, { once: true });
    document.body.append(frame);
    render(show);
    frame.showModal();
    title.focus({ preventScroll: true });
  });
}

export function playIntro() {
  return openCinematic((show) => {
    function showTablet() {
      show({
        art: introArt(true),
        title: 'La tablette est encore connectée',
        lines: [['sigma', 'Dr B. a laissé la tablette verrouillée. **Déverrouillez-la** pour retrouver sa trace.']],
        action: 'Ouvrir la première énigme',
        sound: 'open',
      });
    }
    show({
      art: introArt(false),
      title: 'Dr B. a disparu',
      lines: [['approx', 'J’ai bloqué les accès du campus. On verra bien qui saura les rouvrir.']],
      action: 'Suivre SIGMA',
      sound: 'signal',
      advance: showTablet,
    });
  });
}

// Le formateur reçoit du texte échappé, avec la mise en évidence déjà rendue.
export function playPassage({ from, to, arrival, title, lines, action, format }) {
  const { effect, label } = arrival ? { effect: 'arrivee', label: null } : passages[to ?? 'fin'];
  return openCinematic((show) => show({
    art: passageArt(from, to, effect),
    label,
    title: title || label,
    lines,
    action: action || (to == null ? 'Terminer l’enquête' : 'Continuer l’enquête'),
    format,
    sound: !arrival && to == null ? 'win' : 'open',
  }));
}
