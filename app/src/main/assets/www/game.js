/* Pasos de Código — juego de pensamiento computacional para Código Escuela 4.0
 * Bloques relativos: avanzar (F), girar a la izquierda (L) y girar a la derecha (R).
 * 4 modos × 3 escenarios × 8 niveles. Los niveles se generan con una semilla fija:
 * el "nivel 3 de la Granja" es siempre el mismo en todas las tabletas.
 */
'use strict';

// =====================================================================  utilidades
const $ = (s) => document.querySelector(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const EMOJI_FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';

// Guardado: en la app Android usamos el puente nativo; en el navegador, localStorage.
const store = {
  get(k, d) {
    try {
      const v = window.Android && Android.getItem ? Android.getItem(k) : localStorage.getItem(k);
      return v == null || v === '' ? d : JSON.parse(v);
    } catch (e) { return d; }
  },
  set(k, v) {
    try {
      const s = JSON.stringify(v);
      if (window.Android && Android.setItem) Android.setItem(k, s); else localStorage.setItem(k, s);
    } catch (e) { /* sin guardado */ }
  },
};

// =====================================================================  datos del juego
const DIRV = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N, E, S, O en la cuadrícula
const LEVELS = 8;

const MODES = [
  { title: 'Bloques', level: 'Aprendiz', error: false, n: 5, slots: 8,
    len: [[2, 2], [2, 3], [3, 4], [3, 4], [4, 5], [4, 5], [5, 6], [5, 7]],
    turns: [[0, 0], [0, 0], [1, 1], [1, 1], [1, 2], [1, 2], [1, 2], [2, 3]],
    obst: [1, 2, 2, 3, 3, 4, 4, 5],
    desc: 'Programa secuencias cortas' },
  { title: 'Bloques', level: 'Intermedio', error: false, n: 6, slots: 14,
    len: [[6, 7], [6, 8], [7, 9], [8, 10], [8, 11], [9, 12], [10, 12], [11, 13]],
    turns: [[2, 3], [2, 3], [2, 4], [3, 4], [3, 5], [3, 5], [4, 6], [4, 6]],
    obst: [5, 5, 6, 6, 7, 7, 8, 8],
    desc: 'Secuencias más largas' },
  { title: 'Encuentra el error', level: 'Aprendiz', error: true, bugs: 1, n: 5, slots: 10,
    len: [[3, 4], [3, 4], [4, 5], [4, 5], [5, 6], [5, 6], [6, 7], [6, 8]],
    turns: [[1, 1], [1, 1], [1, 2], [1, 2], [1, 2], [1, 3], [2, 3], [2, 3]],
    obst: [2, 2, 3, 3, 4, 4, 5, 5],
    desc: 'Un bloque está mal' },
  { title: 'Encuentra el error', level: 'Avanzado', error: true, bugs: 2, n: 6, slots: 14,
    len: [[6, 8], [7, 9], [7, 9], [8, 10], [8, 11], [9, 12], [10, 12], [11, 13]],
    turns: [[2, 3], [2, 4], [2, 4], [3, 4], [3, 5], [3, 5], [4, 6], [4, 6]],
    obst: [5, 5, 6, 6, 7, 7, 8, 8],
    desc: 'Dos bloques están mal' },
];

const SCENES = [
  { name: 'Granja', icon: '🐄', color: '#e53935', sky: ['#81d4fa', '#e1f5fe'],
    tiles: ['#8bc34a', '#7cb342'], side: ['#8d6e63', '#6d4c41'] },
  { name: 'Ciudad', icon: '🏙️', color: '#00897b', sky: ['#90caf9', '#e3f2fd'],
    tiles: ['#cfd8dc', '#b0bec5'], side: ['#78909c', '#546e7a'] },
  { name: 'Huerto', icon: '🥕', color: '#f57c00', sky: ['#a5d6a7', '#f1f8e9'],
    tiles: ['#9ccc65', '#8bc34a'], side: ['#a1887f', '#795548'] },
];

// Destinos de cada escenario: emoji + texto de la misión (uno por nivel).
const HOSTS = [
  [['🐐', 'Visita a las cabras'], ['🐄', 'Visita a las vacas'], ['🐑', 'Visita a las ovejas'], ['🐔', 'Visita a las gallinas'],
   ['🐖', 'Visita a los cerdos'], ['🐴', 'Visita al caballo'], ['🦆', 'Visita a los patos'], ['🐰', 'Visita a los conejos']],
  [['🏫', 'Ve al colegio'], ['🏪', 'Ve a la tienda'], ['⛲', 'Ve a la fuente'], ['📮', 'Lleva la carta al buzón'],
   ['🚏', 'Ve a la parada del autobús'], ['🎡', 'Ve a la noria'], ['🏛️', 'Ve al museo'], ['🍦', 'Ve a la heladería']],
  [['🥕', 'Riega las zanahorias'], ['🍅', 'Recoge los tomates'], ['🎃', 'Mira las calabazas'], ['🌽', 'Recoge el maíz'],
   ['🍓', 'Recoge las fresas'], ['🌻', 'Riega los girasoles'], ['🍆', 'Recoge las berenjenas'], ['🐝', 'Visita las abejas']],
];

const ACTION_NAMES = { F: 'Avanzar', L: 'Girar a la izquierda', R: 'Girar a la derecha' };
const ICONS = {
  F: '<svg viewBox="0 0 24 24"><path d="M12 2.5l7.5 8.2h-4.6V21.5H9.1V10.7H4.5z" fill="#fff"/></svg>',
  R: '<svg viewBox="0 0 24 24"><path d="M5 21.5V12a6 6 0 0 1 6-6h4.2V2.2l7 6.3-7 6.3v-3.9H11a.9.9 0 0 0-.9.9v9.7z" fill="#fff"/></svg>',
  L: '<svg viewBox="0 0 24 24"><g transform="translate(24 0) scale(-1 1)"><path d="M5 21.5V12a6 6 0 0 1 6-6h4.2V2.2l7 6.3-7 6.3v-3.9H11a.9.9 0 0 0-.9.9v9.7z" fill="#fff"/></g></svg>',
};

// =====================================================================  generación de niveles
function solve(n, cell, sx, sy, sd, tx, ty) {
  const key = (x, y, d) => (y * n + x) * 4 + d;
  const prev = new Map();
  const q = [[sx, sy, sd]];
  prev.set(key(sx, sy, sd), null);
  for (let h = 0; h < q.length; h++) {
    const [x, y, d] = q[h];
    if (x === tx && y === ty) {
      const path = [];
      let k = key(x, y, d);
      while (prev.get(k)) { const p = prev.get(k); path.push(p.a); k = p.k; }
      return path.reverse();
    }
    const nexts = [['F', x + DIRV[d][0], y + DIRV[d][1], d], ['L', x, y, (d + 3) % 4], ['R', x, y, (d + 1) % 4]];
    for (const [a, nx, ny, nd] of nexts) {
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || cell[ny][nx]) continue;
      const k2 = key(nx, ny, nd);
      if (prev.has(k2)) continue;
      prev.set(k2, { k: key(x, y, d), a });
      q.push([nx, ny, nd]);
    }
  }
  return null;
}

function simulate(l, prog) {
  let x = l.sx, y = l.sy, d = l.sd;
  const steps = [];
  for (let i = 0; i < prog.length; i++) {
    const a = prog[i];
    if (a === 'F') {
      const nx = x + DIRV[d][0], ny = y + DIRV[d][1];
      if (nx < 0 || ny < 0 || nx >= l.n || ny >= l.n) { steps.push({ a, x, y, d, bump: true }); return { ok: false, steps, fail: 'out', idx: i }; }
      if (l.cell[ny][nx]) { steps.push({ a, x, y, d, bump: true }); return { ok: false, steps, fail: 'crash', idx: i, what: l.cell[ny][nx] }; }
      x = nx; y = ny;
    } else {
      d = a === 'L' ? (d + 3) % 4 : (d + 1) % 4;
    }
    steps.push({ a, x, y, d });
  }
  const ok = x === l.tx && y === l.ty;
  return { ok, steps, fail: ok ? null : 'short', idx: prog.length - 1 };
}

function makeBug(l, k, rnd) {
  for (let t = 0; t < 300; t++) {
    const p = l.sol.slice();
    const idx = new Set();
    while (idx.size < k) idx.add(Math.floor(rnd() * p.length));
    for (const i of idx) {
      const others = ['F', 'L', 'R'].filter((a) => a !== p[i]);
      p[i] = others[Math.floor(rnd() * 2)];
    }
    if (!simulate(l, p).ok) return { prog: p, idx: [...idx].sort((a, b) => a - b) };
  }
  return null;
}

const levelCache = {};
function getLevel(m, s, lv) {
  const k = m + '-' + s + '-' + lv;
  if (!levelCache[k]) levelCache[k] = genLevel(m, s, lv);
  return levelCache[k];
}

function genLevel(m, s, lv) {
  const M = MODES[m];
  const rnd = mulberry32((m + 1) * 7919 + (s + 1) * 104729 + (lv + 1) * 1299709);
  const ri = (k) => Math.floor(rnd() * k);
  const n = M.n;
  for (let tries = 0; tries < 8000; tries++) {
    const relax = tries >= 5000;
    const cell = Array.from({ length: n }, () => Array(n).fill(null));
    const sx = ri(n), sy = ri(n), sd = ri(4), tx = ri(n), ty = ri(n);
    if (sx === tx && sy === ty) continue;
    const nb = [];
    for (const [dx, dy] of DIRV) {
      const hx = tx + dx, hy = ty + dy;
      if (hx >= 0 && hy >= 0 && hx < n && hy < n && !(hx === sx && hy === sy)) nb.push([hx, hy]);
    }
    if (!nb.length) continue;
    const [hx, hy] = nb[ri(nb.length)];
    cell[hy][hx] = { type: 'host' };
    let k = M.obst[lv], g = 0;
    while (k > 0 && g++ < 300) {
      const x = ri(n), y = ri(n);
      if (cell[y][x] || (x === sx && y === sy) || (x === tx && y === ty)) continue;
      cell[y][x] = { type: 'obs', v: ri(4), h: rnd() };
      k--;
    }
    const sol = solve(n, cell, sx, sy, sd, tx, ty);
    if (!sol) continue;
    const L = sol.length, T = sol.filter((a) => a !== 'F').length;
    const [a, b] = M.len[lv], [c, d] = M.turns[lv];
    if (L > M.slots) continue;
    if (!relax) { if (L < a || L > b || T < c || T > d) continue; }
    else if (L < a - 1 || L > b + 1) continue;
    const host = HOSTS[s][lv % HOSTS[s].length];
    const lvl = { n, cell, sx, sy, sd, tx, ty, hx, hy, sol, host, m, s, lv };
    if (M.error) {
      const bug = makeBug(lvl, M.bugs, rnd);
      if (!bug) continue;
      lvl.bugged = bug;
    }
    return lvl;
  }
  // Reserva (no debería ocurrir): tablero sin obstáculos.
  const cell = Array.from({ length: n }, () => Array(n).fill(null));
  cell[n - 1][n - 2] = { type: 'host' };
  const lvl = { n, cell, sx: 0, sy: 0, sd: 1, tx: n - 1, ty: n - 1, hx: n - 2, hy: n - 1, host: HOSTS[s][lv % 8], m, s, lv };
  lvl.sol = solve(n, cell, 0, 0, 1, n - 1, n - 1);
  if (M.error) lvl.bugged = makeBug(lvl, M.bugs, mulberry32(lv + 1)) || { prog: lvl.sol.slice(), idx: [] };
  return lvl;
}

// =====================================================================  estado
const S = {
  screen: 'home', mode: 0, scen: 0, lv: 0, level: null,
  prog: [], marks: [], sel: -1, running: false, runId: 0, runs: 0, hint: false,
  anim: { x: 0, y: 0, a: 0, bump: 0, walk: 0, sad: 0, happy: 0 },
  footprints: null, footUntil: 0,
};
const settings = Object.assign({ voice: true, sound: true, teacher: false }, store.get('pdc_settings', {}));
let starsData = store.get('pdc_stars', {});
const seenTutorial = store.get('pdc_tut', {});

function starKey(m, s, lv) { return m + '-' + s + '-' + lv; }
function getStars(m, s, lv) { return starsData[starKey(m, s, lv)] || 0; }
function isUnlocked(m, s, lv) { return settings.teacher || lv === 0 || getStars(m, s, lv - 1) > 0; }

// =====================================================================  sonido y voz
let audioCtx = null;
function tone(freq, dur, type = 'sine', vol = 0.15, when = 0) {
  if (!settings.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime + when;
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* sin audio */ }
}
const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.12),
  drop: () => { tone(520, 0.06, 'triangle', 0.12); tone(780, 0.08, 'triangle', 0.1, 0.05); },
  remove: () => tone(300, 0.1, 'triangle', 0.12),
  step: () => tone(440 + Math.random() * 80, 0.06, 'square', 0.05),
  turn: () => tone(700, 0.05, 'sine', 0.08),
  bump: () => { tone(160, 0.25, 'sawtooth', 0.12); },
  nope: () => tone(200, 0.12, 'square', 0.08),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.11)),
};

let esVoice = null;
function pickVoice() {
  if (!window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices();
  esVoice = vs.find((v) => /^es[-_]ES/i.test(v.lang)) || vs.find((v) => /^es/i.test(v.lang)) || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  if (!settings.voice || !text) return;
  try {
    if (window.Android && Android.speak) { Android.speak(text); return; }
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'es-ES'; u.rate = 0.95; if (esVoice) u.voice = esVoice;
    speechSynthesis.speak(u);
  } catch (e) { /* sin voz */ }
}
function stopSpeak() {
  try {
    if (window.Android && Android.stopSpeaking) Android.stopSpeaking();
    else if (window.speechSynthesis) speechSynthesis.cancel();
  } catch (e) { /* nada */ }
}

// =====================================================================  navegación
function show(id) {
  document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === id));
  S.screen = id;
  if (id === 'modes') renderModes();
  if (id === 'scenes') renderScenes();
  if (id === 'levels') renderLevels();
  if (id === 'home') renderSettings();
  if (id === 'game') { onResize(); }
}
function appBack() {
  if (!$('#modal').classList.contains('hidden')) { closeModal(); return true; }
  switch (S.screen) {
    case 'game': stopRun(); stopSpeak(); show('levels'); return true;
    case 'levels': show('scenes'); return true;
    case 'scenes': show('modes'); return true;
    case 'modes': show('home'); return true;
    default: return false;
  }
}
window.appBack = appBack;

document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { sfx.click(); show(b.dataset.go); }));
document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { sfx.click(); appBack(); }));

function blockHTML(a, extra = '') { return `<div class="blk ${extra}" data-a="${a}">${ICONS[a]}</div>`; }

function renderSettings() {
  $('#btnVoice').textContent = settings.voice ? '🔊 Voz: Sí' : '🔇 Voz: No';
  $('#btnSound').textContent = settings.sound ? '🎵 Sonidos: Sí' : '🎵 Sonidos: No';
  $('#btnTeacher').textContent = settings.teacher ? '👩‍🏫 Modo docente: todo abierto' : '👩‍🏫 Modo docente: No';
  $('#btnVoice').classList.toggle('on', settings.voice);
  $('#btnSound').classList.toggle('on', settings.sound);
  $('#btnTeacher').classList.toggle('on', settings.teacher);
}
function saveSettings() { store.set('pdc_settings', settings); renderSettings(); }
$('#btnVoice').onclick = () => { settings.voice = !settings.voice; saveSettings(); if (settings.voice) speak('Voz activada'); else stopSpeak(); };
$('#btnSound').onclick = () => { settings.sound = !settings.sound; saveSettings(); sfx.click(); };
$('#btnTeacher').onclick = () => { settings.teacher = !settings.teacher; saveSettings(); sfx.click(); };
$('#btnReset').onclick = () => {
  sfx.click();
  openModal({
    color: 'blue', emoji: '↺', msg: '¿Borrar el progreso?', sub: 'Se perderán todas las estrellas de esta tableta.',
    actions: [
      { label: 'No', cls: '', fn: closeModal },
      { label: 'Sí, borrar', cls: 'warn', fn: () => { starsData = {}; store.set('pdc_stars', starsData); closeModal(); toast('Progreso borrado'); } },
    ],
  });
};

function modeStars(m) { let t = 0; for (let s = 0; s < 3; s++) for (let l = 0; l < LEVELS; l++) t += getStars(m, s, l); return t; }
function renderModes() {
  const g = $('#modeGrid');
  g.innerHTML = '';
  MODES.forEach((M, i) => {
    const b = document.createElement('button');
    b.className = 'mode-card m' + i;
    const ic = M.error
      ? `<span class="emo">🔍</span>${blockHTML('F')}${blockHTML(i === 3 ? 'L' : 'R')}`
      : (i === 0 ? blockHTML('F') + blockHTML('R') : blockHTML('F') + blockHTML('L') + blockHTML('R') + blockHTML('F'));
    b.innerHTML = `<div class="ic">${ic}</div><b>${M.title}</b><span>${M.level} · ${M.desc}</span><div class="stars-small">⭐ ${modeStars(i)}/${3 * 3 * LEVELS}</div>`;
    b.onclick = () => { sfx.click(); S.mode = i; show('scenes'); speak(M.title + ', ' + M.level); };
    g.appendChild(b);
  });
}
function renderScenes() {
  const M = MODES[S.mode];
  $('#scenesTitle').textContent = M.title + ' · ' + M.level;
  const r = $('#sceneRow');
  r.innerHTML = '';
  SCENES.forEach((sc, i) => {
    let t = 0; for (let l = 0; l < LEVELS; l++) t += getStars(S.mode, i, l);
    const b = document.createElement('button');
    b.className = 'scene-btn';
    b.innerHTML = `<div class="circle" style="background:${sc.color}">${sc.icon}</div>${sc.name}<small>⭐ ${t}/${3 * LEVELS}</small>`;
    b.onclick = () => { sfx.click(); S.scen = i; show('levels'); speak(sc.name); };
    r.appendChild(b);
  });
}
function renderLevels() {
  const M = MODES[S.mode];
  $('#levelsTitle').textContent = SCENES[S.scen].name + ' · ' + M.title + ' ' + M.level;
  const g = $('#levelGrid');
  g.innerHTML = '';
  for (let l = 0; l < LEVELS; l++) {
    const open = isUnlocked(S.mode, S.scen, l);
    const st = getStars(S.mode, S.scen, l);
    const b = document.createElement('button');
    b.className = 'lvl' + (open ? '' : ' locked');
    b.innerHTML = `<div class="num">${open ? l + 1 : '🔒'}</div><div class="st">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></div>`;
    b.onclick = () => {
      if (!open) { sfx.nope(); toast('Supera el nivel anterior para abrir este'); return; }
      sfx.click(); startLevel(l);
    };
    g.appendChild(b);
  }
}

// =====================================================================  ventana emergente
let modalSpeech = '';
function openModal({ color = '', emoji = '', msg = '', sub = '', html = '', actions = [], speech = null }) {
  const card = $('#modalCard');
  card.className = 'card ' + color;
  $('#modalBody').innerHTML =
    (emoji ? `<div class="big-emoji">${emoji}</div>` : '') + html +
    (msg ? `<div class="msg">${msg}</div>` : '') + (sub ? `<div class="sub">${sub}</div>` : '');
  const acts = $('#modalActions');
  acts.innerHTML = '';
  actions.forEach((a) => {
    const b = document.createElement('button');
    b.className = 'act ' + (a.cls || '');
    b.textContent = a.label;
    b.onclick = () => { sfx.click(); a.fn(); };
    acts.appendChild(b);
  });
  modalSpeech = speech != null ? speech : [msg, sub].filter(Boolean).join('. ');
  $('#modal').classList.remove('hidden');
  speak(modalSpeech);
}
function closeModal() { $('#modal').classList.add('hidden'); if (modalOnClose) { const f = modalOnClose; modalOnClose = null; f(); } }
let modalOnClose = null;
$('#modalSay').onclick = () => speak(modalSpeech);

let toastTimer = 0;
function toast(t) {
  const el = $('#toast');
  el.textContent = t; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

// =====================================================================  partida
function startLevel(lv) {
  S.lv = lv;
  S.level = getLevel(S.mode, S.scen, lv);
  const M = MODES[S.mode];
  S.prog = M.error ? S.level.bugged.prog.slice() : [];
  S.marks = []; S.sel = -1; S.runs = 0; S.hint = false; S.footprints = null;
  stopRun();
  resetChar();
  show('game');
  buildPalette();
  renderProgram();
  const [e, t] = S.level.host;
  $('#missionChip').innerHTML = `<span class="e">${e}</span> ${t}`;
  const tutKey = M.error ? 'error' : 'blocks';
  if (!seenTutorial[tutKey]) { seenTutorial[tutKey] = 1; store.set('pdc_tut', seenTutorial); showTutorial(() => showMission()); }
  else showMission();
}
function missionText() {
  const M = MODES[S.mode];
  const t = S.level.host[1];
  return M.error
    ? t + '. ¡Pero el programa tiene ' + (M.bugs === 1 ? 'un error' : 'dos errores') + '! Encuéntralo' + (M.bugs === 1 ? '' : 's') + ' y arréglalo.'
    : t + '.';
}
function showMission() {
  openModal({
    emoji: S.level.host[0], msg: missionText(),
    sub: 'Nivel ' + (S.lv + 1) + ' · ' + SCENES[S.scen].name,
    actions: [{ label: '¡Vamos! ✔', cls: 'ok', fn: closeModal }],
  });
}
function showTutorial(after) {
  const M = MODES[S.mode];
  const html = M.error
    ? `<div class="demo"><div class="blk">${ICONS.F}</div><div class="blk sel">${ICONS.R}</div><div class="blk">${ICONS.F}</div></div>`
    : `<div class="demo"><div class="src"></div><div class="zone"></div><div class="blk mover">${ICONS.F}</div></div>`;
  const msg = M.error
    ? 'Pulsa ▶ para ver dónde falla. Toca el bloque equivocado y luego toca el bloque correcto para cambiarlo.'
    : 'Arrastra los bloques a la zona de programación y pulsa ▶.';
  modalOnClose = after || null;
  openModal({
    color: 'blue', html, msg: '¿Cómo se juega?', sub: msg, speech: msg,
    actions: [{ label: 'Entendido ✔', cls: 'ok', fn: closeModal }],
  });
}

function resetChar() {
  const l = S.level;
  if (!l) return;
  S.anim = { x: l.sx, y: l.sy, a: l.sd * Math.PI / 2, bump: 0, walk: 0, sad: 0, happy: 0 };
}
function stopRun() { S.runId++; S.running = false; updateControls(); }

function buildPalette() {
  const p = $('#palette');
  p.innerHTML = '';
  ['F', 'L', 'R'].forEach((a) => {
    const d = document.createElement('div');
    d.className = 'blk';
    d.dataset.a = a;
    d.title = ACTION_NAMES[a];
    d.innerHTML = ICONS[a];
    d.addEventListener('pointerdown', (e) => onDown(e, { from: 'pal', a }, d));
    p.appendChild(d);
  });
}

function renderProgram() {
  const M = MODES[S.mode];
  const el = $('#program');
  el.innerHTML = '';
  for (let i = 0; i < M.slots; i++) {
    const slot = document.createElement('div');
    slot.className = 'slot';
    if (i < S.prog.length) {
      const b = document.createElement('div');
      b.className = 'blk ' + (S.marks[i] || '') + (S.sel === i ? ' sel' : '');
      b.innerHTML = ICONS[S.prog[i]] + `<span class="n">${i + 1}</span>`;
      b.dataset.i = i;
      b.addEventListener('pointerdown', (e) => onDown(e, { from: 'prog', i }, b));
      slot.appendChild(b);
    }
    el.appendChild(slot);
  }
  const full = S.prog.length >= M.slots;
  document.querySelectorAll('#palette .blk').forEach((b) => b.classList.toggle('disabled', (full && S.sel < 0) || S.running));
  updateControls();
}
function updateControls() {
  $('#btnPlay').disabled = S.running;
  $('#btnTrash').disabled = S.running || !S.prog.length;
}

function afterEdit() {
  S.marks = [];
  S.anim.sad = 0;
  if (!S.running) resetChar();
  renderProgram();
}

// ---------- arrastrar y soltar (y tocar) ----------
let drag = null;
function onDown(e, src, el) {
  if (S.running) { sfx.nope(); return; }
  e.preventDefault();
  drag = { src, el, x0: e.clientX, y0: e.clientY, moved: false, ghost: null };
}
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 10) {
    drag.moved = true;
    const a = drag.src.from === 'pal' ? drag.src.a : S.prog[drag.src.i];
    const g = document.createElement('div');
    g.className = 'blk ghost';
    g.innerHTML = ICONS[a];
    document.body.appendChild(g);
    drag.ghost = g;
    if (drag.src.from === 'prog') drag.el.style.opacity = '0.3';
  }
  if (drag.ghost) {
    drag.ghost.style.left = e.clientX + 'px';
    drag.ghost.style.top = e.clientY + 'px';
    const over = overProgram(e.clientX, e.clientY);
    $('#program').classList.toggle('drop', over);
    showInsertMark(over ? insertIndex(e.clientX, e.clientY) : -1);
  }
});
function endDrag(e, cancel) {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.ghost) d.ghost.remove();
  $('#program').classList.remove('drop');
  showInsertMark(-1);
  if (d.src.from === 'prog' && d.el) d.el.style.opacity = '';
  if (cancel) return;
  const M = MODES[S.mode];
  if (!d.moved) { tapBlock(d.src); return; }
  const over = overProgram(e.clientX, e.clientY);
  if (d.src.from === 'pal') {
    if (!over) return;
    if (S.prog.length >= M.slots) { sfx.nope(); toast('No caben más bloques'); return; }
    S.prog.splice(insertIndex(e.clientX, e.clientY), 0, d.src.a);
    S.sel = -1; sfx.drop();
  } else {
    const a = S.prog[d.src.i];
    S.prog.splice(d.src.i, 1);
    if (over) {
      let j = insertIndex(e.clientX, e.clientY);
      if (j > d.src.i) j--;
      S.prog.splice(Math.min(j, S.prog.length), 0, a);
      sfx.drop();
    } else sfx.remove();
    S.sel = -1;
  }
  afterEdit();
}
window.addEventListener('pointerup', (e) => endDrag(e, false));
window.addEventListener('pointercancel', (e) => endDrag(e, true));

function tapBlock(src) {
  const M = MODES[S.mode];
  if (src.from === 'pal') {
    if (S.sel >= 0) { S.prog[S.sel] = src.a; S.sel = -1; sfx.drop(); afterEdit(); return; }
    if (S.prog.length >= M.slots) { sfx.nope(); toast('No caben más bloques'); return; }
    S.prog.push(src.a); sfx.drop(); afterEdit();
  } else {
    S.sel = S.sel === src.i ? -1 : src.i;
    sfx.click();
    if (S.sel >= 0) toast('Toca un bloque de la izquierda para cambiarlo, o 🗑 para borrarlo');
    renderProgram();
  }
}
function overProgram(x, y) {
  const r = $('#program').getBoundingClientRect();
  return x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 20 && y <= r.bottom + 10;
}
function insertIndex(x, y) {
  const blocks = [...document.querySelectorAll('#program .blk')];
  for (let i = 0; i < blocks.length; i++) {
    if (drag && drag.src.from === 'prog' && blocks[i] === drag.el) continue;
    const r = blocks[i].getBoundingClientRect();
    if (y < r.top - 3) return i;
    if (y <= r.bottom + 3 && x < r.left + r.width / 2) return i;
  }
  return S.prog.length;
}
function showInsertMark(i) {
  let m = document.querySelector('.insert-mark');
  if (i < 0) { if (m) m.remove(); return; }
  if (!m) { m = document.createElement('div'); m.className = 'insert-mark'; $('#program').appendChild(m); }
  const slots = [...document.querySelectorAll('#program .slot')];
  const pr = $('#program').getBoundingClientRect();
  const target = slots[Math.min(i, slots.length - 1)];
  if (!target) return;
  const r = target.getBoundingClientRect();
  const x = i < slots.length ? r.left - 6 : r.right + 1;
  m.style.left = (x - pr.left) + 'px';
  m.style.top = (r.top - pr.top) + 'px';
}

// ---------- botones del juego ----------
$('#btnPlay').onclick = () => run();
$('#btnStop').onclick = () => { sfx.click(); stopRun(); S.marks = []; resetChar(); renderProgram(); };
$('#btnTrash').onclick = () => {
  if (S.running || !S.prog.length) return;
  if (S.sel >= 0) S.prog.splice(S.sel, 1); else S.prog.pop();
  S.sel = -1; sfx.remove(); afterEdit();
};
$('#btnSay').onclick = () => speak(missionText());
$('#btnHome').onclick = () => { sfx.click(); appBack(); };
$('#btnInfo').onclick = () => {
  sfx.click();
  const M = MODES[S.mode];
  openModal({
    color: 'blue', emoji: S.level.host[0], msg: missionText(),
    sub: 'Bloques: ⬆ avanzar una casilla · ↰ girar a la izquierda · ↱ girar a la derecha. Los giros no mueven a Nico de su casilla.',
    actions: [
      { label: '¿Cómo se juega?', cls: '', fn: () => showTutorial() },
      { label: 'Empezar de nuevo', cls: 'warn', fn: () => { closeModal(); S.prog = M.error ? S.level.bugged.prog.slice() : []; S.sel = -1; afterEdit(); } },
      { label: 'Seguir ✔', cls: 'ok', fn: closeModal },
    ],
  });
};
$('#btnHint').onclick = () => {
  if (S.running) return;
  sfx.click();
  S.hint = true;
  const M = MODES[S.mode];
  if (M.error) {
    const b = S.level.bugged;
    const still = b.idx.filter((i) => S.prog[i] === b.prog[i] && S.prog.length === b.prog.length);
    if (still.length) {
      S.marks = []; S.marks[still[0]] = 'hint'; renderProgram();
      speak('Mira el bloque número ' + (still[0] + 1) + '.');
      toast('Mira el bloque número ' + (still[0] + 1));
      setTimeout(() => { if (S.marks[still[0]] === 'hint') { S.marks[still[0]] = ''; renderProgram(); } }, 4000);
      return;
    }
  }
  const res = simulate(S.level, S.level.sol);
  S.footprints = res.steps.filter((st) => st.a === 'F').map((st) => [st.x, st.y]);
  S.footUntil = performance.now() + 5000;
  speak('Sigue las huellas.');
  toast('Sigue las huellas 👣');
};

// ---------- ejecución ----------
async function run() {
  if (S.running) return;
  if (!S.prog.length) { sfx.nope(); toast('Primero arrastra bloques a la zona naranja'); speak('Primero arrastra bloques a la zona naranja.'); return; }
  S.running = true;
  S.sel = -1;
  const id = ++S.runId;
  S.runs++;
  resetChar();
  S.marks = S.prog.map(() => '');
  renderProgram();
  await sleep(250);
  const res = simulate(S.level, S.prog);
  for (let i = 0; i < res.steps.length; i++) {
    if (id !== S.runId) return;
    S.marks[i] = 'cur'; renderProgram();
    await animateStep(res.steps[i], id);
    if (id !== S.runId) return;
    S.marks[i] = res.steps[i].bump ? 'bad' : 'done';
    renderProgram();
  }
  if (id !== S.runId) return;
  S.running = false;
  updateControls();
  renderProgram();
  if (res.ok) win(); else fail(res);
}

function tween(ms, fn, id) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    function f(now) {
      if (id !== S.runId) { resolve(); return; }
      const t = Math.min(1, (now - t0) / ms);
      fn(t);
      if (t < 1) requestAnimationFrame(f); else resolve();
    }
    requestAnimationFrame(f);
  });
}
const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

async function animateStep(st, id) {
  const A = S.anim;
  if (st.a === 'F') {
    if (st.bump) {
      sfx.bump();
      const x0 = A.x, y0 = A.y, [dx, dy] = DIRV[st.d];
      await tween(220, (t) => { A.x = x0 + dx * 0.3 * t; A.y = y0 + dy * 0.3 * t; }, id);
      A.sad = 1;
      await tween(260, (t) => { A.x = x0 + dx * 0.3 * (1 - t); A.y = y0 + dy * 0.3 * (1 - t); A.bump = Math.sin(t * Math.PI * 4) * (1 - t); }, id);
      A.bump = 0;
    } else {
      sfx.step();
      const x0 = A.x, y0 = A.y;
      await tween(520, (t) => { const e = ease(t); A.x = x0 + (st.x - x0) * e; A.y = y0 + (st.y - y0) * e; A.walk = t; }, id);
      A.walk = 0;
    }
  } else {
    sfx.turn();
    const a0 = A.a, a1 = a0 + (st.a === 'R' ? Math.PI / 2 : -Math.PI / 2);
    await tween(380, (t) => { A.a = a0 + (a1 - a0) * ease(t); }, id);
    A.a = a1;
  }
  await sleep(110);
}

function win() {
  const first = S.runs === 1;
  let stars = first && !S.hint ? 3 : (S.runs <= 3 ? 2 : 1);
  if (S.hint) stars = Math.min(stars, 2);
  const k = starKey(S.mode, S.scen, S.lv);
  if (stars > (starsData[k] || 0)) { starsData[k] = stars; store.set('pdc_stars', starsData); }
  S.anim.happy = 1;
  sfx.win();
  confetti();
  const more = S.lv < LEVELS - 1;
  const praise = ['¡Lo has conseguido!', '¡Genial!', '¡Fenomenal!', '¡Muy bien programado!'][Math.floor(Math.random() * 4)];
  const sub = stars === 3 ? '¡A la primera! Eres un gran programador.' : stars === 2 ? '¡Muy bien! Has depurado tu programa.' : '¡Conseguido! Prueba otra vez para ganar más estrellas.';
  setTimeout(() => openModal({
    color: 'green',
    html: `<div class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></div>`,
    msg: praise, sub,
    actions: [
      { label: '↺ Repetir', cls: '', fn: () => { closeModal(); startLevel(S.lv); } },
      ...(more ? [{ label: 'Siguiente ▶', cls: 'ok', fn: () => { closeModal(); startLevel(S.lv + 1); } }] : []),
      { label: 'Niveles', cls: '', fn: () => { closeModal(); show('levels'); } },
    ],
  }), 700);
}

function fail(res) {
  S.anim.sad = 1;
  let msg;
  if (res.fail === 'out') msg = '¡Cuidado! Me salgo del tablero.';
  else if (res.fail === 'crash') msg = res.what && res.what.type === 'host' ? '¡Ups! No puedo pasar por ahí.' : '¡Ups! Me he chocado.';
  else msg = 'Todavía no he llegado.';
  const sub = res.fail === 'short'
    ? 'El programa se ha terminado antes de llegar. ¿Qué bloques faltan o cuáles sobran?'
    : 'Fíjate en el bloque número ' + (res.idx + 1) + ', el que está en rojo.';
  const badIdx = res.fail === 'short' ? -1 : res.idx;
  setTimeout(() => {
    modalOnClose = () => { resetChar(); S.marks = []; if (badIdx >= 0) S.marks[badIdx] = 'bad'; renderProgram(); };
    openModal({ emoji: res.fail === 'short' ? '🤔' : '😵', msg, sub, actions: [{ label: 'Volver a intentarlo', cls: 'ok', fn: closeModal }] });
  }, 400);
}

// =====================================================================  dibujo del tablero
const cv = $('#board'), ctx = cv.getContext('2d');
const fx = $('#fx'), fctx = fx.getContext('2d');
let DPR = 1, BW = 0, BH = 0;
const view = { tw: 60, th: 30, ox: 0, oy: 0, thick: 14 };
const clouds = Array.from({ length: 5 }, (_, i) => ({ x: Math.random(), y: 0.05 + Math.random() * 0.25, s: 0.6 + Math.random() * 0.8, v: 0.004 + Math.random() * 0.006 }));

function layoutBar() {
  const W = window.innerWidth, H = window.innerHeight;
  const portrait = H > W * 1.05;
  document.body.classList.toggle('portrait', portrait);
  const slots = MODES[S.mode].slots;
  let chosen = 40, barH = 120;
  const maxS = portrait ? Math.min(66, Math.floor((W - 40) / 7)) : 66;
  for (let s = maxS; s >= 34; s -= 2) {
    const gap = 6;
    const pal = 3 * s + 2 * 8 + 16;
    const ctrl = s * 1.25 + 2 * s * 1.05 + 16;
    const progW = portrait ? W - 24 - 16 : W - 24 - pal - ctrl - 24 - 16;
    const perRow = Math.max(1, Math.floor((progW + gap) / (s + gap)));
    const rows = Math.ceil(slots / perRow);
    if (rows <= 2) {
      chosen = s;
      const progH = rows * s + (rows - 1) * gap + 16;
      barH = portrait ? Math.max(s * 1.25, s + 16) + 10 + progH + 26 : Math.max(progH, s * 1.25) + 26;
      if (barH < H * 0.42) break;
    }
  }
  document.documentElement.style.setProperty('--slot', chosen + 'px');
  document.documentElement.style.setProperty('--barH', Math.round(barH) + 'px');
}

function onResize() {
  layoutBar();
  const W = window.innerWidth, H = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  fx.width = W * DPR; fx.height = H * DPR;
  const r = cv.getBoundingClientRect();
  BW = r.width; BH = r.height;
  cv.width = Math.max(1, BW * DPR); cv.height = Math.max(1, BH * DPR);
  layoutBoard();
}
window.addEventListener('resize', onResize);

function layoutBoard() {
  if (!S.level) return;
  const n = S.level.n;
  const topPad = Math.min(76, BH * 0.2);
  const availW = BW - 30, availH = BH - topPad - 16;
  // alto ocupado: n*th + grosor + espacio para objetos altos por encima (~0.9 tw)
  const tw = Math.max(20, Math.min(availW / n, availH / (n * 0.5 + 0.25 + 0.9)));
  view.tw = tw; view.th = tw / 2; view.thick = tw * 0.25;
  const total = n * view.th + view.thick + tw * 0.9;
  view.ox = BW / 2;
  view.oy = topPad + (availH - total) / 2 + tw * 0.9;
}
function iso(gx, gy) { return [view.ox + (gx - gy) * view.tw / 2, view.oy + (gx + gy) * view.th / 2]; }

function poly(c, pts, fill, stroke) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.stroke(); }
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.round(Math.min(255, Math.max(0, r * f))); g = Math.round(Math.min(255, Math.max(0, g * f))); b = Math.round(Math.min(255, Math.max(0, b * f)));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
// Caja 3D sobre la casilla (x,y). ins = margen (0-0.5), h = altura en píxeles.
function box(x, y, ins, h, color) {
  const a = iso(x + ins, y + ins), b = iso(x + 1 - ins, y + ins), c = iso(x + 1 - ins, y + 1 - ins), d = iso(x + ins, y + 1 - ins);
  const up = (p) => [p[0], p[1] - h];
  poly(ctx, [d, c, up(c), up(d)], shade(color, 0.78));
  poly(ctx, [c, b, up(b), up(c)], shade(color, 0.62));
  poly(ctx, [up(a), up(b), up(c), up(d)], color);
  return { a, b, c, d, up };
}
function emoji(c, e, x, y, size) {
  c.font = `${Math.round(size)}px ${EMOJI_FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillText(e, x, y);
}
function tree(x, y, t, fruit) {
  const [cx, cy] = iso(x + 0.5, y + 0.5);
  const s = view.tw;
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(cx, cy, s * 0.28, s * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(cx - s * 0.05, cy - s * 0.38, s * 0.1, s * 0.38);
  const sway = Math.sin(t * 1.5 + x * 3 + y) * s * 0.01;
  const greens = ['#2e7d32', '#388e3c', '#43a047'];
  [[0, -0.62, 0.27], [-0.15, -0.5, 0.2], [0.15, -0.5, 0.2], [0, -0.78, 0.18]].forEach(([dx, dy, r], i) => {
    ctx.fillStyle = greens[i % 3];
    ctx.beginPath(); ctx.arc(cx + dx * s + sway, cy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
  });
  if (fruit) {
    ctx.fillStyle = '#e53935';
    [[-0.12, -0.55], [0.1, -0.68], [0.05, -0.48], [-0.04, -0.8]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.arc(cx + dx * s + sway, cy + dy * s, s * 0.035, 0, Math.PI * 2); ctx.fill();
    });
  }
}
function hay(x, y) {
  const h = view.tw * 0.3;
  const B = box(x, y, 0.1, h, '#fdd835');
  ctx.strokeStyle = 'rgba(160,110,0,.5)'; ctx.lineWidth = Math.max(1, view.tw * 0.02);
  for (let k = 1; k < 3; k++) {
    const f = k / 3;
    const p1 = [B.d[0] + (B.c[0] - B.d[0]) * f, B.d[1] + (B.c[1] - B.d[1]) * f];
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p1[0], p1[1] - h);
    const p2 = [B.a[0] + (B.b[0] - B.a[0]) * f, B.a[1] + (B.b[1] - B.a[1]) * f];
    ctx.lineTo(p2[0], p2[1] - h); ctx.stroke();
  }
}
const BUILDING_COLORS = ['#ef9a9a', '#90caf9', '#ffe082', '#ce93d8', '#a5d6a7', '#ffab91'];
function building(x, y, hf, ci) {
  const h = view.tw * (0.55 + hf * 0.6);
  const col = BUILDING_COLORS[ci % BUILDING_COLORS.length];
  const B = box(x, y, 0.08, h, col);
  // ventanas en las dos caras visibles
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  const rows = Math.max(1, Math.floor(h / (view.tw * 0.22)));
  const face = (p, q) => {
    for (let r = 0; r < rows; r++) for (let k = 0; k < 2; k++) {
      const f0 = 0.2 + k * 0.38, f1 = f0 + 0.22;
      const yb = -h * (r + 0.3) / rows, yt = -h * (r + 0.75) / rows;
      const P = (f, yy) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f + yy];
      poly(ctx, [P(f0, yb), P(f1, yb), P(f1, yt), P(f0, yt)], 'rgba(255,255,255,.75)');
    }
  };
  face(B.d, B.c); face(B.c, B.b);
  // tejado
  poly(ctx, [B.up(B.a), B.up(B.b), B.up(B.c), B.up(B.d)], null, 'rgba(0,0,0,.15)');
}

function drawObstacle(x, y, o, t) {
  const sc = S.level.s;
  const [cx, cy] = iso(x + 0.5, y + 0.5);
  const s = view.tw;
  if (sc === 0) {
    if (o.v <= 1) hay(x, y);
    else if (o.v === 2) tree(x, y, t, false);
    else emoji(ctx, '🚜', cx, cy + s * 0.12, s * 0.62);
  } else if (sc === 1) {
    if (o.v <= 1) building(x, y, o.h, x * 3 + y);
    else if (o.v === 2) tree(x, y, t, false);
    else emoji(ctx, o.h > 0.5 ? '🚗' : '🚧', cx, cy + s * 0.1, s * 0.55);
  } else {
    if (o.v <= 1) {
      box(x, y, 0.06, s * 0.1, '#8d6e63');
      emoji(ctx, '🌱', cx - s * 0.16, cy - s * 0.02, s * 0.3);
      emoji(ctx, '🌱', cx + s * 0.16, cy - s * 0.02, s * 0.3);
      emoji(ctx, '🌱', cx, cy + s * 0.1, s * 0.3);
    } else if (o.v === 2) tree(x, y, t, true);
    else emoji(ctx, '🌾', cx, cy + s * 0.12, s * 0.6);
  }
}
function drawHost(x, y, t) {
  const sc = S.level.s, e = S.level.host[0];
  const [cx, cy] = iso(x + 0.5, y + 0.5);
  const s = view.tw;
  const bob = Math.sin(t * 3) * s * 0.02;
  if (sc === 0) {
    // corral con valla
    poly(ctx, [iso(x + 0.05, y + 0.05), iso(x + 0.95, y + 0.05), iso(x + 0.95, y + 0.95), iso(x + 0.05, y + 0.95)], '#a1887f');
    emoji(ctx, e, cx - s * 0.12, cy + s * 0.02 + bob, s * 0.42);
    emoji(ctx, e, cx + s * 0.14, cy + s * 0.12 - bob, s * 0.42);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, s * 0.035);
    const fence = (p, q) => {
      for (let k = 0; k <= 3; k++) {
        const f = k / 3, P = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
        ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[0], P[1] - s * 0.16); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(p[0], p[1] - s * 0.12); ctx.lineTo(q[0], q[1] - s * 0.12); ctx.stroke();
    };
    fence(iso(x + 0.05, y + 0.95), iso(x + 0.95, y + 0.95));
    fence(iso(x + 0.95, y + 0.95), iso(x + 0.95, y + 0.05));
  } else if (sc === 1) {
    box(x, y, 0.06, s * 0.08, '#eceff1');
    emoji(ctx, e, cx, cy + s * 0.12 + bob, s * 0.75);
  } else {
    box(x, y, 0.06, s * 0.1, '#795548');
    emoji(ctx, e, cx - s * 0.15, cy - s * 0.02 + bob, s * 0.34);
    emoji(ctx, e, cx + s * 0.15, cy - s * 0.02 - bob, s * 0.34);
    emoji(ctx, e, cx, cy + s * 0.13 + bob, s * 0.34);
  }
}

// Nico: el personaje. (sx,sy) = pies. s = tamaño. dir: 0 N,1 E,2 S,3 O.
function drawKid(c, sx, sy, s, dir, walk, opts = {}) {
  const swing = Math.sin(walk * Math.PI * 4) * s * 0.06;
  const jump = opts.happy ? Math.abs(Math.sin(performance.now() / 160)) * s * 0.12 : 0;
  sy -= jump;
  const front = dir === 1 || dir === 2;
  const side = dir === 1 || dir === 0 ? 1 : -1; // hacia dónde mira en pantalla
  // piernas
  c.fillStyle = '#1565c0';
  c.fillRect(sx - s * 0.12, sy - s * 0.32 + swing, s * 0.1, s * 0.32 - swing);
  c.fillRect(sx + s * 0.02, sy - s * 0.32 - swing, s * 0.1, s * 0.32 + swing);
  c.fillStyle = '#5d4037';
  c.fillRect(sx - s * 0.14, sy - s * 0.04 + Math.max(0, swing), s * 0.13, s * 0.05);
  c.fillRect(sx + s * 0.01, sy - s * 0.04 + Math.max(0, -swing), s * 0.13, s * 0.05);
  // cuerpo: camiseta y peto
  c.fillStyle = '#ff7043';
  roundRect(c, sx - s * 0.2, sy - s * 0.68, s * 0.4, s * 0.4, s * 0.1); c.fill();
  c.fillStyle = '#1e88e5';
  roundRect(c, sx - s * 0.16, sy - s * 0.52, s * 0.32, s * 0.24, s * 0.05); c.fill();
  if (front) { c.fillStyle = '#ffeb3b'; c.beginPath(); c.arc(sx - s * 0.08, sy - s * 0.48, s * 0.025, 0, 7); c.arc(sx + s * 0.08, sy - s * 0.48, s * 0.025, 0, 7); c.fill(); }
  // brazos
  c.strokeStyle = '#ffcc80'; c.lineWidth = s * 0.08; c.lineCap = 'round';
  const arm = opts.happy ? -s * 0.25 : 0;
  c.beginPath(); c.moveTo(sx - s * 0.2, sy - s * 0.6); c.lineTo(sx - s * 0.27, sy - s * 0.38 - swing + arm); c.stroke();
  c.beginPath(); c.moveTo(sx + s * 0.2, sy - s * 0.6); c.lineTo(sx + s * 0.27, sy - s * 0.38 + swing + arm); c.stroke();
  // cabeza
  const hx = sx, hy = sy - s * 0.86;
  c.fillStyle = '#ffcc80';
  c.beginPath(); c.arc(hx, hy, s * 0.22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6d4c41';
  if (front) {
    c.beginPath(); c.arc(hx, hy - s * 0.04, s * 0.22, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    // ojos y boca hacia el lado al que mira
    const ex = hx + side * s * 0.05;
    c.fillStyle = '#263238';
    if (opts.sad) {
      c.lineWidth = s * 0.025; c.strokeStyle = '#263238';
      [[-0.08, 0], [0.08, 0]].forEach(([dx]) => { c.beginPath(); c.moveTo(ex + dx * s - s * 0.03, hy - s * 0.03); c.lineTo(ex + dx * s + s * 0.03, hy + s * 0.01); c.moveTo(ex + dx * s + s * 0.03, hy - s * 0.03); c.lineTo(ex + dx * s - s * 0.03, hy + s * 0.01); c.stroke(); });
    } else {
      c.beginPath(); c.arc(ex - s * 0.08, hy - s * 0.01, s * 0.03, 0, 7); c.arc(ex + s * 0.08, hy - s * 0.01, s * 0.03, 0, 7); c.fill();
    }
    c.strokeStyle = '#bf360c'; c.lineWidth = s * 0.025;
    c.beginPath();
    if (opts.sad) c.arc(ex, hy + s * 0.13, s * 0.06, Math.PI * 1.15, Math.PI * 1.85);
    else c.arc(ex, hy + s * 0.05, s * 0.07, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    c.fillStyle = 'rgba(255,112,67,.35)';
    c.beginPath(); c.arc(ex - s * 0.13, hy + s * 0.06, s * 0.035, 0, 7); c.arc(ex + s * 0.13, hy + s * 0.06, s * 0.035, 0, 7); c.fill();
  } else {
    c.beginPath(); c.arc(hx, hy + s * 0.02, s * 0.21, Math.PI * 0.95, Math.PI * 2.05); c.fill();
    c.beginPath(); c.arc(hx, hy, s * 0.2, 0, Math.PI * 2); c.fill();
  }
  // sombrero de paja
  c.fillStyle = '#ffca28';
  c.beginPath(); c.ellipse(hx, hy - s * 0.15, s * 0.32, s * 0.08, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(hx, hy - s * 0.22, s * 0.17, s * 0.13, 0, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = '#e53935';
  c.fillRect(hx - s * 0.17, hy - s * 0.22, s * 0.34, s * 0.05);
  c.lineCap = 'butt';
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}

function drawBoard(now) {
  const l = S.level;
  if (!l) return;
  const t = now / 1000;
  const sc = SCENES[l.s];
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // cielo y nubes
  const g = ctx.createLinearGradient(0, 0, 0, BH);
  g.addColorStop(0, sc.sky[0]); g.addColorStop(1, sc.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, BW, BH);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  clouds.forEach((c) => {
    const x = ((c.x + t * c.v) % 1.3) * BW * 1.0 - BW * 0.15, y = c.y * BH, r = 26 * c.s;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.arc(x + r * 1.1, y + r * 0.2, r * 0.8, 0, 7); ctx.arc(x - r * 1.1, y + r * 0.25, r * 0.7, 0, 7); ctx.fill();
  });
  const n = l.n;
  // base del tablero (lados de tierra)
  const L0 = iso(0, n), B0 = iso(n, n), R0 = iso(n, 0), T0 = iso(0, 0);
  const th = view.thick;
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  ctx.beginPath(); ctx.ellipse(B0[0], B0[1] + th + 6, view.tw * n * 0.55, view.th * 0.9, 0, 0, 7); ctx.fill();
  poly(ctx, [L0, B0, [B0[0], B0[1] + th], [L0[0], L0[1] + th]], sc.side[0]);
  poly(ctx, [B0, R0, [R0[0], R0[1] + th], [B0[0], B0[1] + th]], sc.side[1]);
  poly(ctx, [T0, R0, B0, L0], shade(sc.tiles[1], 0.8));
  // casillas
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let col = sc.tiles[(x + y) % 2];
    const corners = [iso(x + 0.03, y + 0.03), iso(x + 0.97, y + 0.03), iso(x + 0.97, y + 0.97), iso(x + 0.03, y + 0.97)];
    poly(ctx, corners, col);
  }
  // casilla de salida
  {
    const p = [iso(l.sx + 0.15, l.sy + 0.15), iso(l.sx + 0.85, l.sy + 0.15), iso(l.sx + 0.85, l.sy + 0.85), iso(l.sx + 0.15, l.sy + 0.85)];
    ctx.lineWidth = 2; poly(ctx, p, 'rgba(255,255,255,.25)', 'rgba(255,255,255,.7)');
  }
  // casilla destino (morada, con brillo)
  {
    const a = 0.7 + 0.15 * Math.sin(t * 4);
    const p = [iso(l.tx + 0.06, l.ty + 0.06), iso(l.tx + 0.94, l.ty + 0.06), iso(l.tx + 0.94, l.ty + 0.94), iso(l.tx + 0.06, l.ty + 0.94)];
    ctx.lineWidth = 3; poly(ctx, p, `rgba(171,71,188,${a + 0.15})`, '#fff');
  }
  // huellas de la pista
  if (S.footprints && now < S.footUntil) {
    S.footprints.forEach(([x, y], i) => {
      const [cx, cy] = iso(x + 0.5, y + 0.5);
      emoji(ctx, '👣', cx, cy + view.tw * 0.08, view.tw * 0.3);
      ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(view.tw * 0.16)}px sans-serif`;
      ctx.fillText(String(i + 1), cx + view.tw * 0.2, cy - view.tw * 0.04);
    });
  }
  // flecha de dirección en el suelo
  const A = S.anim;
  const ax = Math.sin(A.a), ay = -Math.cos(A.a);
  const [kx, ky] = iso(A.x + 0.5, A.y + 0.5);
  const proj = (dx, dy) => [(dx - dy) * view.tw / 2, (dx + dy) * view.th / 2];
  {
    ctx.fillStyle = 'rgba(126,87,194,.55)';
    ctx.beginPath(); ctx.ellipse(kx, ky, view.tw * 0.3, view.th * 0.3, 0, 0, 7); ctx.fill();
    const [fx1, fy1] = proj(ax * 0.48, ay * 0.48);
    const [px1, py1] = proj(-ay * 0.13, ax * 0.13);
    const [bx1, by1] = proj(ax * 0.26, ay * 0.26);
    poly(ctx, [[kx + fx1, ky + fy1], [kx + bx1 + px1, ky + by1 + py1], [kx + bx1 - px1, ky + by1 - py1]], '#fff');
  }
  // objetos ordenados por profundidad
  const items = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = l.cell[y][x];
    if (c) items.push({ d: x + y, f: () => (c.type === 'host' ? drawHost(x, y, t) : drawObstacle(x, y, c, t)) });
  }
  const dir = ((Math.round(A.a / (Math.PI / 2)) % 4) + 4) % 4;
  items.push({
    d: A.x + A.y + 0.01, f: () => {
      const shake = A.bump * view.tw * 0.05;
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.beginPath(); ctx.ellipse(kx, ky, view.tw * 0.16, view.th * 0.16, 0, 0, 7); ctx.fill();
      drawKid(ctx, kx + shake, ky, view.tw * 0.62, dir, A.walk, { sad: A.sad > 0 && !S.running ? true : A.bump !== 0, happy: A.happy > 0 });
    },
  });
  items.sort((p, q) => p.d - q.d).forEach((it) => it.f());
}

// =====================================================================  confeti
const parts = [];
function confetti() {
  const W = window.innerWidth, H = window.innerHeight;
  const cols = ['#ff5252', '#ffeb3b', '#69f0ae', '#40c4ff', '#e040fb', '#ffab40'];
  for (let i = 0; i < 160; i++) {
    parts.push({ x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 14 - 4,
      r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: cols[i % cols.length], life: 1 });
  }
}
function drawFx() {
  fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  fctx.clearRect(0, 0, fx.width, fx.height);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.45; p.vx *= 0.99; p.r += p.vr; p.life -= 0.008;
    if (p.life <= 0 || p.y > window.innerHeight + 20) { parts.splice(i, 1); continue; }
    fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.r);
    fctx.globalAlpha = Math.min(1, p.life * 2); fctx.fillStyle = p.c; fctx.fillRect(-6, -3, 12, 6); fctx.restore();
  }
}

// =====================================================================  bucle principal
const homeKid = $('#homeKid'), hctx = homeKid.getContext('2d');
function drawHomeKid(now) {
  hctx.clearRect(0, 0, homeKid.width, homeKid.height);
  const dir = Math.floor(now / 1600) % 2 ? 2 : 1;
  hctx.fillStyle = 'rgba(0,0,0,.15)';
  hctx.beginPath(); hctx.ellipse(110, 245, 60, 12, 0, 0, 7); hctx.fill();
  drawKid(hctx, 110, 240, 230, dir, (now / 900) % 1, { happy: false });
}
function frame(now) {
  if (S.screen === 'game') drawBoard(now);
  else if (S.screen === 'home') drawHomeKid(now);
  if (parts.length) drawFx(); else if (fx._dirty !== false) { fctx.clearRect(0, 0, fx.width, fx.height); fx._dirty = false; }
  if (parts.length) fx._dirty = true;
  requestAnimationFrame(frame);
}

// Arranque
renderSettings();
onResize();
requestAnimationFrame(frame);

// Ganchos para pruebas automáticas
window.__pdc = { S, MODES, getLevel, simulate, startLevel, show, run, settings };
