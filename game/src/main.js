// Double Take Atlas — a spot-the-difference game in four illustrated places.
// Two near-identical pictures sit side by side; click (or keyboard-aim and
// press Enter) every spot where the right picture quietly changed. Twelve
// differences hide in each scene. No network, no assets: every picture is
// drawn with canvas vector shapes from scenes.js, deterministically.

import { SCENES, PW, PH } from './scenes.js';

const W = 1280, H = 720;
const PANEL_Y = 116;
const LEFT_X = 26, RIGHT_X = 658;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);

const state = {
  scene: 0,
  found: new Set(),
  foundAt: new Map(),
  completed: new Set(),
  score: 0,
  sceneScore: 0,
  mistakes: 0,
  hints: 0,
  seconds: 0,
  paused: false,
  won: false,
  hintId: null,
  hintT: 0,
  shakeT: 0,
  wrong: null, // {panel, x, y, t}
  message: '',
  messageT: 0,
  cross: { x: LEFT_X + PW / 2, y: PANEL_Y + PH / 2, on: false },
  mouse: { x: -99, y: -99 },
  lens: false,
  streak: 0,
  confetti: [],
};

let panelCache = null; // {scene, left, right} offscreen bitmaps
let buttons = [];

function sceneDef() { return SCENES[state.scene]; }
function leftCount() { return sceneDef().diffs.length - state.found.size; }

function renderPanels() {
  const mk = (diffSet) => {
    const cv = document.createElement('canvas');
    cv.width = PW; cv.height = PH;
    sceneDef().draw(cv.getContext('2d'), diffSet);
    return cv;
  };
  panelCache = {
    scene: state.scene,
    left: mk(new Set()),
    right: mk(new Set(sceneDef().diffs.map((d) => d.id))),
  };
}

function loadScene(i, keepScore = true) {
  state.scene = ((i % SCENES.length) + SCENES.length) % SCENES.length;
  state.found = new Set();
  state.foundAt = new Map();
  state.sceneScore = 0;
  state.seconds = 0;
  state.paused = false;
  state.won = false;
  state.hintId = null;
  state.hintT = 0;
  state.wrong = null;
  state.streak = 0;
  if (!keepScore) { state.score = 0; state.mistakes = 0; state.hints = 0; state.completed = new Set(); }
  renderPanels();
  announce(`${sceneDef().name}. ${leftCount()} differences to find.`);
}

function announce(text) { statusEl.textContent = text; }
function say(text) { state.message = text; state.messageT = 3.2; announce(text); }

/* ---------- sound: tiny procedural WebAudio blips, no assets ---------- */
let audio = null;
function tone(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + when;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* sound is decoration only */ }
}
const sfx = {
  good: () => { tone(880, 0.1); tone(1318, 0.16, 'sine', 0.06, 0.07); },
  bad: () => tone(160, 0.2, 'square', 0.035),
  hint: () => tone(1046, 0.14, 'triangle', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.11)),
};

/* ---------- guessing ---------- */
function guess(panel, px, py) {
  if (state.paused || state.won) return;
  const hit = sceneDef().diffs.find(
    (d) => !state.found.has(d.id) && Math.hypot(d.x - px, d.y - py) <= d.r + 8,
  );
  if (hit) {
    state.found.add(hit.id);
    state.foundAt.set(hit.id, performance.now());
    state.streak += 1;
    const pts = 100 + Math.min(50, (state.streak - 1) * 10);
    state.score += pts; state.sceneScore += pts;
    if (state.hintId === hit.id) { state.hintId = null; state.hintT = 0; }
    sfx.good();
    if (leftCount() === 0) {
      state.won = true;
      state.completed.add(state.scene);
      const bonus = Math.max(0, 300 - Math.floor(state.seconds) * 2) + (state.mistakes === 0 ? 150 : 0);
      state.score += bonus; state.sceneScore += bonus;
      sfx.win();
      const cols = ['#ffb703', '#ef476f', '#06d6a0', '#4cc9f0', '#f4f1de'];
      for (let i = 0; i < 130; i++) {
        state.confetti.push({
          x: 120 + (i * 89) % 1040, y: -20 - (i * 37) % 180,
          vx: ((i * 53) % 70) - 35, vy: 130 + (i * 29) % 150,
          rot: (i * 0.7) % 6.28, vr: ((i * 31) % 60) / 10 - 3,
          col: cols[i % cols.length],
        });
      }
      say(state.completed.size === SCENES.length
        ? 'Atlas complete — every difference found!'
        : `Scene complete! Bonus +${bonus}. Press N for the next place.`);
    } else {
      say(`${hit.label}. ${leftCount()} left.`);
    }
  } else {
    state.mistakes += 1;
    state.streak = 0;
    state.score = Math.max(0, state.score - 25);
    state.sceneScore = Math.max(0, state.sceneScore - 25);
    state.shakeT = 0.35;
    state.wrong = { panel, x: px, y: py, t: 0.7 };
    sfx.bad();
    say('Not there — that spot is identical. −25');
  }
}

function useHint() {
  if (state.paused || state.won) return;
  const rest = sceneDef().diffs.filter((d) => !state.found.has(d.id));
  if (!rest.length) return;
  // Deterministic rotation through the remaining differences.
  const pick = rest[state.hints % rest.length];
  state.hints += 1;
  state.hintId = pick.id;
  state.hintT = 2.8;
  state.score = Math.max(0, state.score - 50);
  state.sceneScore = Math.max(0, state.sceneScore - 50);
  sfx.hint();
  say('Hint: watch the pulsing ring. −50');
}

function restartScene() {
  state.score = Math.max(0, state.score - state.sceneScore);
  loadScene(state.scene);
  say('Scene restarted. Twelve differences again.');
}

/* ---------- drawing ---------- */
function rr(x, y, w, h, rad, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.fill();
}
function text(str, x, y, size, col, align = 'left', weight = 800) {
  ctx.fillStyle = col;
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}

function drawPanel(x, bitmap, tag, panelIdx, now) {
  const shake = state.shakeT > 0 ? Math.sin(now / 28) * 5 * state.shakeT * 2.4 : 0;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  rr(x - 5 + shake, PANEL_Y - 5, PW + 10, PH + 10, 18, '#fff8ec');
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + shake, PANEL_Y, PW, PH, 13); ctx.clip();
  ctx.drawImage(bitmap, x + shake, PANEL_Y);
  // found markers on BOTH panels
  for (const d of sceneDef().diffs) {
    if (!state.found.has(d.id)) continue;
    const age = Math.min(1, (now - (state.foundAt.get(d.id) || 0)) / 260);
    const pop = 1 + (1 - age) * 0.55;
    const mx = x + shake + d.x, my = PANEL_Y + d.y, mr = (d.r * 0.72 + 6) * pop;
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,236,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, mr + 4, 0, 7); ctx.stroke();
    const bx = mx + mr * 0.78, by = my - mr * 0.78;
    ctx.fillStyle = '#06d6a0'; ctx.beginPath(); ctx.arc(bx, by, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx - 1.5, by + 5); ctx.lineTo(bx + 7, by - 5); ctx.stroke();
  }
  // hint pulse on both panels
  if (state.hintId && state.hintT > 0) {
    const d = sceneDef().diffs.find((v) => v.id === state.hintId);
    if (d) {
      const pulse = 1 + Math.sin(now / 130) * 0.16;
      const hx = x + shake + d.x, hy = PANEL_Y + d.y;
      ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.arc(hx, hy, (d.r + 12) * pulse, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(239,71,111,.45)'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(hx, hy, (d.r + 24) * pulse, 0, 7); ctx.stroke();
    }
  }
  // wrong-click X
  if (state.wrong && state.wrong.panel === panelIdx && state.wrong.t > 0) {
    const wx = x + shake + state.wrong.x, wy = PANEL_Y + state.wrong.y;
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx - 14, wy - 14); ctx.lineTo(wx + 14, wy + 14);
    ctx.moveTo(wx + 14, wy - 14); ctx.lineTo(wx - 14, wy + 14);
    ctx.stroke();
  }
  ctx.restore();
  // tag pill
  rr(x + 14, PANEL_Y + 12, panelIdx === 0 ? 118 : 104, 30, 15, 'rgba(20,16,33,.78)');
  text(tag, x + 14 + (panelIdx === 0 ? 59 : 52), PANEL_Y + 28, 16, '#fff8ec', 'center', 800);
}

function drawButton(x, y, w, h, label, action, hot = false) {
  rr(x, y, w, h, 13, hot ? '#ffb703' : 'rgba(255,248,236,.13)');
  ctx.strokeStyle = hot ? '#ffb703' : 'rgba(255,248,236,.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, 19, hot ? '#241a12' : '#fff8ec', 'center', 800);
  buttons.push({ x, y, w, h, action });
}

function draw(now) {
  buttons = [];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d1433'); g.addColorStop(0.6, '#241640'); g.addColorStop(1, '#17102a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // faint atlas dots
  ctx.fillStyle = 'rgba(255,248,236,.07)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % W, y = (i * 97) % H;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
  }
  const sc = sceneDef();
  // header
  text('DOUBLE TAKE ATLAS', 28, 34, 33, '#fff8ec');
  text(`${state.scene + 1} · ${sc.name} — ${sc.sub}`, 28, 72, 19, '#cdbfe8', 'left', 600);
  // giant remaining counter
  const left = leftCount();
  rr(496, 12, 288, 84, 20, left === 0 ? '#06d6a0' : '#ffb703');
  text(left === 0 ? 'ALL FOUND!' : `${left} LEFT`, 640, 46, left === 0 ? 42 : 52, '#241a12', 'center', 900);
  text(`${state.found.size} of ${sc.diffs.length} differences found`, 640, 82, 17, '#5b4310', 'center', 700);
  // score / time / mistakes
  text(`SCORE ${state.score}`, 1252, 32, 27, '#fff8ec', 'right', 900);
  text(`⏱ ${fmtTime(state.seconds)}   ✕ ${state.mistakes}   💡 ${state.hints}`, 1252, 70, 19, '#cdbfe8', 'right', 700);
  if (state.streak >= 3) text(`🔥 streak ×${state.streak}`, 1252, 94, 16, '#ffb703', 'right', 800);

  if (!panelCache || panelCache.scene !== state.scene) renderPanels();
  drawPanel(LEFT_X, panelCache.left, 'ORIGINAL', 0, now);
  drawPanel(RIGHT_X, panelCache.right, 'ALTERED', 1, now);

  // keyboard crosshair
  if (state.cross.on && !state.paused && !state.won) {
    const { x, y } = state.cross;
    ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#ef476f';
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 26);
    ctx.stroke();
    ctx.fillStyle = '#ef476f'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  }

  // footer: progress dots
  const fy = 624;
  sc.diffs.forEach((d, i) => {
    const x = 44 + i * 34, y = fy + 16;
    ctx.fillStyle = state.found.has(d.id) ? '#06d6a0' : 'rgba(255,248,236,.22)';
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
    if (state.found.has(d.id)) {
      ctx.strokeStyle = '#123524'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x - 1, y + 4.5); ctx.lineTo(x + 6, y - 4.5); ctx.stroke();
    }
  });
  text(state.messageT > 0 ? state.message : 'Click a difference on either picture.',
    28, fy + 56, 19, state.messageT > 0 ? '#ffe9a3' : '#cdbfe8', 'left', 650);

  drawButton(470, fy - 2, 128, 46, '💡 Hint (H)', useHint, state.hintT > 0);
  drawButton(610, fy - 2, 128, 46, state.paused ? '▶ Resume' : '⏸ Pause (P)', togglePause);
  drawButton(750, fy - 2, 142, 46, '↺ Restart (R)', restartScene);
  drawButton(904, fy - 2, 150, 46, 'Next place →', () => loadScene(state.scene + 1), state.won);
  // scene tabs
  SCENES.forEach((s, i) => {
    const x = 1072 + i * 48;
    const active = i === state.scene;
    rr(x, fy - 2, 42, 46, 12, active ? '#ef476f' : 'rgba(255,248,236,.13)');
    text(String(i + 1), x + 21, fy + 20, 20, '#fff8ec', 'center', 900);
    if (state.completed.has(i)) text('✓', x + 21, fy + 38, 13, '#06d6a0', 'center', 900);
    buttons.push({ x, y: fy - 2, w: 42, h: 46, action: () => loadScene(i) });
  });
  text('Keys: arrows/WASD aim · Enter guess · H hint · Z magnifier · P pause · R restart · N next · 1–4 place',
    1252, fy + 68, 15, 'rgba(205,191,232,.75)', 'right', 600);

  // magnifier lens (Z): a 2.2x crop of whichever panel it hovers over
  if (state.lens && !state.paused && !state.won) {
    const c = state.cross.on ? state.cross : state.mouse;
    const hit = panelAt(c.x, c.y);
    if (hit) {
      const bmp = hit.panel === 0 ? panelCache.left : panelCache.right;
      const R = 96, zoom = 2.2, src = (R * 2) / zoom;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, 7); ctx.fillStyle = '#fff8ec'; ctx.fill();
      ctx.clip();
      ctx.drawImage(bmp, hit.px - src / 2, hit.py - src / 2, src, src, c.x - R, c.y - R, R * 2, R * 2);
      ctx.restore();
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, 7); ctx.stroke();
      rr(c.x - 34, c.y + R - 14, 68, 28, 14, '#ffb703');
      text('2.2× 🔍', c.x, c.y + R + 1, 16, '#241a12', 'center', 900);
    }
  }
  // win confetti
  for (const p of state.confetti) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.col; ctx.fillRect(-6, -3.5, 12, 7);
    ctx.restore();
  }

  if (state.paused) overlay('⏸ PAUSED', 'Press P or Resume to keep hunting.');
  if (state.won) {
    overlay(
      state.completed.size === SCENES.length ? '🏆 ATLAS COMPLETE!' : '🎉 SCENE COMPLETE!',
      `Score ${state.score} · time ${fmtTime(state.seconds)} · mistakes ${state.mistakes} · press N →`,
    );
  }
}

function overlay(title, sub) {
  ctx.fillStyle = 'rgba(15,10,28,.66)'; ctx.fillRect(0, 0, W, H);
  rr(300, 272, 680, 176, 24, '#fff8ec');
  text(title, 640, 332, 46, '#241a12', 'center', 900);
  text(sub, 640, 392, 20, '#5b4a6e', 'center', 650);
}

function togglePause() {
  if (state.won) return;
  state.paused = !state.paused;
  say(state.paused ? 'Paused.' : 'Back to hunting.');
}

/* ---------- input ---------- */
function toStage(ev) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2, oy = (rect.height - H * scale) / 2;
  return { x: (ev.clientX - rect.left - ox) / scale, y: (ev.clientY - rect.top - oy) / scale };
}
function panelAt(x, y) {
  if (y < PANEL_Y || y > PANEL_Y + PH) return null;
  if (x >= LEFT_X && x <= LEFT_X + PW) return { panel: 0, px: x - LEFT_X, py: y - PANEL_Y };
  if (x >= RIGHT_X && x <= RIGHT_X + PW) return { panel: 1, px: x - RIGHT_X, py: y - PANEL_Y };
  return null;
}
canvas.addEventListener('pointermove', (ev) => { state.mouse = toStage(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  const p = toStage(ev);
  state.mouse = p;
  const btn = buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { btn.action(); return; }
  const hit = panelAt(p.x, p.y);
  if (hit) guess(hit.panel, hit.px, hit.py);
});

const held = new Set();
addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
  held.add(k);
  if (k.startsWith('arrow') || 'wasd'.includes(k)) state.cross.on = true;
  if (k === 'enter' || k === ' ') {
    state.cross.on = true;
    const hit = panelAt(state.cross.x, state.cross.y);
    if (hit) guess(hit.panel, hit.px, hit.py);
  } else if (k === 'h') useHint();
  else if (k === 'z') { state.lens = !state.lens; say(state.lens ? 'Magnifier on — move over a picture. Z again to put it away.' : 'Magnifier off.'); }
  else if (k === 'p') togglePause();
  else if (k === 'r') restartScene();
  else if (k === 'n') loadScene(state.scene + 1);
  else if (k >= '1' && k <= '4') loadScene(Number(k) - 1);
});
addEventListener('keyup', (ev) => held.delete(ev.key.toLowerCase()));

/* ---------- sizing + main loop ---------- */
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused && !state.won && !shot) state.seconds += dt;
  if (state.hintT > 0) state.hintT -= dt;
  if (state.shakeT > 0) state.shakeT -= dt;
  if (state.wrong && state.wrong.t > 0) state.wrong.t -= dt;
  if (state.messageT > 0) state.messageT -= dt;
  for (const p of state.confetti) { p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  state.confetti = state.confetti.filter((p) => p.y < H + 30);
  // crosshair movement
  const sp = (held.has('shift') ? 620 : 330) * dt;
  if (held.has('arrowleft') || held.has('a')) state.cross.x -= sp;
  if (held.has('arrowright') || held.has('d')) state.cross.x += sp;
  if (held.has('arrowup') || held.has('w')) state.cross.y -= sp;
  if (held.has('arrowdown') || held.has('s')) state.cross.y += sp;
  state.cross.x = Math.max(LEFT_X, Math.min(RIGHT_X + PW, state.cross.x));
  state.cross.y = Math.max(PANEL_Y, Math.min(PANEL_Y + PH, state.cross.y));

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#141021'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  draw(now);
  requestAnimationFrame(frame);
}

/* ---------- screenshot presets: real gameplay states, frozen timer ---------- */
const SHOT_PRESETS = {
  1: { scene: 0, found: 6, hint: 'sign', score: 640, seconds: 74, mistakes: 1 },
  2: { scene: 1, found: 5, hint: false, score: 1180, seconds: 96, mistakes: 2 },
  3: { scene: 2, found: 7, hint: 'can', score: 1930, seconds: 63, mistakes: 0 },
  4: { scene: 3, found: 4, hint: false, score: 2470, seconds: 88, mistakes: 3 },
};
loadScene(0, false);
if (SHOT_PRESETS[shot]) {
  const p = SHOT_PRESETS[shot];
  loadScene(p.scene);
  sceneDef().diffs.slice(0, p.found).forEach((d) => {
    state.found.add(d.id);
    state.foundAt.set(d.id, performance.now() - 1000);
  });
  state.score = p.score; state.seconds = p.seconds; state.mistakes = p.mistakes;
  state.completed = new Set(Array.from({ length: p.scene }, (_, i) => i));
  if (p.hint) {
    state.hintId = p.hint;
    state.hintT = 999;
    state.hints = 1;
  }
  state.message = `${sceneDef().diffs[p.found - 1].label}. ${leftCount()} left.`;
  state.messageT = 999;
}
requestAnimationFrame(frame);

// Test/debug handle (also handy for curious players in the console).
window.DOUBLE_TAKE = {
  state: () => ({
    scene: state.scene, found: state.found.size, left: leftCount(),
    score: state.score, mistakes: state.mistakes, hints: state.hints,
    paused: state.paused, won: state.won, hintId: state.hintId,
    completed: [...state.completed],
  }),
  diffs: () => sceneDef().diffs.map((d) => ({ ...d, found: state.found.has(d.id) })),
  layout: { W, H, PANEL_Y, LEFT_X, RIGHT_X, PW, PH },
  guess, useHint, loadScene,
};
