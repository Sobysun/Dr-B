// Sauvez Dr B. ! — enquête mathématique dans un campus fictif.
import { level1 } from './levels/level1.js';
import { level2 } from './levels/level2.js';
import { level3 } from './levels/level3.js';
import { level4 } from './levels/level4.js';
import { level5 } from './levels/level5.js';
import { level6 } from './levels/level6.js';
import { LIBRARY } from './levels/library.js';
import * as Store from './engine/state.js';
import { codeFrom, normId, ALPHA } from './engine/rng.js';
// N° de partie : tiré au hasard à la création, il personnalise les données et signe les certificats.
const newGameId = () => { const a = new Uint32Array(8); crypto.getRandomValues(a); const c = [...a].map((x) => ALPHA[x % 32]).join(''); return c.slice(0, 4) + '-' + c.slice(4); };
import { wrongLine, rightLine, TOOLS } from './engine/sigma.js';
import { AV, NAMES } from './engine/avatars.js';
import { evaluate } from './engine/calc.js';
import { fmt, parseNum, parseTime } from './engine/num.js';
import { keypad } from './engine/keypad.js';
import { sfx, setSound } from './engine/sound.js';
import { CAMPUS } from './engine/campus-data.js';
import { campusArt } from './engine/campus-art.js';
import { campusOverview, campusStation } from './engine/campus.js';
import { playIntro, playPassage } from './engine/cinematics.js';
import { geometryLesson } from './engine/geometry.js';
import { measureWidget, liarsWidget, pipesWidget, magicWidget, lightsWidget } from './puzzles/widgets.js';
import { PROF_HASH } from './config.js';
import { ANSWERS, lightsSolution } from './levels/answers.js';
import { ROBOTS } from './puzzles/liars.js';
const isProf = () => !!(S && S.prof);

level1.keys = (g) => ({ K1: g.K1, K2: g.K2, K3: g.K3, K4: g.K4 });
const LEVELS = { 1: level1, 2: level2, 3: level3, 4: level4, 5: level5, 6: level6 };
const NW = 6;
const ALL = Object.values(LEVELS).flatMap((l) => l.puzzles);
const worldOf = (pid) => +String(pid).split('.')[0];
// Valeurs d'un monde : la chaîne part du monde 1, avec les essais « officiels » de la partie.
function genWorld(n, att = S.att) {
  let prev = {};
  for (let k = 1; k < n; k++) prev = LEVELS[k].keys(LEVELS[k].gen(S.id, S.att, prev), prev);
  return LEVELS[n].gen(S.id, att, prev);
}
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const val = (x, g) => (typeof x === 'function' ? x(g) : x);
// Texte de dialogue : **gras** et retours à la ligne
const rich = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
function math(html) {
  const k = window.katex; if (!k) return html;
  const r = (t, d) => { try { return k.renderToString(t, { displayMode: d, throwOnError: false }); } catch { return t; } };
  return html.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => r(t, true)).replace(/\$([^$\n]+?)\$/g, (_, t) => r(t, false));
}

let S = null, L = null, G = null;
const persist = () => { if (S) Store.save(S); };
function toast(msg, ms = 2200) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => (t.hidden = true), ms); }
const show = (id) => { ['map', 'env'].forEach((s) => ($(s).hidden = s !== id)); if (id !== 'env' && typeof keepAwake === 'function') keepAwake(false); };

// ---------- Étoiles ----------
function starsFor(id) {
  if (!S.solved[id]) return 0;
  const h = S.hints[id] || 0, e = (S.errorsAtSolve && S.errorsAtSolve[id]) ?? S.errors[id] ?? 0;
  return h === 0 && e <= 1 ? 3 : h <= 1 && e <= 3 ? 2 : 1;
}
const totalStars = () => ALL.reduce((a, p) => a + starsFor(p.id), 0);
const worldStars = (n) => LEVELS[n].puzzles.reduce((a, p) => a + starsFor(p.id), 0);
const worldHints = (n) => LEVELS[n].puzzles.reduce((a, p) => a + (S.hints[p.id] || 0), 0);
const scoreRules = `<ul class="score-rules">
  <li><strong>3 étoiles</strong> · Aucun indice, au plus 1 erreur de calcul.</li>
  <li><strong>2 étoiles</strong> · Au plus 1 indice et au plus 3 erreurs de calcul.</li>
  <li><strong>1 étoile</strong> · Énigme résolue dans les autres cas.</li>
</ul>`;

// ---------- Campus et dossiers ----------
let selectedWorld = null;
const mapPositions = new Map();
let visiting = false;

function currentId() {
  for (let w = 1; w <= NW; w++) {
    const puzzle = LEVELS[w].puzzles.find(({ id }) => !S.solved[id]);
    if (puzzle) return puzzle.id;
    if (!S.completed.includes(w)) return 'boss' + w;
  }
  return null;
}

function numberFor(id) {
  return id.startsWith('boss') ? Number(id.slice(4)) : worldOf(id);
}

function renderMap(world = selectedWorld, focusId = null) {
  const focusWorld = selectedWorld;
  selectedWorld = world;
  curPad = null;
  show('map');
  const activeId = currentId();
  const activeWorld = activeId ? numberFor(activeId) : NW;
  const currentPuzzle = ALL.find(({ id }) => id === activeId);
  const current = activeId ? {
    id: activeId,
    number: activeWorld,
    action: currentPuzzle ? `Reprendre · ${currentPuzzle.title}` : CAMPUS[activeWorld].gate,
  } : null;
  const rooms = Object.values(LEVELS).map(({ n: number, puzzles }) => ({
    number,
    count: puzzles.filter(({ id }) => S.solved[id]).length,
    total: puzzles.length,
    state: S.completed.includes(number) ? 'completed' : number === activeWorld ? 'active' : isProf() ? 'available' : 'locked',
  }));
  const inner = $('mapInner');
  $('mapAv').innerHTML = AV.sigma;
  $('mapName').textContent = S.name + (isProf() ? ' · Mode prof' : '');
  $('mapStars').textContent = `★ ${totalStars()} / ${ALL.length * 3}`;
  if (world) {
    const room = rooms[world - 1];
    const makeStep = (id, rank, title, done, unlocked) => ({
      id, rank, title,
      state: done ? 'completed' : id === activeId ? 'active' : unlocked ? 'available' : 'locked',
      detail: done ? id.startsWith('boss') ? 'Certificat' : `${starsFor(id)} ★ · Rejouer` : id === activeId ? 'À faire' : unlocked ? 'Ouvrir' : 'Verrouillée',
    });
    const steps = LEVELS[world].puzzles.map(({ id, title }, index) => makeStep(id, index + 1, title, S.solved[id], isProf()));
    steps.push(makeStep('boss' + world, 'FIN', CAMPUS[world].gate, S.completed.includes(world), isProf()));
    inner.innerHTML = campusStation(world, steps, {
      count: room.count, total: room.total, closed: room.state === 'locked',
      completion: room.state === 'completed', current: world === activeWorld ? current : null,
    });
  } else {
    inner.innerHTML = campusOverview(rooms, current);
  }
  const scroller = $('mapScroll');
  const goTo = (to) => {
    mapPositions.set(world, scroller.scrollTop);
    renderMap(to);
  };
  inner.querySelectorAll('[data-world]').forEach((button) => {
    button.onclick = () => goTo(Number(button.dataset.world));
  });
  const returnButton = inner.querySelector('[data-campus]');
  if (returnButton) returnButton.onclick = () => goTo(null);
  const replayButton = inner.querySelector('[data-replay]');
  if (replayButton) replayButton.onclick = () => campusExit(world, true);
  inner.querySelectorAll('[data-id]').forEach((button) => {
    button.onclick = () => {
      mapPositions.set(world, scroller.scrollTop);
      onNode(button.dataset.id);
    };
  });

  requestAnimationFrame(() => {
    if (selectedWorld !== world || $('map').hidden) return;
    const position = mapPositions.get(world);
    scroller.scrollTop = position ?? 0;
    if (!$('modal').hidden) return;
    if (focusId) {
      const row = inner.querySelector(`.step-row[data-id="${focusId}"]`);
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'nearest' });
    } else if (world !== focusWorld) {
      const target = world ? inner.querySelector('h1') : inner.querySelector(`[data-world="${focusWorld}"]`);
      if (target) { target.tabIndex = world ? -1 : 0; target.focus({ preventScroll: true }); }
    }
  });
}
function giveTool(t) { if (!S.tools.includes(t)) S.tools.push(t); }

async function onNode(id) {
  if (visiting) return;
  sfx('tap');
  if (id.startsWith('boss')) {
    const w = numberFor(id);
    if (S.completed.includes(w)) return openCert(w);
    if (currentId() === id || isProf()) return finishLevel(w);
    toast('Résolvez d’abord les énigmes de ce lieu.');
    return;
  }
  const p = ALL.find((q) => q.id === id);
  if (!p) return;
  if (!isProf() && !S.solved[id] && id !== currentId()) {
    toast('Résolvez d’abord l’énigme en cours.');
    return;
  }
  const miss = (p.needs || []).find((t) => !S.tools.includes(t));
  if (miss && !isProf()) { toast(`Il vous faut cet outil : ${TOOLS[miss].name}`); return; }
  const w = worldOf(id);
  if (w > 1 && !S.seen['intro' + w]) {
    visiting = true;
    try {
      await playPassage({ from: w, to: null, arrival: true, title: CAMPUS[w].arrivalTitle, lines: CAMPUS[w].arrival, action: 'Commencer les énigmes', format: math });
      S.seen['intro' + w] = true;
      persist();
    } finally { visiting = false; }
  }
  openEnv(p);
}

// ---------- Environnement d'une énigme ----------
function backToMap() {
  sfx('tap');
  if (history.state?.e) history.back();
  else renderMap(selectedWorld, curPuzzle?.id);
}

function openEnv(p) {
  const same = openEnv.same;
  L = LEVELS[worldOf(p.id)];
  if (!openEnv.same) {
    if (S.solved[p.id]) { // énigme déjà réussie : entraînement avec de nouvelles valeurs, sans toucher à la suite
      S.prac[p.id] = (S.prac[p.id] || 0) + 1; G = genWorld(L.n, { ...S.att, [p.id]: 'p' + S.prac[p.id] });
    } else { // nouvel essai : nouvelles valeurs à chaque réouverture
      if (S.opened[p.id]) S.att[p.id] = ((S.att[p.id] || 0) + 1) % 32;
      S.opened[p.id] = true; G = genWorld(L.n);
    }
    persist();
  }
  openEnv.same = false; curPuzzle = p;
  selectedWorld = L.n;
  const attempt = activeAttempt = Symbol();
  keepAwake(true);
  sfx('open'); if ($('env').hidden && !openEnv.noPush) history.pushState({ e: 1 }, ''); openEnv.noPush = false; show('env');
  const idx = L.puzzles.indexOf(p) + 1;
  $('eNum').textContent = `${CAMPUS[L.n].code} · Énigme ${idx} sur ${L.puzzles.length}`; $('eTitle').textContent = p.title;
  $('eCalc').hidden = false; curPad = null;
  $('env').dataset.puzzle = p.id;
  $('env').style.setProperty('--department', CAMPUS[L.n].color);
  $('eScene').innerHTML = campusArt(L.n);
  const done = !!S.solved[p.id], card = $('eCard');
  const notes = (S.postits && S.postits[p.id]) || [];
  card.innerHTML = `
    <div class="drawers"><button data-d="enigme" class="on">📜 Énigme</button><button data-d="postit">🗒️ Post-it</button><button data-d="aide">💡 Aide</button>${isProf() ? '<button data-d="sol" class="dsol">🔑 Solution</button>' : ''}</div>
    <div class="dpane" id="dp-enigme">
      <div class="story2"><span class="sav">${AV[p.storyWho || 'sigma']}</span><span>${math(rich(val(p.story, G)))}</span></div>
      <span class="chip">${esc(LIBRARY[p.notion]?.title || 'Énigme')}</span>${done ? `<span class="goalstars">${'⭐'.repeat(starsFor(p.id))}</span>` : ''}
      <div class="stmt">${math(val(p.statement, G))}</div>
      <div id="geometry-lesson"></div><div id="pw"></div>
      ${p.art ? `<details class="case-document"><summary>Voir le croquis de l’énigme</summary><div>${p.art(G)}</div></details>` : ''}
    </div>
    <div class="dpane" id="dp-postit" hidden>
      <p class="phelp">L'essentiel pour résoudre, sans chercher dans l'énoncé.</p>
      <div class="postits">${(p.postits ? p.postits(G) : []).map((t, k) => `<div class="pi" style="--r:${(k % 3 - 1) * 1.6}deg">${math(t)}</div>`).join('')}
      ${notes.map((t, k) => `<div class="pi mine" style="--r:${(k % 2 ? 1 : -1) * 1.4}deg">${esc(t)}<button class="pdel" data-k="${k}" aria-label="Retirer">✕</button></div>`).join('')}</div>
      ${S.tools.includes('crayon') ? '<div class="padd"><input id="pinput" maxlength="80" placeholder="Écrire mon post-it… (ex. Δ = 49)"><button class="btn" id="padd">Coller ✏️</button></div>' : ''}
    </div>
    <div class="dpane" id="dp-aide" hidden>
      <div class="aidebtns"><button class="pill" id="pl">📚 Fiche de cours · gratuite</button>${S.tools.includes('crayon') ? '<button class="pill" id="pn">📓 Carnet</button>' : ''}</div>
      <details class="aide-score"><summary>Barème des étoiles</summary>${scoreRules}</details>
      <p class="phelp">${done ? 'Les indices d’entraînement sont gratuits.' : 'Les indices révélés comptent dans le barème. La calculatrice SIGMA est gratuite.'}</p>
      <button class="pill" id="ph"></button>
      <div id="hs" aria-live="polite"></div>
    </div>
    ${isProf() ? `<div class="dpane" id="dp-sol" hidden>${profSolution(p)}</div>` : ''}
    <div class="answer"><div id="fb" role="status"></div><div id="kpw"></div></div>`;
  const panes = ['enigme', 'postit', 'aide'].concat(isProf() ? ['sol'] : []);
  const open = (d) => { panes.forEach((x) => ($('dp-' + x).hidden = x !== d)); card.querySelectorAll('.drawers button').forEach((b) => b.classList.toggle('on', b.dataset.d === d)); sfx('tap'); };
  card.querySelectorAll('.drawers button').forEach((b) => (b.onclick = () => open(b.dataset.d)));
  const hs = $('hs');
  const hintButton = $('ph');
  const numberOfHints = p.hints.length;
  let shown = Math.min(S.hints[p.id] || 0, numberOfHints);
  const addHint = (i) => hs.insertAdjacentHTML('beforeend', `<div class="hint">${math(esc(val(p.hints[i], G)))}</div>`);
  const updateHintButton = () => {
    hintButton.disabled = shown >= numberOfHints;
    hintButton.textContent = hintButton.disabled ? 'Tous les indices sont affichés' : `Révéler l’indice ${shown + 1} sur ${numberOfHints}`;
  };
  for (let i = 0; i < shown; i++) addHint(i);
  updateHintButton();
  hintButton.onclick = () => {
    if (shown >= numberOfHints) return;
    addHint(shown++);
    if (!done) { S.hints[p.id] = shown; persist(); }
    sfx('tap');
    updateHintButton();
  };
  $('pl').onclick = () => openFiche(p.notion);
  if ($('pn')) $('pn').onclick = openCarnet;
  const addNote = () => { const v = $('pinput').value.trim(); if (!v) return; S.postits = S.postits || {}; (S.postits[p.id] = S.postits[p.id] || []).push(v); persist(); sfx('tool'); reopen('postit'); };
  if ($('padd')) { $('padd').onclick = addNote; $('pinput').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') addNote(); }; }
  card.querySelectorAll('.pdel').forEach((b) => (b.onclick = () => { S.postits[p.id].splice(+b.dataset.k, 1); persist(); reopen('postit'); }));
  const reopen = (d) => { const keep = curPad; openEnvSame(p, d); void keep; };
  $('eBack').onclick = backToMap;
  const lesson = geometryLesson(p.id);
  if (lesson) {
    const entry = document.createElement('details');
    entry.className = 'lesson-entry';
    const title = document.createElement('summary');
    title.textContent = 'M. J. N. · ' + lesson.title;
    entry.append(title, lesson.el);
    $('geometry-lesson').appendChild(entry);
  }
  const submit = (v) => {
    if (activeAttempt === attempt && !$('env').hidden && $('win').hidden) checkAnswer(p, v);
  };
  if (p.kind === 'measure') $('pw').appendChild(measureWidget(G, S.tools).el);
  if (p.kind === 'liars') {
    $('pw').appendChild(liarsWidget(G, (i) => submit({ pick: i }), p.data ? G[p.data] : G.e4, p.names, p.word).el);
  }
  if (p.kind === 'pipes') $('pw').appendChild(pipesWidget(G, () => submit({ solved: true }), p.data ? G[p.data] : G.e8).el);
  if (p.kind === 'magic') $('pw').appendChild(magicWidget(G[p.data], () => submit({ solved: true })).el);
  if (p.kind === 'lights') $('pw').appendChild(lightsWidget(G[p.data], () => submit({ solved: true })).el);
  if (p.inputs) { curPad = keypad(p.inputs, submit); $('kpw').appendChild(curPad.el); card.querySelectorAll('.dpane, .drawers').forEach((d) => d.addEventListener('click', () => curPad && curPad.collapse())); } else card.querySelector('.answer').classList.add('empty');
  if ($('profOk')) $('profOk').onclick = () => submit({ testSkip: true });
  if (done) $('fb').innerHTML = '<div class="hint small">✔ Déjà résolue : vous pouvez la refaire pour vous entraîner.</div>';
  if (!same) $('eTitle').focus({ preventScroll: true });
}
// Tiroir « Solution » du mode prof : réponses attendues, démarche (indices), validation directe.
function profSolution(p) {
  let ans = '';
  const A = ANSWERS[p.id] ? ANSWERS[p.id](G) : {};
  if (p.inputs) ans = `<ul class="dl">${p.inputs.map((f) => `<li>${esc(f.label)} : <b>${esc(String(A[f.key] ?? '?'))}</b></li>`).join('')}</ul>`;
  else if (p.kind === 'liars') ans = `<p>Complice (le seul qui ment) : <b>${esc((p.names || ROBOTS)[A.pick])}</b></p>`;
  else if (p.kind === 'magic') { const m = G[p.data]; ans = `<table class="soltab">${[0, 1, 2].map((r) => `<tr>${[0, 1, 2].map((c) => `<td class="${m.given[r * 3 + c] ? 'giv' : ''}">${m.grid[r * 3 + c]}</td>`).join('')}</tr>`).join('')}</table><p class="phelp">Somme magique : ${m.sum}.</p>`; }
  else if (p.kind === 'lights') { const s = lightsSolution(G[p.data]) || []; ans = `<p>Toucher les cases marquées ● (dans n'importe quel ordre) :</p><table class="soltab">${[0, 1, 2].map((r) => `<tr>${[0, 1, 2].map((c) => `<td>${s[r * 3 + c] ? '●' : ''}</td>`).join('')}</tr>`).join('')}</table>`; }
  else if (p.kind === 'pipes') { const d = p.data ? G[p.data] : G.e8; ans = `<p>Position finale des dalles :</p>${pipesSVG(d)}`; }
  else if (p.kind === 'measure') ans = '<p>Voir la réponse ci-dessus.</p>';
  const method = p.hints.map((h) => `<li>${math(esc(val(h, G)))}</li>`).join('');
  return `<p class="lab">Réponse attendue</p>${ans}<p class="lab">Démarche (les 3 indices)</p><ol class="steps">${method}</ol><button class="btn" id="profOk">✔ Valider l'énigme (prof)</button>`;
}
function pipesSVG({ W, H, r0, r1, solution }) {
  const c = 34; let g = '';
  solution.forEach((row, y) => row.forEach((m, x) => {
    const cx = x * c + c / 2, cy = y * c + c / 2;
    g += `<rect x="${x * c + 1}" y="${y * c + 1}" width="${c - 2}" height="${c - 2}" rx="5" fill="#f3eefc"/>`;
    [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]].forEach(([b, dx, dy]) => { if (m & b) g += `<line x1="${cx}" y1="${cy}" x2="${cx + dx * c / 2}" y2="${cy + dy * c / 2}" stroke="#6a3fd0" stroke-width="7" stroke-linecap="round"/>`; });
  }));
  return `<svg class="schema" viewBox="-30 0 ${W * c + 60} ${H * c}" style="max-width:280px">${g}<text x="-28" y="${r0 * c + c / 2 + 4}" font-size="11" font-weight="700">IN</text><text x="${W * c + 2}" y="${r1 * c + c / 2 + 4}" font-size="11" font-weight="700">OUT</text></svg>`;
}
// Réaffiche la même énigme sur un tiroir donné, sans toucher à l'historique.
function openEnvSame(p, d) {
  const st = history.state; openEnv.noPush = true; openEnv.same = true;
  openEnv(p); if (d) document.querySelector(`.drawers [data-d="${d}"]`).click();
  void st;
}

function checkAnswer(p, values) {
  const testPass = isProf() && values.testSkip;
  if (!testPass && p.inputs) {
    const missing = p.inputs.find(({ key }) => !String(values[key] ?? '').trim());
    const invalid = missing || p.inputs.find(({ key, kind }) => !Number.isFinite((kind === 'time' ? parseTime : parseNum)(values[key])));
    if (invalid) {
      const example = invalid.kind === 'time' ? '7 h 25' : '4,5';
      showFeedback(missing ? `Renseignez le champ « ${invalid.label} ».` : `Vérifiez le format de « ${invalid.label} » (ex. ${example}).`, 'format');
      curPad?.select(invalid.key);
      return;
    }
  }
  if (testPass || p.check(values, G)) {
    const first = !S.solved[p.id];
    if (first) {
      S.solved[p.id] = true; S.errorsAtSolve = S.errorsAtSolve || {}; S.errorsAtSolve[p.id] = S.errors[p.id] || 0;
      if (p.reward) giveTool(p.reward);
      if (p.carnet) S.carnet = { ...(S.carnet || {}), ...p.carnet(G) };
      persist();
    }
    winScreen(p, first);
  } else {
    sfx('wrong');
    if (!S.solved[p.id]) { S.errors[p.id] = (S.errors[p.id] || 0) + 1; persist(); }
    showFeedback(p.partial?.(values, G) || wrongLine(S.errors[p.id] || 1, S.settings.gentle));
  }
}

function showFeedback(message, type = 'bad') {
  const feedback = $('fb');
  feedback.closest('.answer').classList.remove('empty');
  feedback.innerHTML = `<div class="fb ${type}">${AV.sigma}<span>${esc(message)}</span></div>`;
  feedback.scrollIntoView({ block: 'nearest' });
}

function winScreen(p, first) {
  sfx('win');
  const n = starsFor(p.id) || 1, w = $('win'); w.hidden = false;
  const puzzles = LEVELS[worldOf(p.id)].puzzles;
  const next = first ? puzzles[puzzles.indexOf(p) + 1] : null;
  const nextLabel = p.id === '1.1' ? 'Examiner le tiroir' : next && `Suivante · ${next.title}`;
  const reward = first && p.reward ? TOOLS[p.reward] : null;
  const story = first && p.success ? p.success.map(([who, t]) => `<div class="say">${AV[who] || AV.narr}<span>${rich(val(t, G))}</span></div>`).join('') : `<div class="say">${AV.sigma}<span>${esc(rightLine(S.settings.gentle))}</span></div>`;
  w.dataset.puzzle = p.id;
  w.innerHTML = `<div class="winbox" role="dialog" aria-modal="true" aria-labelledby="win-title"><div class="winart">${campusArt(worldOf(p.id))}<div class="case-unlock" aria-hidden="true"><i></i><i></i></div></div>
    <h2 id="win-title">${p.id === '1.1' ? 'Tablette déverrouillée' : 'Énigme résolue'}</h2><div class="bigstars" aria-label="${n} étoiles sur 3"><span>⭐</span><span>⭐</span><span>⭐</span></div>
    <div class="winstory">${story}</div>
    ${reward ? `<div class="reward">${reward.icon} ${esc(reward.name)}<small>${rich(reward.when)}</small></div>` : ''}
    ${next ? `<button class="bigbtn" id="wnext">${esc(nextLabel)}</button>` : ''}
    <button class="${next ? 'win-map' : 'bigbtn'}" id="wgo">Retour au lieu</button></div>`;
  const box = w.querySelector('.winbox');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  [...w.querySelectorAll('.bigstars span')].slice(0, n).forEach((star, i) => {
    if (reduced) star.classList.add('on');
    else setTimeout(() => { if (!w.hidden && star.isConnected) { star.classList.add('on'); sfx('star'); } }, 350 + i * 280);
  });
  if (reward) setTimeout(() => { if (!w.hidden && box.isConnected) sfx('tool'); }, 1300);
  function leave() {
    w.hidden = true;
    syncOverlays();
  }
  $('wgo').onclick = () => { leave(); backToMap(); };
  if (next) $('wnext').onclick = () => { leave(); onNode(next.id); };
  syncOverlays();
  ($('wnext') || $('wgo')).focus();
}

// ---------- Carnet, bibliothèque, calculatrice, menu ----------
let modalCb = null;
let lastModalFocus = null;
function syncOverlays() {
  const inactive = !$('modal').hidden || !$('win').hidden;
  for (const id of ['map', 'env', 'start']) $(id).inert = inactive;
}
function openModal(html, onClose) {
  if ($('modal').hidden) {
    lastModalFocus = document.activeElement;
    history.pushState({ m: 1 }, '');
  }
  $('mcontent').innerHTML = html + '<button class="bigbtn alt mfoot" id="mfoot">Fermer</button>'; $('modal').hidden = false; modalCb = onClose || null;
  $('mclose').onclick = $('mfoot').onclick = () => closeModal();
  $('modal').onclick = (e) => { if (e.target === $('modal')) closeModal(); };
  syncOverlays();
  $('mclose').focus({ preventScroll: true });
}
function closeModal(cb, fromPop = false) {
  if ($('modal').hidden) return;
  $('modal').hidden = true; $('mcontent').innerHTML = '';
  syncOverlays();
  if (lastModalFocus?.isConnected) lastModalFocus.focus({ preventScroll: true });
  lastModalFocus = null;
  const c = cb || modalCb; modalCb = null; if (c) c();
  if (!fromPop && history.state && history.state.m) { ignorePop = true; history.back(); }
}
let ignorePop = false;
window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop = false; return; }
  if (!$('modal').hidden) { closeModal(null, true); return; }
  if (!$('env').hidden) { $('win').hidden = true; syncOverlays(); renderMap(selectedWorld, curPuzzle?.id); }
});
function ask(msg, yes = 'Oui') {
  return new Promise((res) => {
    openModal(`<h2>Confirmation</h2><p>${esc(msg)}</p><div class="actions"><button class="btn warn" id="qy">${yes}</button><button class="btn alt" id="qn">Annuler</button></div>`, () => res(false));
    $('qy').onclick = () => { modalCb = null; closeModal(); res(true); }; $('qn').onclick = () => { modalCb = null; closeModal(); res(false); };
  });
}
function openCarnet() {
  const entries = Object.values(S.carnet || {});
  openModal(`<h2>📓 Carnet</h2><div class="list">${entries.length ? entries.map((e) => `<div class="item">${esc(e)}</div>`).join('') : '<div class="item">Rien pour l\'instant. Les résultats importants s\'inscriront ici.</div>'}</div>
    <h3>Bloc-notes</h3>${S.tools.includes('crayon') ? `<textarea class="notes" id="notes" placeholder="Vos calculs, vos idées…">${esc(S.notes || '')}</textarea>` : '<p>Il vous faut un crayon.</p>'}`);
  const n = $('notes'); if (n) n.oninput = () => { S.notes = n.value; persist(); };
}
function unlockedNotions() { const set = new Set(); for (const p of ALL) { set.add(p.notion); if (!S.solved[p.id]) break; } return set; }
function openLibrary() {
  const un = unlockedNotions();
  openModal(`<h2>📚 Bibliothèque</h2><p>Une fiche s'ajoute à chaque nouvelle notion rencontrée.</p><div class="list">${Object.entries(LIBRARY).map(([k, f]) => un.has(k) ? `<button class="item link" data-k="${k}">📄 ${esc(f.title)}</button>` : '<div class="item locked">🔒 Fiche pas encore trouvée</div>').join('')}</div>`);
  document.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => openFiche(b.dataset.k, openLibrary)));
}
function openFiche(k, back) {
  const f = LIBRARY[k]; if (!f) return;
  openModal(`<h2>${esc(f.title)}</h2><div class="fiche">${math(f.body)}</div>${back ? '<div class="actions"><button class="btn alt" id="fb2">← Retour</button></div>' : ''}`);
  if (back) $('fb2').onclick = () => back();
}
let curPad = null;
let curPuzzle = null;
let activeAttempt = null;

// ---------- Anti-triche : quitter l'appli pendant une énigme = nouvelles valeurs ----------
// (Une page web ne peut pas bloquer les captures d'écran ; on masque l'énigme hors de l'appli
// et on la relance avec d'autres valeurs au retour.)
const inPuzzle = () => !isProf() && curPuzzle && !$('env').hidden && $('win').hidden && !S.solved[curPuzzle.id];
let wakeLock = null;
async function keepAwake(on) { // l'écran ne s'éteint pas pendant qu'on réfléchit
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => (wakeLock = null)); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    document.body.classList.add('veil');
    if (inPuzzle()) { S.left = curPuzzle.id; persist(); }
    return;
  }
  document.body.classList.remove('veil');
  if (S?.left) {
    const p = ALL.find((q) => q.id === S.left); S.left = null; persist();
    if (p && !S.solved[p.id] && !$('env').hidden) {
      if (!$('modal').hidden) closeModal();
      openEnv.noPush = true; openEnv(p);
      toast('Vous avez quitté l\'énigme : nouvelles valeurs !', 3500); sfx('wrong');
    }
  }
  if (!$('env').hidden) keepAwake(true);
});
function openCalc() {
  const keys = ['7', '8', '9', '÷', '(', '4', '5', '6', '×', ')', '1', '2', '3', '−', '^', '0', ',', 'π', '+', '√(', 'ln(', 'exp(', 'sin(', 'cos(', 'tan(', 'ans', 'e', 'C', '⌫', '='];
  openModal(`<h2>🧮 SIGMA</h2><div class="calc"><div class="cscreen"><div class="hist" id="ch"></div><div id="cr">0</div></div>
    <input id="ci" autocomplete="off" inputmode="none" placeholder="ex. ln(26/21)/10"><div class="keys">${keys.map((k) => `<button data-k="${k}" class="${k === '=' ? 'eq' : ''}">${k}</button>`).join('')}</div>
    <div class="actions">${curPad ? `<button class="btn" id="cuse">↵ Mettre le résultat dans « ${esc(curPad.label())} »</button>` : ''}<button class="btn alt" id="cdeg">Angles : ${S.deg === false ? 'radians' : 'degrés'}</button></div></div>`);
  const inp = $('ci'), res = $('cr'), hist = $('ch'); let ans = S.ans || 0;
  const run = () => { try { const v = evaluate(inp.value, { deg: S.deg !== false, ans }); ans = v; S.ans = v; S.ansShown = true; res.textContent = fmt(v, 8); hist.insertAdjacentHTML('beforeend', `<div>${esc(inp.value)} = ${fmt(v, 8)}</div>`); hist.scrollTop = 1e6; inp.value = ''; } catch (e) { res.textContent = e.message; } };
  inp.onkeydown = (e) => { if (e.key === 'Enter') run(); };
  document.querySelectorAll('.calc [data-k]').forEach((b) => (b.onclick = () => {
    sfx('key'); const k = b.dataset.k;
    if (k === '=') return run(); if (k === 'C') { inp.value = ''; return; } if (k === '⌫') { inp.value = inp.value.slice(0, -1); return; }
    inp.value += k;
  }));
  $('cdeg').onclick = () => { S.deg = S.deg === false; persist(); openCalc(); };
  if ($('cuse')) $('cuse').onclick = () => {
    if (!S.ansShown) { toast('Faites d\'abord un calcul.'); return; }
    curPad.put(fmt(ans, 6).replace('−', '−')); closeModal(); toast('Résultat placé dans la réponse. Vérifiez l\'arrondi demandé !', 3000);
  };
}
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (document.querySelector('#startbody .guide') && !$('gInst')) installGuide(startScreen); });
function openToolbox() {
  const articles = S.tools.filter((tool) => TOOLS[tool]).map((tool) => {
    const item = TOOLS[tool];
    return `<article class="item owned-tool"><h3>${item.icon} ${esc(item.name)}</h3><p>${rich(item.use)}</p><p>${rich(item.when)}</p></article>`;
  });
  openModal(`<h2>Outils obtenus</h2><div class="list">${articles.join('')}</div>`);
}
function openMenu() {
  const done = S.completed.length > 0;
  openModal(`<h2>☰ Menu</h2><div class="list">
    <div class="item"><b>${esc(S.name)}</b> · partie ${esc(S.id)}<br>Énigmes résolues : ${Object.keys(S.solved).length} · Étoiles : ${totalStars()}</div>
    ${S.completed.slice().sort((a, b) => a - b).map((w) => `<button class="item link" data-cert="${w}">🏅 Certificat — Monde ${w}</button>`).join('')}
    <button class="item link" id="mCode">💾 Code de sauvegarde (changer d'appareil)</button>
    ${standalone ? '' : '<button class="item link" id="mInst">📲 Installer l\'application</button>'}
    <button class="item link" id="mSnd">${S.settings.sound === false ? '🔈 Activer les sons' : '🔇 Couper les sons'}</button>
    <button class="item link" id="mGentle">${S.settings.gentle ? '😏 Rendre son mordant à SIGMA' : '🙂 SIGMA adouci'}</button>
    <button class="item link" id="mHelp">❓ Comment jouer</button>
    <button class="item link" id="mTools">Outils obtenus</button>
    <button class="item link" id="mIntro">Revoir la cinématique d’introduction</button>
    <button class="item link" id="mProf">${isProf() ? '🎓 Quitter le mode prof' : '🎓 Mode prof'}</button>
    <button class="item link" id="mReset">🗑 Recommencer à zéro</button></div>`);
  void done; document.querySelectorAll('[data-cert]').forEach((b) => (b.onclick = () => openCert(+b.dataset.cert)));
  $('mCode').onclick = () => { const c = Store.exportCode(S); openModal(`<h2>💾 Code de sauvegarde</h2><p>Copiez ce code et gardez-le. Sur un autre appareil : écran d'accueil → « Restaurer avec un code ».</p><div class="codebox">${c}</div><div class="actions"><button class="btn" id="cc">Copier</button></div>`); $('cc').onclick = async () => { try { await navigator.clipboard.writeText(c); toast('Copié !'); } catch { toast('Sélectionnez le code et copiez-le.'); } }; };
  if ($('mInst')) $('mInst').onclick = () => { closeModal(); installGuide(null, true); };
  $('mSnd').onclick = () => { S.settings.sound = S.settings.sound === false; setSound(S.settings.sound); persist(); openMenu(); };
  $('mGentle').onclick = () => { S.settings.gentle = !S.settings.gentle; persist(); toast(S.settings.gentle ? 'SIGMA sera plus douce.' : 'SIGMA retrouve son mordant.'); openMenu(); };
  $('mHelp').onclick = () => openModal(`<h2>❓ Comment jouer</h2><div class="fiche"><p>Résolvez les énigmes dans l’ordre. Prévoyez du papier, un crayon et une calculatrice, ou utilisez SIGMA dans le jeu.</p><p>Vos données sont personnalisées. Lorsque vous rouvrez une énigme, vous obtenez un nouveau tirage.</p>${scoreRules}<p>La fiche de cours et SIGMA sont gratuites. La progression est sauvegardée automatiquement.</p></div>`);
  $('mTools').onclick = openToolbox;
  $('mIntro').onclick = () => { closeModal(); void playIntro(); };
  $('mProf').onclick = () => {
    if (isProf()) { S.prof = false; persist(); closeModal(); renderMap(); toast('Mode prof désactivé.'); return; }
    openModal(`<h3>🎓 Mode prof</h3><p>Toutes les énigmes ouvertes, et un tiroir « Solution » dans chaque énigme.</p><input id="profCode" class="field" placeholder="Code prof" autocomplete="off" autocapitalize="characters"><div class="actions"><button class="btn" id="profGo">Activer</button></div><div id="profErr"></div>`);
    $('profCode').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') $('profGo').click(); };
    $('profGo').onclick = () => {
      if (codeFrom('PROF|' + $('profCode').value.trim().toUpperCase()) !== PROF_HASH) { $('profErr').innerHTML = '<p class="bad">Code incorrect.</p>'; sfx('wrong'); return; }
      S.prof = true; S.tools = [...new Set([...S.tools, ...Object.keys(TOOLS)])]; persist(); closeModal(); renderMap(); toast('🎓 Mode prof activé.'); sfx('win');
    };
  };
  $('mReset').onclick = async () => { if (await ask('Effacer toute la progression sur cet appareil ?', 'Effacer')) { Store.wipe(); location.reload(); } };
}
// Code du certificat : empreinte du n° de partie, du monde, du nombre d'indices et des étoiles du monde.
function certCode(level) {
  const hints = worldHints(level), stars = worldStars(level);
  return { hints, stars, code: codeFrom(`SDB|${normId(S.id)}|${level}|${hints}|${stars}`) };
}
function openCert(level = 1) {
  const { hints, stars, code } = certCode(level); const lv = LEVELS[level];
  const room = CAMPUS[level];
  const last = level === NW;
  openModal(`<div class="cert"><div style="font-size:13px;letter-spacing:.2em">CERTIFICAT</div><h3>Sauvez Dr B. !</h3><p>Ce certificat atteste que</p><div class="who">${esc(S.name)}</div><div>Partie n° ${esc(S.id)}</div>
    <p>a terminé le <b>chapitre ${level} · ${esc(room.code)} · ${esc(room.title)}</b>${last ? '<br>et <b>libéré Dr B.</b>' : ''}<br>avec ${hints} indice${hints > 1 ? 's' : ''} et ${stars} étoile${stars > 1 ? 's' : ''} sur ${lv.puzzles.length * 3}.</p><div class="code">${code}</div><p style="font-size:12px">Code de vérification · à présenter à Dr B.</p></div>
    <div class="actions"><button class="btn" id="cpr">🖨 Imprimer / PDF</button></div><p style="font-size:12px;opacity:.7">Une capture d'écran suffit aussi.</p>`);
  $('cpr').onclick = () => { try { window.print(); } catch { toast('Impression indisponible : faites une capture d\'écran.'); } };
}
async function campusExit(level, replay = false) {
  if (visiting) return;
  const destination = level === NW ? null : level + 1;
  const room = CAMPUS[level];
  const finalBonus = level === NW && LEVELS[level].epilogue && ALL.reduce((a, p) => a + (S.hints[p.id] || 0), 0) < 10;
  const lines = finalBonus ? [...room.exit, ...LEVELS[level].epilogue] : room.exit;
  visiting = true;
  try {
    await playPassage({
      from: level,
      to: destination,
      title: room.exitTitle,
      lines,
      action: replay ? 'Fermer' : destination ? `Rejoindre ${CAMPUS[destination].code}` : 'Terminer l’enquête',
      format: math,
    });
  } finally { visiting = false; }
}

async function finishLevel(level) {
  await campusExit(level);
  if (!S.completed.includes(level)) {
    S.completed.push(level);
    S.level = Math.min(NW, level + 1);
    persist();
    sfx('win');
  }
  renderMap(level === NW ? null : level + 1);
  openCert(level);
}

// ---------- Démarrage ----------
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const GUIDE_KEY = 'sauvez-dr-b/guide-vu';
const isAndroid = /android/i.test(navigator.userAgent);
function guideSteps() {
  if (isIOS) return { os: 'iPhone / iPad', steps: [
    'Ouvrez cette page dans <b>Safari</b> (pas dans une autre application).',
    'Touchez le bouton <b>Partager</b> (un carré avec une flèche vers le haut), en bas ou en haut de l’écran.',
    'Faites défiler puis touchez <b>« Sur l’écran d’accueil »</b>, puis <b>« Ajouter »</b>.',
    'Fermez Safari et lancez le jeu depuis l’icône <b>Dr B.</b> : la partie se joue et s’enregistre dans l’application.'],
    note: 'Sur iPhone, Safari et l’application ne partagent pas la sauvegarde : commencez votre partie dans l’application.' };
  if (isAndroid) return { os: 'Android', steps: [
    installEvt ? 'Touchez <b>« Installer l’application »</b> ci-dessous, puis confirmez.' : 'Dans Chrome, ouvrez le menu <b>⋮</b> en haut à droite.',
    installEvt ? 'Sinon : menu <b>⋮</b> de Chrome, puis <b>« Ajouter à l’écran d’accueil »</b> ou <b>« Installer l’application »</b>.' : 'Touchez <b>« Ajouter à l’écran d’accueil »</b> ou <b>« Installer l’application »</b>, puis confirmez.',
    'Lancez ensuite le jeu depuis l’icône <b>Dr B.</b> de votre écran d’accueil.'],
    note: 'Votre partie est conservée sur ce téléphone, dans le navigateur comme dans l’application.' };
  return { os: 'ordinateur', steps: [
    installEvt ? 'Cliquez sur <b>« Installer l’application »</b> ci-dessous (Chrome ou Edge).' : 'Dans Chrome ou Edge, cliquez sur l’icône d’installation à droite de la barre d’adresse (ou menu ⋮, « Installer »).',
    'Vous pouvez aussi jouer directement dans le navigateur.',
    'Pour jouer sur votre téléphone, ouvrez le même lien sur le téléphone et installez-le là.'],
    note: 'Chaque appareil a sa propre partie ; le « code de sauvegarde » du menu permet de passer de l’un à l’autre.' };
}
function installGuide(next, fromMenu = false) {
  const g = guideSteps();
  const html = `<h2>📲 Installer le jeu</h2><p>Installé comme une application, le jeu s’ouvre en plein écran et garde votre avancement. Votre appareil : <b>${g.os}</b>.</p>
    <ol class="steps">${g.steps.map((t) => `<li>${t}</li>`).join('')}</ol><p class="small">${g.note}</p>
    <div class="actions">${installEvt ? '<button class="bigbtn" id="gInst">📲 Installer l’application</button>' : ''}
    <button class="bigbtn ghost" id="gSkip">${fromMenu ? 'Fermer' : isIOS ? 'Continuer quand même dans Safari' : 'Continuer dans le navigateur'}</button></div>`;
  const done = () => { try { localStorage.setItem(GUIDE_KEY, '1'); } catch {} if (next) next(); };
  if (fromMenu) {
    openModal(html);
    if ($('gInst')) $('gInst').onclick = async () => { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; closeModal(); };
    $('gSkip').onclick = () => closeModal();
    return;
  }
  $('startbody').innerHTML = `<div class="menu guide">${html}</div>`;
  if ($('gInst')) $('gInst').onclick = async () => { installEvt.prompt(); const c = await installEvt.userChoice.catch(() => null); installEvt = null; if (c && c.outcome === 'accepted') { $('startbody').innerHTML = '<div class="menu"><p><b>Jeu installé !</b> Lancez-le depuis l’icône <b>Dr B.</b> de votre écran d’accueil.</p><button class="bigbtn ghost" id="gHere">Ou continuer ici</button></div>'; $('gHere').onclick = done; } else installGuide(next); };
  $('gSkip').onclick = done;
}
function startScreen() {
  $('start').hidden = false; $('logo').innerHTML = AV.sigma;
  $('start-art').innerHTML = campusArt(1);
  const save = Store.load(); const body = $('startbody');
  let vu = false; try { vu = localStorage.getItem(GUIDE_KEY) === '1'; } catch {}
  if (!standalone && !save && !vu) return installGuide(startScreen);
  const iosWarn = isIOS && !standalone ? '<div class="warnbox">📱 <b>Sur iPhone</b> : installez d\'abord le jeu (bouton Partager, puis « Sur l\'écran d\'accueil ») et jouez depuis l\'icône. Safari et l\'application ne partagent pas la sauvegarde.</div>' : '';
  if (save) {
    body.innerHTML = `<div class="menu">${iosWarn}<button class="bigbtn" id="sCont">Jouer — ${esc(save.name)}</button><button class="bigbtn ghost" id="sNew">Nouvelle partie</button><button class="bigbtn ghost" id="sRest">Restaurer avec un code</button></div>`;
    $('sCont').onclick = () => launch(save);
    $('sNew').onclick = async () => { if (await ask('Une partie existe déjà sur cet appareil. L\'effacer pour recommencer ?', 'Effacer')) { Store.wipe(); startScreen(); } };
  } else {
    body.innerHTML = `<form id="sf">${iosWarn}<label>Pseudo<input name="name" required autocomplete="off" maxlength="20" placeholder="ex. Hypoténuse42"></label>
      <div class="err" id="serr"></div><button class="bigbtn">C'est parti !</button><button type="button" class="bigbtn ghost" id="sRest">Restaurer avec un code</button>
      ${standalone ? '' : '<button type="button" class="bigbtn ghost" id="sGuide">📲 Installer le jeu</button>'}
      <p class="small">Votre pseudo s'affiche dans le jeu et sur vos certificats. Rien n'est envoyé : tout reste sur cet appareil.</p></form>`;
    if ($('sGuide')) $('sGuide').onclick = () => installGuide(startScreen);
    $('sf').onsubmit = (e) => {
      e.preventDefault(); const name = String(new FormData(e.target).get('name')).trim().replace(/\s+/g, ' ');
      if (name.length < 3) { $('serr').textContent = 'Choisissez un pseudo d\'au moins 3 caractères.'; return; }
      const s = Store.newState(name, newGameId()); s.levelVersions[1] = level1.version; Store.save(s); launch(s);
    };
  }
  $('sRest').onclick = () => {
    body.innerHTML = '<div class="menu"><label>Code de sauvegarde<textarea id="rc" rows="4"></textarea></label><div class="err" id="rerr"></div><button class="bigbtn" id="rgo">Restaurer</button><button class="bigbtn ghost" id="rback">Retour</button></div>';
    $('rback').onclick = startScreen;
    $('rgo').onclick = () => { try { const s = Store.importCode($('rc').value); Store.save(s); launch(s); } catch (e) { $('rerr').textContent = e.message; } };
  };
}
async function launch(state) {
  S = state; selectedWorld = null; mapPositions.clear(); S.att = S.att || {}; S.opened = S.opened || {}; S.prac = S.prac || {}; S.seen = S.seen || {}; L = level1; G = genWorld(1); setSound(S.settings.sound !== false);
  $('start').hidden = true;
  if (!S.seen.intro1) {
    await playIntro();
    giveTool('crayon'); giveTool('sigma'); sfx('tool');
    S.seen.intro1 = true; persist();
    openEnv(level1.puzzles[0]);
    return;
  }
  renderMap();
}
$('bCarnet').onclick = openCarnet; $('bCalcMap').onclick = openCalc; $('bLib').onclick = openLibrary; $('bMenu').onclick = openMenu; $('eCalc').onclick = openCalc;
if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) {
  const hadCtrl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtrl) toast('Nouvelle version du jeu : fermez et rouvrez l\'application.', 6000); });
}
// Grands écrans d'ordinateur : tout le jeu est agrandi (×1 à ×2,2) selon la place disponible.
// (Les longueurs en vw/vh des feuilles de style sont divisées par --z pour rester justes.)
function ajusterZoom() {
  const R = document.documentElement;
  const ok = matchMedia('(pointer: fine)').matches && !!navigator.userAgentData;   // ordinateur, navigateur Chromium (Chrome, Edge)
  const z = ok ? Math.min(innerWidth / 1280, innerHeight / 720, 2.2) : 1;
  const zf = z > 1.08 ? +z.toFixed(3) : 1;
  R.style.zoom = zf === 1 ? '' : String(zf); R.style.setProperty('--z', String(zf));
}
ajusterZoom(); addEventListener('resize', ajusterZoom);
// iPhone, jeu installé sur l'écran d'accueil (barre d'état « black-translucent ») : certaines versions d'iOS
// donnent à la page une hauteur trop courte de la hauteur de la barre d'état, d'où une bande vide en bas.
// On mesure l'écart entre la hauteur de l'écran et celle de la fenêtre et on allonge d'autant html et body
// (--trou dans style.css) : iOS agrandit alors la zone des éléments fixes jusqu'au bas réel de l'écran.
// Si iOS corrige ce défaut, l'écart mesuré vaut 0 et rien ne change.
function combler_bas_iphone() {
  const appli = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const champ = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
  if (!appli || !ios || champ) return;                                  // clavier ouvert : on ne touche à rien
  const portrait = innerHeight >= innerWidth;
  const ecran = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
  const trou = ecran - innerHeight;
  document.documentElement.style.setProperty('--trou', (trou > 0 && trou <= 80 ? trou : 0) + 'px');
}
// Mesure au lancement et à chaque rotation seulement (pas sur « resize » : allonger la page change
// elle-même la hauteur de la fenêtre, et l'on mesurerait alors un écart nul).
function remesurer() { document.documentElement.style.removeProperty('--trou'); setTimeout(combler_bas_iphone, 300); }
combler_bas_iphone(); addEventListener('orientationchange', remesurer);
startScreen();
window.__sdb = { get S() { return S; }, get G() { return G; }, onNode, ALL, checkAnswer, closeModal };
