// Double Take Atlas — four hand-drawn vector scenes. Each scene is drawn twice:
// once plain (left panel) and once with a set of difference ids switched on
// (right panel). Every difference is data: position, hit radius and label, and
// the drawing code branches on it, so what the player must spot is exactly what
// actually changed. All decoration uses a fixed-seed generator re-seeded on
// every draw, so both panels share identical texture and the game is fully
// deterministic. Panel space is 596 x 478.

export const PW = 596;
export const PH = 478;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const C = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const E = (c, x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); };
function R(c, x, y, w, h, col, rad = 0) {
  c.fillStyle = col; c.beginPath();
  if (rad > 0) c.roundRect(x, y, w, h, rad); else c.rect(x, y, w, h);
  c.fill();
}
function P(c, pts, col) {
  c.fillStyle = col; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function L(c, x1, y1, x2, y2, col, w = 3) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function ring(c, x, y, r, col, w = 3) {
  c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
function star(c, x, y, r, col, points = 5, rot = -Math.PI / 2) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = rot + (i * Math.PI) / points;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function bird(c, x, y, s, col) {
  c.strokeStyle = col; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(x - s * 0.55, y, s * 0.55, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
  c.beginPath(); c.arc(x + s * 0.55, y, s * 0.55, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
}
function cat(c, x, y, s, body, stripe) {
  E(c, x, y, 34 * s, 20 * s, body);                       // body
  C(c, x + 30 * s, y - 18 * s, 16 * s, body);            // head
  P(c, [[x + 18 * s, y - 30 * s], [x + 22 * s, y - 46 * s], [x + 30 * s, y - 32 * s]], body);
  P(c, [[x + 34 * s, y - 32 * s], [x + 42 * s, y - 46 * s], [x + 44 * s, y - 28 * s]], body);
  c.strokeStyle = body; c.lineWidth = 7 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 32 * s, y - 4 * s);
  c.quadraticCurveTo(x - 52 * s, y - 26 * s, x - 44 * s, y - 44 * s); c.stroke();
  for (let i = -1; i < 2; i++) L(c, x + i * 14 * s, y - 18 * s, x + i * 14 * s, y - 6 * s, stripe, 4 * s);
  C(c, x + 36 * s, y - 20 * s, 2.6 * s, '#241a12');
  L(c, x + 42 * s, y - 12 * s, x + 54 * s, y - 14 * s, '#241a12', 1.6 * s);
  L(c, x + 42 * s, y - 9 * s, x + 54 * s, y - 6 * s, '#241a12', 1.6 * s);
}
function crate(c, x, y, w, h, col, fruit) {
  R(c, x, y, w, h, col, 4);
  L(c, x + 4, y + h * 0.36, x + w - 4, y + h * 0.36, 'rgba(0,0,0,.25)', 3);
  L(c, x + 4, y + h * 0.7, x + w - 4, y + h * 0.7, 'rgba(0,0,0,.25)', 3);
  const n = Math.max(3, Math.floor(w / 22));
  for (let i = 0; i < n; i++) {
    const fx = x + 14 + i * ((w - 28) / (n - 1));
    C(c, fx, y - 4, 10, fruit);
    E(c, fx + 4, y - 14, 6, 3, '#3f7d3a', -0.6);
  }
}
function lanternString(c, x1, y1, x2, y2, sag, cols, skip = -1) {
  const n = 7;
  c.strokeStyle = 'rgba(40,24,16,.65)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); c.stroke();
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    const t = (i + 0.5) / n;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    L(c, x, y, x, y + 8, 'rgba(40,24,16,.65)', 2);
    E(c, x, y + 20, 11, 13, cols[i % cols.length]);
    E(c, x - 3, y + 15, 4, 6, 'rgba(255,255,255,.45)');
    R(c, x - 5, y + 6, 10, 4, '#5b3a22');
  }
}

/* ---------------- Scene 1: Dawn Market ---------------- */
function drawMarket(c, d) {
  const has = (id) => d.has(id);
  grad(c, 0, 0, PW, PH, [[0, '#ffd9a0'], [0.45, '#ffb37c'], [1, '#f28c6b']]);
  // sun
  C(c, 516, 66, 46, has('sun') ? '#ff5d8f' : '#fff3b0');
  ring(c, 516, 66, 58, 'rgba(255,243,176,.55)', 6);
  // distant rooftops
  const roofs = [[-10, 150, 150, '#b5533c'], [120, 128, 170, '#a34a38'], [270, 156, 150, '#b5533c'], [400, 122, 210, '#9c4433']];
  for (const [x, y, w, col] of roofs) {
    R(c, x, y + 34, w, 150, '#e8b08a');
    P(c, [[x - 8, y + 38], [x + w / 2, y - 6], [x + w + 8, y + 38]], col);
    for (let i = 0; i < 4; i++) R(c, x + 18 + i * (w / 4), y + 62, 20, 28, '#7a4a3a', 3);
  }
  // chimney + smoke (difference: smoke gone)
  R(c, 52, 96, 22, 44, '#8a5a44');
  if (!has('smoke')) {
    C(c, 63, 84, 10, 'rgba(255,250,240,.9)'); C(c, 74, 66, 14, 'rgba(255,250,240,.75)');
    C(c, 90, 46, 18, 'rgba(255,250,240,.55)');
  }
  // roof flag (difference: flag colour)
  L(c, 205, 118, 205, 76, '#5b3a22', 4);
  P(c, [[205, 76], [238, 86], [205, 98]], has('flag') ? '#2a9d8f' : '#e63946');
  // birds (difference: one bird gone)
  bird(c, 120, 58, 16, '#6b3a2a'); bird(c, 196, 40, 12, '#6b3a2a');
  if (!has('bird')) bird(c, 150, 84, 14, '#6b3a2a');
  bird(c, 330, 52, 13, '#6b3a2a'); bird(c, 392, 78, 11, '#6b3a2a');
  // lit window on the right house (difference: goes dark)
  R(c, 448, 196, 34, 44, has('window') ? '#54423a' : '#ffe9a3', 4);
  L(c, 465, 196, 465, 240, '#8a5a44', 3); L(c, 448, 218, 482, 218, '#8a5a44', 3);
  // ground
  grad(c, 0, 356, PW, 122, [[0, '#c97b52'], [1, '#a85f3e']]);
  const r = rng(11);
  for (let i = 0; i < 90; i++) E(c, r() * PW, 362 + r() * 110, 7 + r() * 10, 3, 'rgba(0,0,0,.10)');
  // lantern strings (difference: one lantern missing)
  lanternString(c, 8, 176, 300, 150, 46, ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a'], has('lantern') ? 3 : -1);
  lanternString(c, 300, 150, 590, 182, 42, ['#2a9d8f', '#e9c46a', '#e63946', '#f4a261']);
  // left stall with striped awning (difference: stripe colour)
  R(c, 34, 300, 196, 96, '#8a5a44', 4);
  R(c, 34, 300, 196, 16, '#6f4633');
  for (let i = 0; i < 8; i++) {
    const col = i % 2 ? '#fff6e8' : (has('awning') ? '#2a9d8f' : '#e63946');
    P(c, [[22 + i * 27, 300], [49 + i * 27, 300], [40 + i * 27, 246], [30 + i * 27, 246]], col);
  }
  L(c, 40, 246, 40, 396, '#5b3a22', 6); L(c, 224, 246, 224, 396, '#5b3a22', 6);
  crate(c, 48, 352, 84, 40, '#a9744f', has('fruit') ? '#7bc950' : '#e63946');
  crate(c, 142, 352, 76, 40, '#96683f', '#f4a261');
  crate(c, 84, 318, 70, 34, '#b07f52', '#9b5de5');
  // hanging sign (difference: round becomes square)
  L(c, 322, 196, 322, 224, '#5b3a22', 4);
  if (has('sign')) R(c, 296, 224, 52, 52, '#2a9d8f', 6);
  else C(c, 322, 250, 27, '#2a9d8f');
  star(c, 322, 250, 14, '#fff6e8');
  // centre umbrella stall (difference: umbrella colour)
  L(c, 392, 268, 392, 402, '#5b3a22', 6);
  for (let i = 0; i < 6; i++) {
    const a1 = Math.PI + (i * Math.PI) / 6, a2 = Math.PI + ((i + 1) * Math.PI) / 6;
    P(c, [[392, 268], [392 + Math.cos(a1) * 104, 268 + Math.sin(a1) * 62],
          [392 + Math.cos(a2) * 104, 268 + Math.sin(a2) * 62]],
      i % 2 ? '#fff6e8' : (has('umbrella') ? '#4361ee' : '#f4a261'));
  }
  R(c, 322, 368, 140, 30, '#8a5a44', 4);
  crate(c, 330, 332, 62, 36, '#a9744f', '#e9c46a');
  crate(c, 400, 332, 56, 36, '#96683f', '#ef476f');
  // right stall jars + bread
  R(c, 486, 316, 96, 80, '#7a4a3a', 4);
  for (let i = 0; i < 3; i++) {
    R(c, 496 + i * 30, 282, 22, 34, ['#2a9d8f', '#e9c46a', '#e63946'][i], 5);
    R(c, 500 + i * 30, 274, 14, 9, '#5b3a22', 2);
  }
  for (let i = 0; i < 3; i++) E(c, 508 + i * 28, 344, 15, 9, '#e0aa6e', -0.3);
  // flower pots (difference: one pot missing)
  const pot = (x, col) => {
    P(c, [[x - 16, 428], [x + 16, 428], [x + 11, 458], [x - 11, 458]], '#b5533c');
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      C(c, x + Math.cos(a) * 18, 424 + Math.sin(a) * 16, 8, col);
    }
    C(c, x, 420, 7, '#fff6e8');
  };
  pot(262, '#ef476f');
  if (!has('pot')) pot(548, '#9b5de5');
  pot(60, '#e9c46a');
  // market cat (difference: coat colour)
  cat(c, 452, 448, 0.95, has('cat') ? '#8d99ae' : '#f4842c', has('cat') ? '#5c677d' : '#c25e1e');
  // bunting between the stalls + cobblestones
  c.strokeStyle = 'rgba(91,58,34,.6)'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(232, 258); c.quadraticCurveTo(310, 292, 392, 252); c.stroke();
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const bx = 232 + t * 160, by = 258 + Math.sin(t * Math.PI) * 26 - t * 6;
    P(c, [[bx - 11, by], [bx + 11, by], [bx, by + 22]], ['#e63946', '#2a9d8f', '#e9c46a'][i % 3]);
  }
  const rc = rng(13);
  for (let i = 0; i < 26; i++) {
    const cx = 16 + rc() * 564, cy = 404 + rc() * 64;
    c.strokeStyle = 'rgba(90,45,25,.35)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(cx, cy, 15 + rc() * 12, 6, 0, 0, 7); c.stroke();
  }
  // sacks and basket
  E(c, 258, 452, 26, 20, '#c9a06c'); E(c, 292, 458, 20, 15, '#b98d57');
  P(c, [[150, 430], [196, 430], [188, 462], [158, 462]], '#a9744f');
  for (let i = 0; i < 4; i++) C(c, 160 + i * 10, 428, 8, '#7bc950');
}

/* ---------------- Scene 2: The Clockmaker's Bench ---------------- */
function gear(c, x, y, r, teeth, col, hole) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const rr = i % 2 ? r * 0.82 : r;
    const a = (i * Math.PI) / teeth;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
  C(c, x, y, r * 0.34, hole);
}
function drawClock(c, d) {
  const has = (id) => d.has(id);
  grad(c, 0, 0, PW, PH, [[0, '#232946'], [0.7, '#1b2038'], [1, '#141830']]);
  const r = rng(23);
  for (let i = 0; i < 60; i++) C(c, r() * PW, r() * 300, 1.6, 'rgba(255,255,255,.35)');
  // window with moon (difference: a star beside the moon vanishes)
  R(c, 36, 36, 150, 190, '#0f1430', 10);
  ring(c, 111, 131, 0, '#000', 0);
  c.strokeStyle = '#8a6d3b'; c.lineWidth = 8; c.beginPath(); c.roundRect(36, 36, 150, 190, 10); c.stroke();
  L(c, 111, 36, 111, 226, '#8a6d3b', 6); L(c, 36, 131, 186, 131, '#8a6d3b', 6);
  C(c, 82, 84, 24, '#f4f1de'); C(c, 94, 76, 20, '#0f1430');
  star(c, 148, 66, 7, '#ffe9a3'); star(c, 60, 168, 6, '#ffe9a3');
  if (!has('star')) star(c, 150, 176, 9, '#ffe9a3');
  star(c, 84, 196, 5, '#ffe9a3');
  // big wall clock (difference: the time changes)
  C(c, 330, 138, 92, '#8a6d3b'); C(c, 330, 138, 80, '#f4f1de');
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const big = i % 3 === 0;
    L(c, 330 + Math.cos(a) * (big ? 62 : 68), 138 + Math.sin(a) * (big ? 62 : 68),
         330 + Math.cos(a) * 74, 138 + Math.sin(a) * 74, '#232946', big ? 6 : 3);
  }
  const hourA = has('hands') ? -Math.PI / 2 + 2.6 : -Math.PI / 2 + 0.55;
  const minA = has('hands') ? -Math.PI / 2 + 5.4 : -Math.PI / 2 + 3.7;
  L(c, 330, 138, 330 + Math.cos(hourA) * 42, 138 + Math.sin(hourA) * 42, '#232946', 9);
  L(c, 330, 138, 330 + Math.cos(minA) * 62, 138 + Math.sin(minA) * 62, '#b5533c', 6);
  C(c, 330, 138, 8, '#8a6d3b');
  // pendulum (difference: round bob becomes a star)
  L(c, 330, 230, 330, 318, '#c9a227', 5);
  if (has('pendulum')) star(c, 330, 336, 24, '#e9c46a');
  else { C(c, 330, 336, 21, '#e9c46a'); C(c, 322, 328, 6, 'rgba(255,255,255,.6)'); }
  // gears on the wall (difference: small gear missing)
  gear(c, 486, 96, 44, 9, '#c9a227', '#232946');
  gear(c, 548, 168, 30, 8, '#8a6d3b', '#232946');
  if (!has('gear')) gear(c, 452, 176, 24, 8, '#e9c46a', '#232946');
  gear(c, 238, 84, 26, 8, '#5c677d', '#232946');
  // owl on a beam (difference: eyes close)
  R(c, 452, 34, 128, 12, '#5b3a22', 3);
  E(c, 540, 78, 24, 30, '#7a4a3a'); E(c, 540, 88, 15, 19, '#e8c39e');
  P(c, [[522, 56], [528, 40], [536, 54]], '#7a4a3a');
  P(c, [[544, 54], [552, 40], [558, 56]], '#7a4a3a');
  if (has('owl')) {
    L(c, 526, 70, 536, 70, '#241a12', 3); L(c, 544, 70, 554, 70, '#241a12', 3);
  } else {
    C(c, 531, 70, 7, '#fff'); C(c, 549, 70, 7, '#fff');
    C(c, 531, 70, 3.4, '#241a12'); C(c, 549, 70, 3.4, '#241a12');
  }
  P(c, [[534, 80], [546, 80], [540, 88]], '#f4a261');
  // shelf with jars (difference: one jar's contents change colour)
  R(c, 430, 262, 152, 12, '#5b3a22', 3);
  const jarCols = ['#2a9d8f', has('jar') ? '#ef476f' : '#4361ee', '#e9c46a'];
  for (let i = 0; i < 3; i++) {
    R(c, 442 + i * 48, 214, 36, 48, 'rgba(200,225,255,.28)', 7);
    R(c, 446 + i * 48, 232, 28, 26, jarCols[i], 5);
    R(c, 448 + i * 48, 206, 24, 10, '#8a6d3b', 3);
  }
  // hanging key (difference: key gone)
  L(c, 410, 250, 410, 282, '#c9a227', 3);
  if (!has('key')) {
    ring(c, 410, 296, 11, '#e9c46a', 5);
    L(c, 410, 307, 410, 336, '#e9c46a', 6);
    L(c, 410, 326, 422, 326, '#e9c46a', 5);
    L(c, 410, 336, 420, 336, '#e9c46a', 5);
  }
  // framed gear blueprint + bunting on the left wall
  R(c, 196, 246, 96, 118, '#2b3a67', 6);
  c.strokeStyle = '#8a6d3b'; c.lineWidth = 6; c.beginPath(); c.roundRect(196, 246, 96, 118, 6); c.stroke();
  gear(c, 244, 296, 30, 9, 'rgba(168,218,220,.85)', '#2b3a67');
  ring(c, 244, 296, 40, 'rgba(168,218,220,.5)', 2);
  L(c, 212, 344, 276, 344, 'rgba(168,218,220,.7)', 3);
  L(c, 224, 354, 264, 354, 'rgba(168,218,220,.5)', 3);
  for (let i = 0; i < 6; i++) {
    const x = 24 + i * 34, y = 244 + Math.sin(i * 0.9) * 7;
    P(c, [[x, y], [x + 26, y], [x + 13, y + 24]], ['#e63946', '#e9c46a', '#2a9d8f'][i % 3]);
  }
  c.strokeStyle = 'rgba(244,241,222,.5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(18, 242); c.quadraticCurveTo(110, 262, 200, 240); c.stroke();
  // desk
  R(c, 0, 392, PW, 86, '#4a2f1d');
  R(c, 0, 392, PW, 14, '#6f4633');
  const r2 = rng(31);
  for (let i = 0; i < 26; i++) L(c, r2() * PW, 412 + r2() * 56, 30 + r2() * 60 + r2() * PW * 0.4, 412 + r2() * 56, 'rgba(0,0,0,.18)', 2);
  // lamp (difference: shade colour)
  P(c, [[58, 392], [118, 392], [104, 372], [72, 372]], '#2b2d42');
  L(c, 88, 372, 88, 300, '#2b2d42', 8);
  L(c, 88, 300, 128, 262, '#2b2d42', 8);
  P(c, [[104, 262], [162, 262], [146, 222], [118, 222]], has('lamp') ? '#2a9d8f' : '#e63946');
  C(c, 133, 268, 10, '#ffe9a3');
  E(c, 140, 322, 62, 40, 'rgba(255,209,102,.10)');
  // candle (difference: flame out)
  R(c, 196, 348, 20, 44, '#f4f1de', 3);
  R(c, 190, 388, 32, 7, '#8a6d3b', 3);
  if (!has('candle')) { E(c, 206, 332, 7, 13, '#f4a261'); E(c, 206, 336, 3.5, 7, '#ffe9a3'); }
  else L(c, 206, 348, 206, 338, '#241a12', 3);
  // tools on the desk (difference: wrench missing)
  L(c, 248, 428, 300, 428, '#adb5bd', 7); C(c, 244, 428, 9, '#adb5bd');
  if (!has('wrench')) {
    c.save(); c.translate(330, 438); c.rotate(-0.5);
    R(c, -34, -5, 58, 10, '#ced4da', 5);
    ring(c, 34, 0, 12, '#ced4da', 8);
    c.restore();
  }
  gear(c, 428, 434, 20, 8, '#c9a227', '#4a2f1d');
  gear(c, 466, 446, 14, 8, '#8a6d3b', '#4a2f1d');
  // books (difference: one spine colour)
  const books = ['#b5533c', '#2a9d8f', has('book') ? '#e9c46a' : '#4361ee', '#7a4a3a'];
  for (let i = 0; i < 4; i++) {
    R(c, 502 + i * 22, 330 + (i % 2) * 6, 19, 62 - (i % 2) * 6, books[i], 3);
    R(c, 505 + i * 22, 342 + (i % 2) * 6, 13, 5, 'rgba(255,255,255,.55)');
  }
  // rug stripe (difference: stripe colour) — front edge of desk scene
  R(c, 150, 458, 300, 20, '#5b2a4a', 6);
  R(c, 150, 464, 300, 8, has('rug') ? '#2a9d8f' : '#e9c46a');
  // pocket watches
  ring(c, 120, 440, 17, '#e9c46a', 5); C(c, 120, 440, 13, '#f4f1de');
  L(c, 120, 440, 120, 430, '#232946', 3); L(c, 120, 440, 128, 444, '#232946', 3);
}

/* ---------------- Scene 3: The Glasshouse ---------------- */
function plant(c, x, y, s, col, dark) {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42;
    const len = (46 + (i % 3) * 14) * s;
    E(c, x + Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.55,
      len * 0.5, 9 * s, i % 2 ? col : dark, a);
  }
}
function flower(c, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    C(c, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, r * 0.55, petal);
  }
  C(c, x, y, r * 0.42, centre);
}
function butterfly(c, x, y, s, col, spot) {
  E(c, x - 14 * s, y - 8 * s, 15 * s, 10 * s, col, -0.6);
  E(c, x + 14 * s, y - 8 * s, 15 * s, 10 * s, col, 0.6);
  E(c, x - 11 * s, y + 9 * s, 11 * s, 8 * s, col, 0.5);
  E(c, x + 11 * s, y + 9 * s, 11 * s, 8 * s, col, -0.5);
  C(c, x - 16 * s, y - 10 * s, 4 * s, spot); C(c, x + 16 * s, y - 10 * s, 4 * s, spot);
  E(c, x, y, 4 * s, 15 * s, '#2b2d42');
  L(c, x, y - 14 * s, x - 9 * s, y - 26 * s, '#2b2d42', 2);
  L(c, x, y - 14 * s, x + 9 * s, y - 26 * s, '#2b2d42', 2);
}
function drawGlass(c, d) {
  const has = (id) => d.has(id);
  grad(c, 0, 0, PW, PH, [[0, '#dff5e1'], [0.55, '#b7e4c7'], [1, '#95d5b2']]);
  // glass dome panes (difference: centre pane tint)
  for (let i = 0; i < 6; i++) {
    const x = i * 100;
    c.fillStyle = i === 2 && has('pane') ? 'rgba(255,183,3,.35)' : 'rgba(255,255,255,.20)';
    c.beginPath();
    c.moveTo(x, 300); c.lineTo(x, 130);
    c.quadraticCurveTo(x + 50, 18, x + 100, 130);
    c.lineTo(x + 100, 300); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(27,67,50,.45)'; c.lineWidth = 4; c.stroke();
  }
  L(c, 0, 210, PW, 210, 'rgba(27,67,50,.35)', 4);
  C(c, 498, 62, 30, '#fff3b0'); ring(c, 498, 62, 42, 'rgba(255,243,176,.6)', 6);
  // hanging planters (difference: one planter missing)
  const hanger = (x, y) => {
    L(c, x, 40, x, y, '#40916c', 3);
    P(c, [[x - 24, y], [x + 24, y], [x + 16, y + 30], [x - 16, y + 30]], '#b5533c');
    plant(c, x, y + 2, 0.55, '#2d6a4f', '#40916c');
  };
  if (!has('hanger')) hanger(84, 168);
  hanger(512, 150);
  // tree branch with bird (difference: bird gone)
  c.strokeStyle = '#6f4633'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(PW, 96); c.quadraticCurveTo(500, 110, 428, 128); c.stroke();
  for (let i = 0; i < 9; i++) {
    const x = 440 + i * 18, y = 108 - (i % 3) * 16;
    E(c, x, y, 20, 11, i % 2 ? '#2d6a4f' : '#40916c', -0.5 + (i % 3) * 0.4);
  }
  if (!has('bird')) {
    E(c, 468, 96, 17, 13, '#4361ee'); C(c, 483, 86, 10, '#4361ee');
    P(c, [[491, 84], [504, 88], [491, 92]], '#f4a261');
    C(c, 486, 84, 2.6, '#141021');
    P(c, [[452, 100], [432, 112], [454, 112]], '#3a0ca3');
    E(c, 466, 98, 10, 6, '#4cc9f0', -0.4);
    L(c, 464, 108, 464, 120, '#f4a261', 3); L(c, 474, 108, 474, 120, '#f4a261', 3);
  }
  // butterflies (difference: wing colour) and bee (difference: bee gone)
  butterfly(c, 150, 118, 1.05, has('butterfly') ? '#4361ee' : '#ef476f', '#fff6e8');
  butterfly(c, 330, 168, 0.75, '#f4a261', '#7a4a3a');
  if (!has('bee')) {
    E(c, 428, 196, 15, 11, '#e9c46a');
    R(c, 424, 186, 5, 20, '#2b2d42'); R(c, 434, 188, 5, 17, '#2b2d42');
    E(c, 424, 180, 11, 6, 'rgba(255,255,255,.75)', -0.5);
    E(c, 438, 180, 11, 6, 'rgba(255,255,255,.75)', 0.5);
    c.strokeStyle = 'rgba(43,45,66,.5)'; c.lineWidth = 2; c.setLineDash([4, 6]);
    c.beginPath(); c.moveTo(372, 226); c.quadraticCurveTo(402, 206, 414, 198); c.stroke();
    c.setLineDash([]);
  }
  // hanging vines + mid-height shrubs fill the glass band
  for (const vx of [150, 250, 356, 452]) {
    c.strokeStyle = 'rgba(45,106,79,.75)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(vx, 96);
    c.quadraticCurveTo(vx + 14, 180, vx - 6, 262); c.stroke();
    for (let i = 0; i < 6; i++) {
      const vy = 120 + i * 26;
      E(c, vx + (i % 2 ? 13 : -13), vy, 13, 7, i % 2 ? '#40916c' : '#52b788', i % 2 ? 0.6 : -0.6);
    }
  }
  for (const [sx, ss] of [[120, 1], [238, 0.8], [372, 0.9], [486, 0.75]]) {
    E(c, sx, 348, 52 * ss, 30 * ss, '#2d6a4f');
    E(c, sx - 26 * ss, 358, 34 * ss, 22 * ss, '#40916c');
    E(c, sx + 28 * ss, 358, 34 * ss, 22 * ss, '#1b4332');
    flower(c, sx - 14 * ss, 336, 9 * ss, '#ffffff', '#e9c46a');
    flower(c, sx + 18 * ss, 344, 8 * ss, '#f4a261', '#7a4a3a');
  }
  // ground + path
  grad(c, 0, 356, PW, 122, [[0, '#74c69d'], [1, '#40916c']]);
  P(c, [[258, 478], [338, 478], [316, 386], [280, 386]], '#e8dcc3');
  const r = rng(47);
  for (let i = 0; i < 70; i++) {
    const x = r() * PW, y = 366 + r() * 104;
    L(c, x, y, x + 3, y - 9 - r() * 7, 'rgba(27,67,50,.5)', 2.4);
  }
  // fountain (difference: water arcs stop)
  E(c, 298, 392, 74, 20, '#74a9c9'); E(c, 298, 386, 74, 20, '#a9d6e5');
  R(c, 290, 322, 16, 62, '#8a9ba8');
  E(c, 298, 324, 34, 11, '#a9d6e5');
  C(c, 298, 306, 10, '#8a9ba8');
  if (!has('fountain')) {
    c.strokeStyle = 'rgba(76,201,240,.9)'; c.lineWidth = 4; c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(298, 300);
      c.quadraticCurveTo(298 + s * 44, 316, 298 + s * 62, 380); c.stroke();
      c.beginPath(); c.moveTo(298, 306);
      c.quadraticCurveTo(298 + s * 26, 322, 298 + s * 34, 384); c.stroke();
    }
    for (let i = 0; i < 8; i++) C(c, 252 + i * 13, 372 + (i % 3) * 6, 3, 'rgba(255,255,255,.85)');
  }
  // big plants (difference: tall plant loses its top fronds / shrinks)
  plant(c, 66, 392, 1.5, '#1b4332', '#2d6a4f');
  plant(c, 536, 396, has('tallplant') ? 0.85 : 1.55, '#1b4332', '#40916c');
  plant(c, 196, 404, 1.0, '#2d6a4f', '#52b788');
  plant(c, 410, 408, 0.95, '#2d6a4f', '#52b788');
  // flower beds (difference: big flower colour)
  flower(c, 104, 430, 26, has('flower') ? '#4361ee' : '#ef476f', '#ffe9a3');
  flower(c, 152, 448, 18, '#f4a261', '#7a4a3a');
  flower(c, 64, 456, 15, '#e9c46a', '#b5533c');
  flower(c, 468, 438, 20, '#9b5de5', '#ffe9a3');
  flower(c, 516, 458, 15, '#ef476f', '#fff6e8');
  flower(c, 226, 452, 14, '#ffffff', '#e9c46a');
  flower(c, 382, 456, 14, '#f4a261', '#7a4a3a');
  // striped pot (difference: stripe colour)
  P(c, [[182, 420], [218, 420], [210, 464], [190, 464]], '#e8dcc3');
  R(c, 186, 434, 28, 9, has('potstripe') ? '#4361ee' : '#e63946');
  plant(c, 200, 420, 0.7, '#2d6a4f', '#52b788');
  // mushrooms (difference: spots vanish)
  const mushroom = (x, y, s, spots) => {
    R(c, x - 7 * s, y, 14 * s, 20 * s, '#f4f1de', 5);
    c.fillStyle = '#e63946'; c.beginPath(); c.arc(x, y + 2 * s, 20 * s, Math.PI, 0); c.fill();
    if (spots) { C(c, x - 9 * s, y - 9 * s, 4 * s, '#fff'); C(c, x + 7 * s, y - 13 * s, 5 * s, '#fff'); C(c, x + 1 * s, y - 4 * s, 3.4 * s, '#fff'); }
  };
  mushroom(128, 392, 1, !has('mushroom'));
  mushroom(452, 402, 0.75, true);
  // watering can (difference: can gone)
  if (!has('can')) {
    R(c, 492, 420, 46, 34, '#2a9d8f', 7);
    P(c, [[492, 430], [462, 408], [470, 400], [496, 420]], '#21867a');
    C(c, 466, 404, 9, '#21867a');
    c.strokeStyle = '#21867a'; c.lineWidth = 6;
    c.beginPath(); c.arc(540, 436, 15, -1.2, 1.2); c.stroke();
    L(c, 500, 420, 500, 406, '#21867a', 6); L(c, 500, 406, 528, 406, '#21867a', 6);
  }
  // garden sign (difference: arrow flips direction)
  R(c, 288, 428, 8, 40, '#6f4633');
  if (has('sign')) P(c, [[252, 414], [330, 414], [330, 442], [252, 442], [236, 428]], '#c9a06c');
  else P(c, [[252, 414], [330, 414], [346, 428], [330, 442], [252, 442]], '#c9a06c');
  flower(c, 292, 428, 9, '#ef476f', '#ffe9a3');
  // snail
  E(c, 356, 464, 20, 8, '#95d5b2');
  C(c, 344, 452, 13, '#f4a261'); ring(c, 344, 452, 7, '#b5533c', 3); ring(c, 344, 452, 3, '#b5533c', 2);
  L(c, 372, 458, 378, 446, '#40916c', 3); C(c, 378, 444, 3, '#40916c');
}

/* ---------------- Scene 4: Harbor at Dusk ---------------- */
function boat(c, x, y, s, hull, sail, flag) {
  L(c, x, y - 118 * s, x, y, '#3a2a20', 5 * s);
  P(c, [[x + 6 * s, y - 112 * s], [x + 6 * s, y - 14 * s], [x + 62 * s, y - 14 * s]], sail);
  P(c, [[x - 6 * s, y - 100 * s], [x - 6 * s, y - 14 * s], [x - 46 * s, y - 14 * s]], '#f4f1de');
  P(c, [[x, y - 118 * s], [x + 30 * s, y - 110 * s], [x, y - 100 * s]], flag);
  P(c, [[x - 66 * s, y], [x + 74 * s, y], [x + 52 * s, y + 30 * s], [x - 44 * s, y + 30 * s]], hull);
  R(c, x - 66 * s, y - 8 * s, 140 * s, 9 * s, 'rgba(255,255,255,.35)');
  E(c, x, y + 40 * s, 66 * s, 7 * s, 'rgba(255,255,255,.25)');
}
function drawHarbor(c, d) {
  const has = (id) => d.has(id);
  grad(c, 0, 0, PW, 300, [[0, '#3a0ca3'], [0.55, '#7209b7'], [1, '#f72585']]);
  grad(c, 0, 296, PW, 182, [[0, '#4361ee'], [1, '#1d3557']]);
  const r = rng(59);
  for (let i = 0; i < 70; i++) C(c, r() * PW, r() * 170, 1.7, 'rgba(255,255,255,.8)');
  // constellation (difference: its brightest star vanishes)
  const cons = [[150, 52], [186, 78], [224, 62], [258, 92]];
  for (let i = 0; i < 3; i++) L(c, cons[i][0], cons[i][1], cons[i + 1][0], cons[i + 1][1], 'rgba(255,255,255,.45)', 2);
  for (const [x, y] of cons) star(c, x, y, 6, '#fff6e8');
  if (!has('star')) star(c, 186, 78, 11, '#ffe9a3');
  // moon (difference: full becomes crescent)
  C(c, 528, 64, 30, '#f4f1de');
  if (has('moon')) C(c, 544, 56, 26, '#4a148c');
  else { C(c, 518, 56, 6, 'rgba(180,170,150,.6)'); C(c, 538, 74, 4.4, 'rgba(180,170,150,.6)'); }
  // sun sliver on horizon
  E(c, 330, 298, 40, 11, 'rgba(255,183,3,.85)');
  // lighthouse (difference: stripe colour, beam on/off)
  if (!has('beam')) {
    P(c, [[96, 128], [330, 84], [330, 168]], 'rgba(255,233,163,.30)');
    P(c, [[96, 128], [330, 104], [330, 150]], 'rgba(255,233,163,.35)');
  }
  P(c, [[66, 330], [126, 330], [114, 150], [78, 150]], '#f4f1de');
  P(c, [[72, 268], [120, 268], [116, 216], [76, 216]], has('stripe') ? '#2a9d8f' : '#e63946');
  P(c, [[76, 196], [116, 196], [114, 162], [78, 162]], has('stripe') ? '#2a9d8f' : '#e63946');
  R(c, 74, 118, 44, 34, '#2b2d42', 4);
  C(c, 96, 135, 12, '#ffe9a3');
  P(c, [[68, 118], [124, 118], [96, 92]], '#e63946');
  R(c, 88, 292, 17, 38, '#2b2d42', 7);
  R(c, 88, 240, 15, 20, '#ffe9a3', 4);
  E(c, 96, 344, 66, 18, '#3a2a4a'); E(c, 60, 336, 34, 14, '#4a3560'); E(c, 138, 338, 30, 12, '#4a3560');
  // gulls (difference: one gull gone)
  bird(c, 300, 120, 15, '#f4f1de'); bird(c, 392, 88, 12, '#f4f1de');
  if (!has('gull')) bird(c, 352, 152, 14, '#f4f1de');
  bird(c, 452, 140, 11, '#f4f1de');
  // sea sparkle
  const r2 = rng(67);
  for (let i = 0; i < 60; i++) {
    const x = r2() * PW, y = 310 + r2() * 156;
    L(c, x, y, x + 12 + r2() * 22, y, 'rgba(255,255,255,.28)', 3);
  }
  for (let i = 0; i < 12; i++) L(c, 292 + (i % 3) * 26, 316 + i * 13, 330 + (i % 3) * 26, 316 + i * 13, 'rgba(255,183,3,.55)', 4);
  // boats (difference: big sail colour, mast flag colour, cabin light)
  boat(c, 252, 348, 1.05, '#b5533c', has('sail') ? '#2a9d8f' : '#f4f1de', has('flag') ? '#e9c46a' : '#e63946');
  boat(c, 452, 330, 0.72, '#1d3557', '#ffd6a5', '#4361ee');
  R(c, 428, 316, 30, 18, '#6f4633', 3);
  R(c, 438, 320, 11, 10, has('cabin') ? '#2b2d42' : '#ffe9a3', 2);
  boat(c, 548, 392, 0.5, '#7209b7', '#f4f1de', '#f72585');
  // dock, crates (difference: top crate gone), rope coil (difference: colour)
  R(c, 0, 420, 220, 16, '#5b3a22');
  for (let i = 0; i < 5; i++) R(c, 14 + i * 46, 436, 12, 42, '#4a2f1d');
  for (let i = 0; i < 6; i++) L(c, 8 + i * 38, 420, 8 + i * 38, 436, 'rgba(0,0,0,.3)', 3);
  crate(c, 30, 382, 66, 38, '#a9744f', '#e63946');
  crate(c, 104, 388, 58, 32, '#96683f', '#f4a261');
  if (!has('crate')) crate(c, 42, 344, 54, 34, '#b07f52', '#e9c46a');
  ring(c, 188, 404, 17, has('rope') ? '#4361ee' : '#c9a06c', 7);
  ring(c, 188, 404, 8, has('rope') ? '#4361ee' : '#c9a06c', 5);
  // buoy (difference: colour)
  P(c, [[430, 448], [462, 448], [454, 414], [438, 414]], has('buoy') ? '#2a9d8f' : '#e63946');
  R(c, 434, 428, 24, 8, '#f4f1de');
  C(c, 446, 406, 7, '#ffe9a3');
  E(c, 446, 454, 30, 6, 'rgba(255,255,255,.3)');
  // jumping fish (difference: fish gone)
  if (!has('fish')) {
    c.save(); c.translate(336, 438); c.rotate(-0.7);
    E(c, 0, 0, 24, 10, '#4cc9f0');
    P(c, [[-22, 0], [-38, -12], [-38, 12]], '#4361ee');
    C(c, 13, -3, 3.2, '#141021');
    c.restore();
    for (let i = 0; i < 6; i++) C(c, 312 + i * 9, 462 + (i % 2) * 6, 3, 'rgba(255,255,255,.8)');
  }
  // barrels + lantern on dock
  R(c, 150, 384, 30, 38, '#7a4a3a', 8); R(c, 150, 396, 30, 6, '#4a2f1d'); R(c, 150, 410, 30, 6, '#4a2f1d');
  L(c, 206, 420, 206, 368, '#2b2d42', 6);
  R(c, 192, 340, 28, 30, '#2b2d42', 5); C(c, 206, 355, 9, '#ffe9a3');
  P(c, [[188, 340], [224, 340], [206, 324]], '#e63946');
}

export const SCENES = [
  {
    name: 'Dawn Market', sub: 'Stalls, lanterns, one smug cat',
    ink: '#3a1f14', accent: '#e63946', draw: drawMarket,
    diffs: [
      { id: 'sun', x: 516, y: 66, r: 44, label: 'The sun turned pink' },
      { id: 'smoke', x: 74, y: 62, r: 34, label: 'Chimney smoke vanished' },
      { id: 'flag', x: 220, y: 86, r: 30, label: 'Roof flag changed colour' },
      { id: 'bird', x: 150, y: 84, r: 30, label: 'A bird flew away' },
      { id: 'window', x: 465, y: 218, r: 34, label: 'A lit window went dark' },
      { id: 'lantern', x: 154, y: 196, r: 34, label: 'A lantern is missing' },
      { id: 'awning', x: 132, y: 272, r: 42, label: 'Awning stripes changed colour' },
      { id: 'sign', x: 322, y: 250, r: 36, label: 'The round sign turned square' },
      { id: 'umbrella', x: 392, y: 240, r: 46, label: 'Umbrella changed colour' },
      { id: 'fruit', x: 90, y: 360, r: 40, label: 'Apples turned green' },
      { id: 'pot', x: 548, y: 428, r: 36, label: 'A flower pot is missing' },
      { id: 'cat', x: 452, y: 440, r: 44, label: 'The cat changed its coat' },
    ],
  },
  {
    name: "The Clockmaker's Bench", sub: 'Gears, lamplight, watchful owl',
    ink: '#f4f1de', accent: '#e9c46a', draw: drawClock,
    diffs: [
      { id: 'star', x: 150, y: 176, r: 30, label: 'A window star vanished' },
      { id: 'hands', x: 330, y: 138, r: 52, label: 'The clock shows a new time' },
      { id: 'gear', x: 452, y: 176, r: 32, label: 'A small gear is missing' },
      { id: 'owl', x: 540, y: 72, r: 36, label: 'The owl closed its eyes' },
      { id: 'pendulum', x: 330, y: 336, r: 36, label: 'Pendulum bob became a star' },
      { id: 'jar', x: 508, y: 238, r: 34, label: 'Jar contents changed colour' },
      { id: 'key', x: 410, y: 308, r: 34, label: 'The hanging key is gone' },
      { id: 'lamp', x: 133, y: 242, r: 40, label: 'Lamp shade changed colour' },
      { id: 'candle', x: 206, y: 340, r: 32, label: 'The candle went out' },
      { id: 'wrench', x: 330, y: 438, r: 40, label: 'The wrench is missing' },
      { id: 'book', x: 555, y: 362, r: 36, label: 'A book spine changed colour' },
      { id: 'rug', x: 300, y: 468, r: 40, label: 'Rug stripe changed colour' },
    ],
  },
  {
    name: 'The Glasshouse', sub: 'Ferns, fountains, butterflies',
    ink: '#1b4332', accent: '#ef476f', draw: drawGlass,
    diffs: [
      { id: 'pane', x: 250, y: 120, r: 46, label: 'A glass pane turned amber' },
      { id: 'hanger', x: 84, y: 180, r: 40, label: 'A hanging planter is missing' },
      { id: 'bird', x: 468, y: 94, r: 38, label: 'The branch bird flew off' },
      { id: 'butterfly', x: 150, y: 118, r: 38, label: 'Butterfly wings changed colour' },
      { id: 'bee', x: 428, y: 194, r: 34, label: 'The bee buzzed away' },
      { id: 'fountain', x: 298, y: 344, r: 48, label: 'The fountain stopped flowing' },
      { id: 'tallplant', x: 536, y: 330, r: 46, label: 'The tall plant shrank' },
      { id: 'flower', x: 104, y: 430, r: 38, label: 'The big flower changed colour' },
      { id: 'potstripe', x: 200, y: 438, r: 34, label: 'Pot stripe changed colour' },
      { id: 'mushroom', x: 128, y: 386, r: 34, label: 'Mushroom spots vanished' },
      { id: 'can', x: 500, y: 424, r: 40, label: 'The watering can is gone' },
      { id: 'sign', x: 292, y: 428, r: 40, label: 'The garden sign flipped' },
    ],
  },
  {
    name: 'Harbor at Dusk', sub: 'Sails, gulls, lighthouse beam',
    ink: '#f4f1de', accent: '#f72585', draw: drawHarbor,
    diffs: [
      { id: 'star', x: 186, y: 78, r: 32, label: 'The brightest star vanished' },
      { id: 'moon', x: 528, y: 64, r: 40, label: 'Full moon became a crescent' },
      { id: 'beam', x: 214, y: 126, r: 52, label: 'The lighthouse beam switched off' },
      { id: 'stripe', x: 96, y: 242, r: 42, label: 'Lighthouse stripes changed colour' },
      { id: 'gull', x: 352, y: 152, r: 32, label: 'A gull flew away' },
      { id: 'flag', x: 266, y: 224, r: 34, label: 'Mast flag changed colour' },
      { id: 'sail', x: 286, y: 286, r: 48, label: 'The big sail changed colour' },
      { id: 'cabin', x: 443, y: 325, r: 32, label: 'Cabin light went out' },
      { id: 'crate', x: 69, y: 356, r: 40, label: 'The top crate is missing' },
      { id: 'rope', x: 188, y: 404, r: 32, label: 'Rope coil changed colour' },
      { id: 'buoy', x: 446, y: 432, r: 36, label: 'The buoy changed colour' },
      { id: 'fish', x: 336, y: 438, r: 38, label: 'The jumping fish is gone' },
    ],
  },
];
