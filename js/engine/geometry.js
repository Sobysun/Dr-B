import { AV } from './avatars.js';

const svgNS = 'http://www.w3.org/2000/svg';

function plan(label, art) {
  const figure = document.createElement('div');
  figure.className = 'jn-plan';
  figure.innerHTML = `<svg viewBox="0 0 310 182" role="img" aria-label="${label}">${art}</svg>`;
  return figure;
}

function toolButton(label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'jn-tool';
  button.textContent = label;
  return button;
}

function controls(...buttons) {
  const row = document.createElement('div');
  row.className = 'jn-tools';
  row.append(...buttons);
  return row;
}

function feedback(message) {
  const text = document.createElement('p');
  text.className = 'jn-feedback';
  text.setAttribute('role', 'status');
  text.textContent = message;
  return text;
}

const sample = { A: [70, 135], B: [142, 135], C: [196, 63] };

function measuring(el) {
  const ruler = toolButton('Règle');
  const protractor = toolButton('Rapporteur');
  const figure = plan('Plan d’essai à trois points A, B et C', '<path class="jn-construction" d="M70 135H142L196 63Z"/><g class="jn-measure"></g>');
  const overlay = figure.querySelector('.jn-measure');
  const status = feedback('Touche B, puis A ou C pour mesurer un des côtés.');
  const dots = {};
  const sequence = ['A', 'B', 'C'];
  let tool = 'ruler';
  let selected = [];

  function highlight() {
    for (const [key, button] of Object.entries(dots)) button.setAttribute('aria-pressed', String(selected.includes(key)));
  }

  function switchTool(next) {
    tool = next;
    selected = [];
    ruler.setAttribute('aria-pressed', String(tool === 'ruler'));
    protractor.setAttribute('aria-pressed', String(tool === 'protractor'));
    overlay.replaceChildren();
    status.textContent = tool === 'ruler'
      ? 'Touche B, puis A ou C pour mesurer un des côtés.'
      : 'Dans l’angle ABC, B est le sommet. Touche A, puis B, puis C.';
    highlight();
  }

  function selectPoint(point) {
    if (selected.length >= (tool === 'ruler' ? 2 : 3)) {
      selected = [];
      overlay.replaceChildren();
    }
    if (tool === 'ruler') {
      if (!selected.length && point !== 'B') {
        status.textContent = 'Commence par le point B.';
      } else if (!selected.length) {
        selected = [point];
        status.textContent = 'Choisis A ou C pour fixer l’autre extrémité.';
      } else if (point !== 'B') {
        selected.push(point);
        const [x, y] = sample[point];
        overlay.innerHTML = `<path class="jn-ruler-bed" d="M142 135L${x} ${y}"/><path class="jn-ink jn-draw" pathLength="1" d="M142 135L${x} ${y}"/>`;
        const length = point === 'A' ? 4 : 5;
        status.textContent = `B${point} mesure ${length} cm sur ce plan d’essai. Ici, à l’échelle 1 cm pour 3 m, cela représente ${length * 3} m.`;
      }
    } else {
      const next = sequence[selected.length];
      if (point !== next) {
        status.textContent = {
          A: 'Choisis d’abord le point A.',
          B: 'Place ensuite le centre du rapporteur en B, au sommet.',
          C: 'Termine par C pour fixer le deuxième côté de l’angle.',
        }[next];
      } else {
        selected.push(point);
        if (selected.length === 1) status.textContent = 'Touche B pour placer le centre.';
        if (selected.length === 2) {
          overlay.innerHTML = '<path class="jn-ink jn-draw" pathLength="1" d="M142 135H70"/>';
          status.textContent = 'Le rapporteur est centré en B. Touche C pour lire l’angle.';
        }
        if (selected.length === 3) {
          overlay.innerHTML = '<path class="jn-angle-fill" d="M142 135H106A36 36 0 0 1 163.6 106.2Z"/><path class="jn-ink" d="M70 135H142L196 63"/><path class="jn-ink jn-draw" pathLength="1" d="M106 135A36 36 0 0 1 163.6 106.2"/>';
          status.textContent = 'Sur ce plan d’essai, l’angle intérieur ABC mesure environ 127°. Change d’outil ou touche A pour recommencer.';
        }
      }
    }
    highlight();
  }

  for (const [key, [x, y]] of Object.entries(sample)) {
    const point = toolButton(key);
    point.classList.add('jn-point');
    point.setAttribute('aria-label', `Point ${key}`);
    point.style.left = `${100 * x / 310}%`;
    point.style.top = `${100 * y / 182}%`;
    point.addEventListener('click', () => selectPoint(key));
    dots[key] = point;
    figure.append(point);
  }
  ruler.addEventListener('click', () => switchTool('ruler'));
  protractor.addEventListener('click', () => switchTool('protractor'));
  el.append(controls(ruler, protractor), figure, status);
  switchTool('ruler');
}

function rotation(el) {
  const forward = toolButton('Sens direct');
  const reverse = toolButton('Sens horaire');
  const reset = toolButton('Position initiale');
  const figure = plan('Un rayon OM pivote autour du centre fixe O', `
    <path class="jn-axis" d="M43 94H269M154 14V167"/>
    <text x="265" y="111">x</text><text x="163" y="20">y</text>
    <circle class="jn-ghost" cx="154" cy="94" r="65"/>
    <path class="jn-ghost" d="M154 94H219"/>
    <circle class="jn-origin" cx="154" cy="94" r="4"/><text x="140" y="112">O</text>
    <g class="jn-turn">
      <path class="jn-ink" d="M154 94H219"/><circle class="jn-dot" cx="219" cy="94" r="6"/>
    </g>
    <g class="jn-turn-label"><text x="230" y="99">M</text></g>`);
  const arm = figure.querySelector('.jn-turn');
  const label = figure.querySelector('.jn-turn-label');
  const status = feedback('Choisis un sens et observe le point M. O reste fixe.');
  const actions = [
    [forward, -75, '75° en sens direct, à l’inverse des aiguilles d’une montre. La distance OM reste constante.'],
    [reverse, 75, '75° en sens horaire, dans le sens des aiguilles d’une montre. La distance OM reste constante.'],
    [reset, 0, 'Position initiale. Le rayon OM est revenu sur l’axe x.'],
  ];
  for (const [button, angle, message] of actions) {
    button.setAttribute('aria-pressed', String(angle === 0));
    button.addEventListener('click', () => {
      const radians = angle * Math.PI / 180;
      const x = 76 * Math.cos(radians) - 76;
      const y = 76 * Math.sin(radians);
      arm.style.transform = `rotate(${angle}deg)`;
      label.style.transform = `translate(${x}px, ${y}px)`;
      for (const [choice] of actions) choice.setAttribute('aria-pressed', String(choice === button));
      status.textContent = message;
    });
  }
  el.append(controls(forward, reverse, reset), figure, status);
}

const helixPoint = (t) => [
  152 + 61 * Math.cos(t) - 19 * Math.sin(t),
  139 + 14 * Math.cos(t) + 19 * Math.sin(t) - 12 * t,
];

function helix(el) {
  const samples = Array.from({ length: 81 }, (_, i) => helixPoint(i * Math.PI / 40));
  const path = samples.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');
  const lengths = [0];
  for (let i = 1; i < samples.length; i++) {
    const [x, y] = samples[i], [u, v] = samples[i - 1];
    lengths.push(lengths[i - 1] + Math.hypot(x - u, y - v));
  }
  const figure = plan('Hélice d’essai autour d’un axe vertical', `
    <path class="jn-axis" d="M152 162V19m-5 6 5-6 5 6"/><text x="162" y="23">z</text>
    <path class="jn-ghost" d="${path}"/>
    <path class="jn-ink jn-helix-progress" pathLength="1" d="${path}"/>
    <path class="jn-helix-height jn-ghost"/>
    <circle class="jn-helix-dot jn-dot" r="6"/>`);
  const completed = figure.querySelector('.jn-helix-progress');
  const marker = figure.querySelector('.jn-helix-dot');
  const height = figure.querySelector('.jn-helix-height');
  const lever = document.createElement('input');
  lever.type = 'range';
  lever.min = '0'; lever.max = '8'; lever.value = '0';
  lever.setAttribute('aria-label', 'Paramètre t en radians');
  const labels = ['0', 'π/4', 'π/2', '3π/4', 'π', '5π/4', '3π/2', '7π/4', '2π'];
  const status = feedback('');
  const label = document.createElement('label');
  label.className = 'jn-range';
  const readout = document.createElement('span');
  label.append(readout, lever);

  function update() {
    const step = Number(lever.value);
    const t = step * Math.PI / 4;
    const [x, y] = helixPoint(t);
    readout.textContent = `t = ${labels[step]} rad`;
    lever.setAttribute('aria-valuetext', `${labels[step]} radians`);
    marker.style.transform = `translate(${x}px, ${y}px)`;
    height.setAttribute('d', `M152 ${139 - 12 * t}L${x} ${y}`);
    completed.style.strokeDashoffset = String(1 - lengths[step * 10] / lengths.at(-1));
    status.textContent = step === 8
      ? 'Un tour complet. Le point retrouve sa position horizontale de départ et se trouve plus haut.'
      : 'Le rayon reste fixe. Quand t augmente, le point tourne autour de l’axe et monte.';
  }

  lever.addEventListener('input', update);
  el.append(figure, label, status);
  update();
}

const bezierPoints = [[44, 140], [83, 30], [212, 34], [269, 132]];
const polyline = (points) => points.map((p, i) => `${i ? 'L' : 'M'}${p.join(' ')}`).join('');
const midpoint = ([x, y], [u, v]) => [(x + u) / 2, (y + v) / 2];
const midline = (points) => points.slice(1).map((point, i) => midpoint(points[i], point));
const bezierBase = `<path class="jn-ghost" d="${polyline(bezierPoints)}"/>
  <path class="jn-ink" d="M44 140C83 30 212 34 269 132"/>
  ${bezierPoints.map(([x, y], i) => `<circle class="jn-origin" cx="${x}" cy="${y}" r="4"/><text x="${x + 8}" y="${y + 15}">A${i}</text>`).join('')}`;

function bezier(el, tangent) {
  const figure = plan('Courbe de Bézier d’essai, avec quatre points de contrôle A0, A1, A2 et A3', bezierBase);
  const diagram = figure.querySelector('svg');
  const status = feedback(tangent ? 'La tangente au départ s’appuie sur les deux premiers points de contrôle.' : 'Pour t = ½, prends le milieu de chaque segment du polygone de contrôle.');
  const action = toolButton(tangent ? 'Montrer la direction' : 'Tracer les premiers milieux');
  const reset = toolButton('Recommencer');
  const instructions = [
    ['Reprendre les milieux', 'Trois milieux donnent deux nouveaux segments. Reprends leurs milieux.'],
    ['Situer le point', 'Il reste deux points. Prends une dernière fois leur milieu.'],
    ['Construction terminée', 'Le dernier milieu se trouve sur la courbe. C’est son point au paramètre t = ½.'],
  ];
  let shown = false;
  let stage = 0;
  let previous = bezierPoints;

  function clear() {
    diagram.querySelectorAll('.jn-stage').forEach((item) => item.remove());
    previous = bezierPoints; stage = 0; shown = false;
    action.textContent = tangent ? 'Montrer la direction' : 'Tracer les premiers milieux';
    action.disabled = false;
    reset.disabled = true;
    status.textContent = tangent ? 'La tangente au départ s’appuie sur les deux premiers points de contrôle.' : 'Pour t = ½, prends le milieu de chaque segment du polygone de contrôle.';
  }

  action.addEventListener('click', () => {
    if (tangent && shown) return;
    const layer = document.createElementNS(svgNS, 'g');
    layer.setAttribute('class', 'jn-stage');
    if (tangent) {
      layer.innerHTML = '<path class="jn-ink jn-draw" pathLength="1" d="M44 140L83 30"/><path class="jn-tangent-arrow" d="M83 30l-1 13-9-3Z"/>';
      status.textContent = 'La courbe part de A0 dans la direction de A0 vers A1. La direction seule ne donne pas la norme du vecteur vitesse.';
      shown = true;
    } else {
      previous = midline(previous);
      layer.innerHTML = `${previous.length > 1 ? `<path class="jn-ink jn-draw" pathLength="1" d="${polyline(previous)}"/>` : ''}
        ${previous.map(([x, y]) => `<circle class="jn-dot jn-plot" cx="${x}" cy="${y}" r="${previous.length > 1 ? 4 : 7}"/>`).join('')}`;
      const [label, message] = instructions[stage++];
      action.textContent = label;
      status.textContent = message;
    }
    diagram.append(layer);
    reset.disabled = false;
    action.disabled = tangent || stage === instructions.length;
    if (action.disabled) reset.focus();
  });
  reset.addEventListener('click', () => { clear(); action.focus(); });
  reset.disabled = true;
  el.append(figure, controls(action, reset), status);
}

const lessons = {
  '1.7': ['Mesurer sur un plan', 'Sur le plan d’essai, mesure les côtés qui partent de B, puis l’angle entre eux. Vérifie l’échelle avant de passer au plan de l’énigme.', measuring],
  '2.6': ['Faire pivoter une carte', 'Observe le rayon OM sur ce croquis d’essai. Le centre et la distance au centre sont tes repères.', rotation],
  '5.1': ['Lire une hélice', 'Déplace le curseur en radians. Observe à la fois le tour autour de l’axe et le changement d’altitude.', helix],
  '6.8': ['Construire un point de Bézier', 'Rejoins les milieux successifs sur cette courbe d’essai pour retrouver la position au paramètre ½.', (el) => bezier(el, false)],
  '6.9': ['Lire la direction de départ', 'Observe comment les deux premiers points de contrôle orientent le départ de cette courbe d’essai.', (el) => bezier(el, true)],
};

export function geometryLesson(puzzleId) {
  const lesson = lessons[puzzleId];
  if (!Array.isArray(lesson)) return null;
  const [title, introduction, build] = lesson;
  const el = document.createElement('section');
  el.className = 'jn-lesson';
  el.setAttribute('aria-label', title);
  const note = document.createElement('p');
  note.className = 'jn-note';
  const portrait = document.createElement('span');
  portrait.className = 'jn-portrait';
  portrait.innerHTML = AV.jn;
  const speaker = document.createElement('strong');
  speaker.textContent = 'M. J. N.';
  note.append(speaker, document.createTextNode(` ${introduction}`));
  const heading = document.createElement('div');
  heading.className = 'jn-heading';
  heading.append(portrait, note);
  el.append(heading);
  build(el);
  return { title, el };
}
