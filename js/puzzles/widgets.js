// Énigmes interactives : plan mesurable (règle, rapporteur), interrogatoire, circuit.
import { ROBOTS, sayText } from './liars.js';
import { rot, solved } from './pipes.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');

// ---------- Plan du sous-sol ----------
export function measureWidget(g, tools) {
  const scale = 2;
  const { L1, L2, th, rot: rdeg } = g.e7;
  const phi = (90 - th / 2 + rdeg) * Math.PI / 180;
  const ph2 = phi + th * Math.PI / 180;
  const pts = {
    A: [L1 / scale * Math.cos(phi), -L1 / scale * Math.sin(phi)],
    B: [0, 0],
    C: [L2 / scale * Math.cos(ph2), -L2 / scale * Math.sin(ph2)],
  };
  const xs = Object.values(pts).map(([x]) => x);
  const ys = Object.values(pts).map(([, y]) => y);
  const minX = Math.min(...xs) - 2.5, maxX = Math.max(...xs) + 2.5;
  const minY = Math.min(...ys) - 2.5, maxY = Math.max(...ys) + 3.5;
  const wrap = document.createElement('section');
  wrap.className = 'measure';
  wrap.setAttribute('aria-label', 'Outils de mesure du plan');
  const toolsBar = document.createElement('div');
  toolsBar.className = 'toolpick';
  const pointBar = document.createElement('div');
  pointBar.className = 'measure-points';
  const hint = document.createElement('p');
  hint.className = 'mhint';
  hint.setAttribute('role', 'status');
  hint.textContent = 'Choisissez la règle ou le rapporteur.';
  const log = document.createElement('ul');
  log.className = 'mlog';
  log.setAttribute('aria-label', 'Relevé de mesures');
  log.setAttribute('aria-live', 'polite');

  const svg = el('svg', { viewBox: `${minX} ${minY} ${maxX - minX} ${maxY - minY}`, class: 'plan', 'aria-hidden': 'true' });
  for (let x = Math.ceil(minX); x <= maxX; x++) el('line', { x1: x, y1: minY, x2: x, y2: maxY, class: 'grid' }, svg);
  for (let y = Math.ceil(minY); y <= maxY; y++) el('line', { x1: minX, y1: y, x2: maxX, y2: y, class: 'grid' }, svg);
  el('polyline', { points: Object.values(pts).join(' '), class: 'path' }, svg);
  const layer = el('g', {}, svg);
  const marks = new Map();
  const buttons = new Map();
  const measurements = new Map();
  const modes = {
    regle: ['Règle', 'Sélectionnez B et l’extrémité du côté à mesurer, A ou C.'],
    rapporteur: ['Rapporteur', 'Sélectionnez A, B (le sommet), puis C.'],
  };
  let mode = null;
  let selected = [];

  function selectMode(next) {
    mode = next;
    selected = [];
    for (const button of toolsBar.children) {
      const active = button.dataset.m === mode;
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
    }
    refreshPoints();
  }

  function refreshPoints(message = mode ? modes[mode][1] : 'Choisissez la règle ou le rapporteur.') {
    for (const [point, button] of buttons) {
      const active = selected.includes(point);
      button.setAttribute('aria-pressed', String(active));
      marks.get(point).classList.toggle('selected', active);
    }
    hint.textContent = message;
  }

  function record(key, value, draw) {
    if (!measurements.has(key)) {
      draw();
      const row = document.createElement('li');
      row.textContent = value;
      log.appendChild(row);
      measurements.set(key, row);
    }
    selected = [];
    refreshPoints(value);
  }

  function selectPoint(point) {
    if (!mode) { refreshPoints(); return; }
    if (selected.includes(point)) return;
    if (mode === 'regle') {
      selected.push(point);
      if (selected.length === 1) {
        refreshPoints(`Point ${point} sélectionné. Choisissez l’autre extrémité du côté.`);
        return;
      }
      const other = selected.find((key) => key !== 'B');
      if (!selected.includes('B')) {
        selected = [];
        refreshPoints('AC est la distance à calculer. Mesurez BA et BC.');
        return;
      }
      const [x, y] = pts[other];
      const name = `B${other}`;
      record(name, `${name} = ${f1(Math.hypot(x, y))} cm sur le plan`, () => {
        el('line', { x1: 0, y1: 0, x2: x, y2: y, class: 'mline measure-trace', pathLength: 1 }, layer);
      });
      return;
    }

    const expected = ['A', 'B', 'C'][selected.length];
    if (point !== expected) {
      refreshPoints(`Sélectionnez ${expected}${expected === 'B' ? ', le sommet' : ''}.`);
      return;
    }
    selected.push(point);
    if (selected.length < 3) {
      const next = selected.length === 1 ? 'B, le sommet' : 'C';
      refreshPoints(`Point ${point} sélectionné. Sélectionnez ${next}.`);
      return;
    }

    const a1 = Math.atan2(pts.A[1], pts.A[0]);
    const a2 = Math.atan2(pts.C[1], pts.C[0]);
    const r = 1.8;
    record('ABC', `Angle ABC = ${th}°`, () => {
      el('path', {
        d: `M ${r * Math.cos(a1)} ${r * Math.sin(a1)} A ${r} ${r} 0 0 0 ${r * Math.cos(a2)} ${r * Math.sin(a2)}`,
        class: 'marc measure-trace', pathLength: 1,
      }, layer);
    });
  }

  for (const [key, [label]] of Object.entries(modes)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.dataset.m = key;
    button.disabled = !tools.includes(key);
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => selectMode(key);
    toolsBar.appendChild(button);
  }
  for (const [key, [x, y]] of Object.entries(pts)) {
    const dot = el('circle', { cx: x, cy: y, r: .38, class: 'pt' }, svg);
    marks.set(key, dot);
    const name = el('text', { x: x + .5, y: y - .35, class: 'ptl' }, svg);
    name.textContent = key;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = key;
    button.setAttribute('aria-label', `Point ${key}`);
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => selectPoint(key);
    buttons.set(key, button);
    pointBar.appendChild(button);
  }
  svg.addEventListener('click', (event) => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    const nearest = Object.entries(pts)
      .map(([key, [x, y]]) => [key, Math.hypot(local.x - x, local.y - y)])
      .sort((a, b) => a[1] - b[1])[0];
    if (nearest[1] < 2.2) selectPoint(nearest[0]);
  });
  const legend = document.createElement('small');
  legend.className = 'measure-legend';
  legend.textContent = 'Échelle du plan. 1 cm représente 2 m.';
  wrap.append(toolsBar, hint, svg, pointBar, legend, log);
  return { el: wrap };
}

// ---------- Interrogatoire ----------
export function liarsWidget(g, onPick, data = g.e4, names = ROBOTS, word = 'le complice') {
  const wrap = document.createElement('div'); wrap.className = 'liars';
  const colors = ['#e76f51', '#e9c46a', '#8ab17d', '#9b8ec4'];
  data.stmts.forEach((s, i) => {
    const b = document.createElement('button'); b.className = 'robotcard'; b.style.setProperty('--c', colors[i]);
    b.innerHTML = `<span class="rface">◉◉</span><b>${names[i]}</b><span>« ${sayText(s, i, names).replace(/([Ll])e complice/g, (m, l) => (l === 'L' ? word[0].toUpperCase() + word.slice(1) : word)).replace(/complices/g, word.replace(/^le |^la /, '') + 's')} »</span>`;
    b.onclick = () => onPick(i); wrap.appendChild(b);
  });
  return { el: wrap };
}

// ---------- Circuit ----------
export function pipesWidget(g, onSolved, data = g.e8) {
  const { W, H, r0, r1 } = data; const tiles = data.tiles.map((r) => r.slice());
  const wrap = document.createElement('div'); wrap.className = 'pipes';
  const svg = el('svg', { viewBox: `-1 0 ${W + 2} ${H}`, class: 'pipesvg' });
  el('rect', { x: -1, y: r0 + 0.35, width: 1, height: 0.3, class: 'io' }, svg); el('rect', { x: W, y: r1 + 0.35, width: 1, height: 0.3, class: 'io' }, svg);
  const tIn = el('text', { x: -0.95, y: r0 + 0.25, class: 'iot' }, svg); tIn.textContent = 'IN';
  const tOut = el('text', { x: W + 0.05, y: r1 + 0.25, class: 'iot' }, svg); tOut.textContent = 'OUT';
  let done = false;
  const paint = (gT, m) => {
    while (gT.childNodes.length > 1) gT.removeChild(gT.lastChild);
    el('circle', { cx: 0.5, cy: 0.5, r: 0.11, class: 'tp' }, gT);
    if (m & 1) el('rect', { x: 0.39, y: 0, width: 0.22, height: 0.5, class: 'tp' }, gT);
    if (m & 2) el('rect', { x: 0.5, y: 0.39, width: 0.5, height: 0.22, class: 'tp' }, gT);
    if (m & 4) el('rect', { x: 0.39, y: 0.5, width: 0.22, height: 0.5, class: 'tp' }, gT);
    if (m & 8) el('rect', { x: 0, y: 0.39, width: 0.5, height: 0.22, class: 'tp' }, gT);
  };
  const draw = () => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const gT = el('g', { class: 'tile', transform: `translate(${x} ${y})`, 'data-x': x, 'data-y': y }, svg);
      el('rect', { x: 0.03, y: 0.03, width: 0.94, height: 0.94, rx: 0.08, class: 'tbg' }, gT);
      paint(gT, tiles[y][x]);
      gT.addEventListener('click', () => {
        if (done) return; tiles[y][x] = rot(tiles[y][x]); paint(gT, tiles[y][x]);
        if (solved(tiles, r0, r1)) { done = true; svg.classList.add('ok'); setTimeout(() => onSolved(), 600); }
      });
    }
  };
  draw(); wrap.appendChild(svg);
  return { el: wrap };
}

// ---------- Carré magique : toucher une case pour faire défiler les nombres ----------
export function magicWidget(data, onSolved) {
  const { grid, given, nums, sum } = data; const cur = grid.map((v, i) => (given[i] ? v : null));
  const wrap = document.createElement('div'); wrap.className = 'magic';
  const g = document.createElement('div'); g.className = 'mgrid'; wrap.appendChild(g);
  const info = document.createElement('p'); info.className = 'mhint'; wrap.appendChild(info);
  const ok = () => { if (cur.some((v) => v == null)) return false; const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]; return new Set(cur).size === 9 && L.every((l) => l.reduce((a, i) => a + cur[i], 0) === sum); };
  const draw = () => {
    g.innerHTML = '';
    cur.forEach((v, i) => { const b = document.createElement('button'); b.className = 'mcell' + (given[i] ? ' given' : ''); b.textContent = v ?? ''; if (!given[i]) b.onclick = () => { const free = nums; const k = v == null ? 0 : (free.indexOf(v) + 1); cur[i] = k >= free.length ? null : free[k]; draw(); }; g.appendChild(b); });
    info.textContent = `Toucher une case vide pour faire défiler : ${nums.join(', ')}. Chaque ligne, colonne et diagonale doit valoir ${sum}.`;
    if (ok()) { g.classList.add('ok'); setTimeout(onSolved, 500); }
  };
  draw(); return { el: wrap };
}

// ---------- Interrupteurs (« lights out ») ----------
export function lightsWidget(data, onSolved) {
  const n = data.n; const st = data.start.slice(); let done = false;
  const wrap = document.createElement('div'); wrap.className = 'lights';
  const g = document.createElement('div'); g.className = 'lgrid'; g.style.gridTemplateColumns = `repeat(${n}, 1fr)`; wrap.appendChild(g);
  const draw = () => {
    g.innerHTML = '';
    st.forEach((v, i) => { const b = document.createElement('button'); b.className = 'lamp' + (v ? ' on' : ''); b.onclick = () => { if (done) return; const r = Math.floor(i / n), c = i % n; [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < n && cc >= 0 && cc < n) st[rr * n + cc] ^= 1; }); draw(); if (st.every((x) => !x)) { done = true; g.classList.add('ok'); setTimeout(onSolved, 500); } }; g.appendChild(b); });
  };
  draw(); return { el: wrap };
}
