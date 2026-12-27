// Backdrops for the Player of the game dancer, in the stage's units (the player's feet near 130, 226).
// Each gives the SVG behind the player, the bits that only show when celebrating (`party`), and where the feet go.
// Everything is drawn in chunky squares so it sits with the pixel players.
import { playerCourt } from './playerCourt.js';
import { crowd } from './homeBg.js';
import { figure, formGeom } from './avatar.js';

const Y0 = 70, Y1 = 256;
// Both side edges move out for the wide stage (iPad and computer), the player staying in the middle at 130.
let X0 = 20, X1 = 240, W = X1 - X0;
const WIDE = 190;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;
const seeded = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
// One pixel size for every scene: the player's own (a sprite pixel at the scenes' scale, K). GY is where the feet are, so the
// squares line up with the player's.
const K = .92;
export const PX = 104 / 34 * K;
let GY = 226;
const V = '24 70 212 182'; // what the narrow stage shows
const gx = x => 130 + Math.round((x - 130) / PX) * PX, gy = y => GY + Math.round((y - GY) / PX) * PX;
const cells = v => Math.max(1, Math.round(v / PX));
const n2 = v => +v.toFixed(2);
// A block snapped to the grid: at the nearest pixel to x, y, and a whole number of pixels wide and tall.
const px = (x, y, w, h, fill, extra = '') => rect(n2(gx(x)), n2(gy(y)), n2(cells(w) * PX), n2(cells(h) * PX), fill, ' shape-rendering="crispEdges"' + extra);
// A block counted in pixels from its group's corner, for things that move about, and that corner on the grid.
const cell = (c, r, w, h, fill, extra = '') => rect(n2(c * PX), n2(r * PX), n2(w * PX), n2(h * PX), fill, ' shape-rendering="crispEdges"' + extra);
const at = (x, y) => `translate(${n2(gx(x))} ${n2(gy(y))})`;
// A little drawing from rows of letters, one letter a pixel; '.' is clear.
const art = (rows, cols, c0 = 0, r0 = 0) => rows.map((row, j) => [...row].map((c, i) => cols[c] ? cell(c0 + i, r0 + j, 1, 1, cols[c]) : '').join('')).join('');
// Single pixels at a list of [x, y] spots, as one path.
const dots = (pts, fill, extra = '') => `<path d="${pts.map(([x, y]) => `M${n2(gx(x))} ${n2(gy(y))}h${n2(PX)}v${n2(PX)}h${n2(-PX)}z`).join('')}" fill="${fill}" shape-rendering="crispEdges"${extra}/>`;
// The rows of the grid from y0 down to y1.
const rowsOf = (y0, y1) => Array.from({ length: Math.ceil((y1 - gy(y0)) / PX) }, (_, i) => gy(y0) + i * PX);

// Pixel confetti drifting down: royal, white and gold squares, the same each time.
function confetti(n = 18, seed = 11) {
  const rnd = seeded(seed), cols = ['#2f55d4', '#4f7cff', '#ffffff', '#e9b949', '#f4d37c'];
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = X0 + 10 + rnd() * (W - 20), wide = rnd() < .3 ? 2 : 1, d = (3 + rnd() * 3).toFixed(1), dl = (-rnd() * 6).toFixed(1);
    out += px(x, Y0, wide * PX, PX, cols[i % cols.length], ` class="pg-conf" style="animation-duration:${d}s;animation-delay:${dl}s"`);
  }
  return out;
}

// A pixel number from a 3 × 5 font, for the podium steps.
const DIG = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'] };
const digit = (d, x, y, p, fill) => DIG[d].flatMap((row, j) => [...row].map((c, i) => c === '1' ? px(x + i * p, y + j * p, p, p, fill) : '')).join('');

// 1. The arena from the player page, evenly lit (no spotlight pool), with confetti.
function arena() {
  return { svg: playerCourt().replace(/<ellipse[^>]*url\(#pc-pool\)[^>]*\/>/, ''), party: confetti(), feet: 226, view: '48 86 164 158', k: 1.1 };
}

// 2. A small podium: the player on the top step, champagne spraying from a bottle on step 3, two flutes on step 2.
function podium() {
  const feet = GY = 204, F = 246;
  const wall = `<defs><linearGradient id="pd-wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0d0f16" stop-opacity="0"/><stop offset=".5" stop-color="#151a2a"/><stop offset="1" stop-color="#1b2136"/></linearGradient>
    <linearGradient id="pd-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#20263a"/><stop offset="1" stop-color="#0f1118"/></linearGradient></defs>`
    + rect(X0, Y0, W, 150, 'url(#pd-wall)') + rect(X0, F, W, Y1 - F, 'url(#pd-floor)')
    // Faint banners hanging behind: royal with a gold edge.
    + [64, 178].map(x => px(x, 92, 18, 48, '#1c2b66', ' opacity=".55"') + px(x, 140, 18, 2, '#e9b949', ' opacity=".4"')).join('');
  // Steps: a lit top, a front face, a darker edge.
  const step = (x, top, w, n) => rect(x, top, w, F - top, '#c9ccd6') + px(x + w - PX, top, PX, F - top, '#a9adba') + px(x, top, w, PX, '#f2f2f2')
    + digit(n, x + w / 2 - 1.5 * PX, top + 8, PX, n === 1 ? '#e9b949' : '#2f55d4');
  const steps = step(gx(58), gy(216), 13 * PX, 2) + step(gx(166), gy(222), 13 * PX, 3) + step(gx(94), feet, 26 * PX, 1);
  // Two flutes on step 2.
  const flute = x => `<g transform="${at(x, 216)}">${art(['ww', 'gg', 'gg', 'gg', 's.', 'ss'], { w: '#ffffff', g: '#f4d37c', s: '#dfe3ea' }, 0, -6)}</g>`;
  // The bottle on step 3, tipped toward the player, with the cork popped. Drawn row by row on the pixel grid: each row
  // sits a little further left than the one below.
  const bottle = `<g transform="${at(181, 222)}">${Array.from({ length: 15 }, (_, r) => {
    const c = -Math.round(r * .67), y = -1 - r;
    if (r >= 10) return cell(c + 1, y, 2, 1, r >= 13 ? '#e9b949' : '#1f5a34');
    const label = r >= 4 && r <= 6;
    return cell(c, y, 5, 1, label ? '#f4d37c' : '#1f5a34') + (label ? '' : cell(c + 1, y, 1, 1, '#3a8a57'));
  }).join('')}</g>`;
  // The spray: foam squares arcing up and over the player from the bottle's neck.
  const rnd = seeded(5);
  let spray = '';
  for (let i = 0; i < 40; i++) {
    const dx = -(20 + rnd() * 80), dy = -(50 + rnd() * 60), d = (1.1 + rnd() * .8).toFixed(2), dl = (-rnd() * 2).toFixed(2);
    spray += cell(0, 0, 1, 1, i % 3 ? '#fff4c9' : '#ffffff', ` class="pg-drop" style="--dx:${dx.toFixed(0)}px;--dy:${dy.toFixed(0)}px;animation-duration:${d}s;animation-delay:${dl}s"`);
  }
  return { svg: wall + steps + flute(66) + flute(76) + bottle, party: `<g transform="${at(172, 184)}">${spray}</g>` + confetti(12, 3), feet, view: V, k: K };
}

// 3. A disco: a mirror ball, coloured light specks drifting over the wall, and a floor of tiles that light up in turn.
function disco() {
  const top = 192, rnd = seeded(17), cols = ['#ff4fd8', '#4fe3ff', '#ffe14f', '#8a5bff', '#4fff9a'];
  const wall = `<defs><linearGradient id="dc-wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0c0814"/><stop offset="1" stop-color="#1d1033"/></linearGradient></defs>` + rect(X0, Y0, W, top - Y0, 'url(#dc-wall)');
  // Floor: rows of tiles, narrower toward the back, each one dark with its own colour fading in and out.
  let floor = rect(X0, top, W, Y1 - top, '#120a1e'), y = gy(top), row = 0;
  for (const h of [3, 4, 5, 5, 6]) {
    const tw = 6 * PX, n = Math.ceil(W / tw) + 1;
    for (let i = -1; i < n; i++) {
      const x = X0 + i * tw, c = cols[(i * 2 + row * 3 + 50) % cols.length], tile = (fill, extra) => px(x, y, tw - PX, (h - 1) * PX, fill, extra);
      floor += tile('#2a1a44') + tile(c, ` class="pg-tile" style="animation-delay:${(-rnd() * 3).toFixed(2)}s"`);
    }
    y += h * PX; row++;
  }
  // Mirror ball on a string, turning and sparkling.
  const bx = gx(196), by = gy(98), R = 5;
  let ball = px(bx - PX, Y0, PX, by - R * PX - Y0 + PX, '#6b6f7a') + `<g transform="${at(bx, by)}">`;
  for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) {
    if ((i + .5) ** 2 + (j + .5) ** 2 > R * R) continue;
    ball += cell(i, j, 1, 1, i + j < -1 ? '#f4f6fb' : i + j < 2 ? '#b8bfcc' : '#6f7685');
    // Each mirror catches the light in turn, column by column, so the ball looks like it's turning.
    const col = i + R, row = j + R;
    ball += cell(i, j, 1, 1, row % 3 === col % 2 ? '#ffffff' : cols[(col + row) % cols.length], ` class="pg-mir" style="animation-delay:${(-col * .14 - (row % 2) * .07).toFixed(2)}s"`);
  }
  // Sparkles popping on the ball's surface.
  const spark = (c, r, dl) => `<g class="pg-spark" style="animation-delay:${dl}s">${cell(c, r - 1, 1, 3, '#fff')}${cell(c - 1, r, 3, 1, '#fff')}</g>`;
  const glint = cell(-2, -3, 1, 1, '#fff', ' class="pg-glint"') + spark(-3, -2, 0) + spark(1, -1, -.5) + spark(-1, 2, -1) + spark(2, 2, -1.4) + '</g>';
  // Light specks thrown by the ball, drifting slowly across the wall and floor.
  let specks = '';
  for (let i = 0; i < 34; i++) {
    const x = X0 + rnd() * W, yy = Y0 + 6 + rnd() * 170;
    specks += px(x, yy, PX, PX, cols[i % cols.length], ` class="pg-speck" opacity=".75" style="animation-delay:${(-rnd() * 6).toFixed(2)}s"`);
  }
  return { svg: wall + floor + ball + glint, party: specks, feet: 226, view: V, k: K };
}

// 4. Fireworks over the city at night, from the court outside.
function fireworks() {
  const ground = 200, rnd = seeded(29);
  const sky = `<defs><linearGradient id="fw-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#070a16"/><stop offset="1" stop-color="#1a2147"/></linearGradient></defs>` + rect(X0, Y0, W, ground - Y0, 'url(#fw-sky)');
  let stars = '';
  for (let i = 0; i < 26; i++) stars += px(X0 + rnd() * W, Y0 + rnd() * 70, PX, PX, '#fff', ` opacity="${(.2 + rnd() * .4).toFixed(2)}"`);
  // A low pixel skyline, then the outdoor court.
  let city = '', x = X0;
  while (x < X1) { const w = (3 + Math.round(rnd() * 3)) * PX, h = (3 + Math.round(rnd() * 7)) * PX; city += px(x, ground - h, w, h + PX, '#0e1226'); if (rnd() < .6) city += px(x + PX, ground - h + PX, PX, PX, '#e9b949', ' opacity=".5"'); x += w; }
  const court = rect(X0, ground, W, Y1 - ground, '#16203f') + `<ellipse cx="130" cy="226" rx="80" ry="16" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.6"/>` + px(X0, ground, W, PX, '#fff', ' opacity=".08"');
  // Bursts: squares flying out from a point, then fading.
  const burst = (cx, cy, col, dl) => {
    // Rings of single pixels, each drawn a little further out than the last and shown in turn.
    const ring = (r, n, c) => Array.from({ length: n }, (_, i) => cell(Math.round(Math.cos(i / n * Math.PI * 2 + .1) * r), Math.round(Math.sin(i / n * Math.PI * 2 + .1) * r), 1, 1, c)).join('');
    const frames = [cell(-1, 0, 3, 1, '#fff') + cell(0, -1, 1, 3, '#fff'), ring(3, 8, '#fff') + ring(1.4, 4, col), ring(6, 14, col) + ring(3, 8, '#fff'), ring(9, 16, col) + ring(5, 14, '#fff'), ring(10, 16, col)];
    return `<g transform="${at(cx, cy)}">${frames.map((f, i) => `<g class="pg-burst b${i}" style="animation-delay:${dl}s">${f}</g>`).join('')}</g>`;
  };
  const party = burst(62, 104, '#e9b949', 0) + burst(196, 96, '#4f7cff', -.8) + burst(178, 150, '#ff8080', -1.6) + burst(76, 158, '#4fff9a', -2.4);
  return { svg: sky + stars + city + court, party, feet: 226, view: V, k: K };
}

// A tiny 3 × 5 pixel font for the words on the magazine cover, the arcade screen and the jumbotron.
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', E: '111100110100111', G: '011100101101011', H: '101101111101101', I: '111010010010111',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '111101111100100', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', Y: '101101010010010', '!': '010010010000010', ' ': '000000000000000',
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111',
};
// Each letter is drawn in runs, a whole row of pixels at a time, so there are no seams between its squares.
const text = (str, x, y, p, fill, extra = '') => { const x0 = gx(x), y0 = gy(y); return `<path d="${[...String(str)].map((ch, k) => {
  const f = FONT[ch] || FONT[' ']; let d = '';
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3;) {
    if (f[j * 3 + i] !== '1') { i++; continue; }
    let w = 1; while (i + w < 3 && f[j * 3 + i + w] === '1') w++;
    d += `M${n2(x0 + (k * 4 + i) * p)} ${n2(y0 + j * p)}h${n2(w * p)}v${n2(p)}h${n2(-w * p)}z`; i += w;
  }
  return d;
}).join('')}" fill="${fill}" shape-rendering="crispEdges"${extra}/>`; };
const textW = (str, p) => String(str).length * 4 * p - p;
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
// A camera flash: a white star that pops and fades.
const flash = (x, y, dl) => `<g transform="${at(x, y)}"><g class="pg-flash" style="animation-delay:${dl}s">${cell(0, -2, 1, 5, '#fff')}${cell(-2, 0, 5, 1, '#fff')}${cell(-1, -1, 3, 3, '#fff')}</g></g>`;
const flashes = (pts, seed) => { const rnd = seeded(seed); return pts.map(([x, y]) => flash(x, y, (-rnd() * 3).toFixed(2))).join(''); };
// Things falling past: ticker tape, drink, stars.
function fall(n, seed, cols, { x0 = X0, x1 = X1, cls = 'pg-conf', dur = [3, 6], y0 = Y0, thin = null } = {}) {
  const rnd = seeded(seed); let out = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), d = (dur[0] + rnd() * (dur[1] - dur[0])).toFixed(1), dl = (-rnd() * 6).toFixed(1), extra = ` class="${cls}" style="animation-duration:${d}s;animation-delay:${dl}s"`, col = cols[i % cols.length];
    out += thin ? rect(x.toFixed(1), y0, thin[0], (thin[1] + rnd() * 4).toFixed(1), col, extra) : px(x, y0, PX, PX, col, extra);
  }
  return out;
}

// 5. Magazine cover: the player as the cover star, a bold masthead, cover lines, a barcode, and camera flashes.
function magazine() {
  const cx = gx(60), cy = gy(84), cw = 50 * PX, ch = gy(242) - cy, big = 2 * PX;
  let cover = `<defs>${grad('mg-c', [[0, '#c63a2e'], [1, '#8d241c']])}</defs>` + rect(X0, Y0, W, Y1 - Y0, '#121216')
    + px(cx + PX, cy + PX, cw, ch, '#000', ' opacity=".4"') + px(cx, cy, cw, ch, 'url(#mg-c)');
  cover += text('POTG', cx + (cw - textW('POTG', big)) / 2, cy + 2 * PX, big, '#fff');
  cover += px(cx + 3 * PX, cy + 14 * PX, cw - 6 * PX, PX, '#f4d37c', ' opacity=".8"');
  // Cover lines on the left, a barcode bottom right.
  for (let i = 0; i < 4; i++) cover += px(cx + 2 * PX, cy + (19 + i * 5) * PX, (6 - (i % 2) * 2) * PX, PX, '#fff', ' opacity=".85"') + px(cx + 2 * PX, cy + (21 + i * 5) * PX, 4 * PX, PX, '#f4d37c', ' opacity=".7"');
  cover += px(cx + cw - 11 * PX, cy + ch - 8 * PX, 9 * PX, 6 * PX, '#fff');
  for (const i of [1, 3, 4, 6, 7]) cover += px(cx + cw - (11 - i) * PX, cy + ch - 7 * PX, PX, 4 * PX, '#111');
  cover += text('NO1', cx + 2 * PX, cy + ch - 7 * PX, PX, '#fff', ' opacity=".9"');
  return { svg: cover, party: flashes([[38, 110], [222, 96], [30, 196], [226, 180], [214, 236], [42, 240]], 41), feet: 226, view: V, k: K };
}

// 6. Red carpet: a wall of little ball logos, the carpet running back, gold posts and velvet rope, and paparazzi whose cameras flash every now and then.
function redcarpet() {
  let wall = `<defs>${grad('rc-w', [[0, '#0e0f14'], [1, '#1b1d28']])}</defs>` + rect(X0, Y0, W, 196 - Y0, 'url(#rc-w)');
  for (let y = 82, r = 0; y < 186; y += 22, r++) for (let x = X0 + (r % 2) * 14; x < X1; x += 28) wall += px(x, y, 2 * PX, 2 * PX, '#e9b949', ' opacity=".18"');
  // The carpet widens toward the front, a step at a time.
  const lane = rowsOf(196, Y1).map((y, i) => { const w = 34 + (y - 196) * .6; return px(130 - w, y, 2 * w, PX, i ? '#9b2020' : '#d14040'); }).join('');
  const floor = rect(X0, 196, W, Y1 - 196, '#0d0d10') + lane;
  // Posts with rope swags on both sides.
  const post = x => `<g transform="${at(x, 196)}">${cell(0, 1, 1, 10, '#e9b949')}${cell(-1, 0, 3, 1, '#f4d37c')}${cell(-1, 11, 3, 1, '#b8892a')}</g>`;
  const rope = (a, b) => { const n = Math.round((b - a) / PX); return dots(Array.from({ length: n + 1 }, (_, i) => [a + i * PX, 201 + Math.sin(i / n * Math.PI) * 9]), '#8d1d2a'); };
  const posts = post(30) + post(66) + post(194) + post(230) + rope(30, 64) + rope(194, 228);
  // Paparazzi behind the rope on both sides, each one's camera going off every now and then with a burst and a glow.
  const rnd = seeded(7), pap = (x, face) => {
    const dur = (5 + rnd() * 4).toFixed(1), dl = (-rnd() * 8).toFixed(1), cx = x + face * 6;
    return `<g transform="${at(x, 176)}">${cell(-1, 0, 3, 3, '#33364a')}${cell(-2, 3, 5, 7, '#33364a')}${cell(face > 0 ? 1 : -2, 0, 2, 2, '#3a3d4c')}${cell(face > 0 ? 2 : -2, 1, 1, 1, '#555a6e')}</g>`
      + `<g class="pg-pap" style="animation-duration:${dur}s;animation-delay:${dl}s"><circle cx="${cx}" cy="179" r="34" fill="url(#rc-f)"/><g transform="${at(cx, 178)}">${cell(0, -2, 1, 5, '#fff')}${cell(-2, 0, 5, 1, '#fff')}${cell(-1, -1, 3, 3, '#fff')}</g></g>`;
  };
  const glow = `<defs><radialGradient id="rc-f"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
  const paps = glow + [28, 50, ...(W > 220 ? [6, -16] : [])].map(x => pap(x, 1) + pap(260 - x, -1)).join('');
  // Big bright flashes going off on their own all over the scene, each with a wide glow and a brief wash of light.
  const big = (x, y, i) => {
    const dur = (3.5 + rnd() * 3).toFixed(1), dl = (-rnd() * 6).toFixed(1), z = rnd() < .5 ? 5 : 6;
    return `<g class="pg-pap" style="animation-duration:${dur}s;animation-delay:${dl}s"><circle cx="${x}" cy="${y}" r="70" fill="url(#rc-b)"/>`
      + `<g transform="${at(x, y)}">${cell(-1, -z, 2, 2 * z, '#fff')}${cell(-z, -1, 2 * z, 2, '#fff')}${cell(-2, -2, 4, 4, '#fff')}${[[-3, -3], [2, -3], [-3, 2], [2, 2]].map(([c, r]) => cell(c, r, 1, 1, '#fff')).join('')}</g></g>`;
  };
  const bigs = `<defs><radialGradient id="rc-b"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
    + [[X0 + 22, 96], [X0 + 60, 140], [X1 - 30, 104], [X1 - 64, 150], [130 - 46, 86], [130 + 48, 122], [X0 + 30, 186], [X1 - 22, 180]].map(([x, y], i) => big(x, y, i)).join('');
  // The big flashes are part of the party, so they don't go off after a loss.
  return { svg: wall + floor + paps + posts, party: bigs, feet: 226, view: V, k: K };
}

// 9. Jumbotron: the player on the big screen above the crowd, who are lit up with phone lights.
function jumbotron(look) {
  let s = `<defs>${grad('jb-w', [[0, '#07080c'], [1, '#121522']])}</defs>` + rect(X0, Y0, W, Y1 - Y0, 'url(#jb-w)');
  s += crowd({ x0: X0, x1: X1, yb: 190, rows: 5, gap: 11, size: 6, seed: 4, light: 1.7 }) + rect(X0, 190, W, 10, '#14224f') + px(X0, 189, W, PX, '#e9b949', ' opacity=".5"');
  s += rect(X0, 200, W, Y1 - 200, '#151a2a');
  // The screen: a frame, the player small in the middle, POTG either side.
  const sx = gx(56), sy = gy(74), sw = 53 * PX, sh = 21 * PX, { hy } = formGeom(look);
  s += px(sx - PX, sy - PX, sw + 2 * PX, sh + 2 * PX, '#2a2e3a') + px(sx, sy, sw, sh, '#0b1a44') + px(sx, sy, sw, sh, '#2f55d4', ' class="pg-screen" opacity=".25"');
  // Head and shoulders, in the same pixels as the real player, cut off at the bottom of the screen.
  s += `<clipPath id="jb-clip"><rect x="${n2(sx)}" y="${n2(sy)}" width="${n2(sw)}" height="${n2(sh)}"/></clipPath><g clip-path="url(#jb-clip)"><g transform="translate(${n2(130 - 50 * K)} ${n2(sy + (4 - hy) * PX)}) scale(${K})">${figure(look, { stage: true, pose: 'fist2' }).replace('<g class="av-eyes">', '<g class="av-eyes" opacity="0">').replace('<g class="av-smile">', '<g class="av-smile" style="opacity:1">')}</g></g>`;
  s += text('POTG', sx + PX, sy + 8 * PX, PX, '#f4d37c') + text('POTG', sx + sw - PX - textW('POTG', PX), sy + 8 * PX, PX, '#f4d37c');
  for (let i = 1; i < 21; i += 2) s += px(sx, sy + i * PX, sw, PX, '#000', ' opacity=".08"');
  s += px(130 - 2 * PX, Y0, PX, sy - Y0, '#2a2e3a') + px(130 + PX, Y0, PX, sy - Y0, '#2a2e3a');
  // Phone lights twinkling in the crowd.
  const rnd = seeded(9); let lights = '';
  for (let i = 0; i < 30; i++) lights += px(X0 + rnd() * W, 148 + rnd() * 38, PX, PX, '#fffbe0', ` class="pg-twinkle" style="animation-delay:${(-rnd() * 2).toFixed(2)}s"`);
  return { svg: s, party: lights, feet: 226, view: V, k: K };
}

// 10. Beach party at sunset: the sun on the sea, palm trees, a boombox, and a beach ball bouncing.
function beach() {
  let s = `<defs>${grad('bc-s', [[0, '#120a1c'], [.45, '#5a2148'], [.8, '#e0603a'], [1, '#f5a44a']])}</defs>` + rect(X0, Y0, W, 176 - Y0, 'url(#bc-s)');
  // The sun, in stripes, going down on the horizon to the left of the player, with its light on the sea under it.
  const sun = 80, sea = gy(176);
  for (let j = 0; j < 10; j++) { const w = Math.round(Math.sqrt(100 - (9.5 - j) ** 2)); if (j % 4 !== 3) s += px(sun - w * PX, sea - (10 - j) * PX, 2 * w * PX, PX, '#ffd27a'); }
  s += rect(X0, sea, W, 24, '#2b3f7a') + px(X0, sea, W, PX, '#ffd27a', ' opacity=".5"');
  for (let i = 0; i < 3; i++) s += px(sun - (6 - i * 2 + (i % 2)) * PX, sea + (2 + i * 2) * PX, (12 - i * 4) * PX, PX, '#ffd27a', ' opacity=".45"');
  s += rect(X0, gy(198), W, Y1 - gy(198), '#c9a26a') + px(X0, 198, W, PX, '#e0be86');
  const r = seeded(2); s += dots(Array.from({ length: 30 }, () => [X0 + r() * W, 204 + r() * 48]), '#a8834f');
  // Palm trees: a leaning trunk and fronds, in blocks two pixels square.
  const palm = (x, dir) => {
    const B = 2 * PX; let t = '';
    for (let i = 0; i < 15; i++) t += px(x + dir * i * i * .076, 198 - i * B, B, B, i % 2 ? '#4a3220' : '#5c3e27');
    const tx = x + dir * 15, ty = 198 - 15 * B;
    for (const [dx, dy] of [[-1, -.5], [1, -.5], [-.9, 0], [.9, 0], [-.5, .5], [.5, .5]]) for (let k = 0; k <= 5; k++) t += px(tx + dx * k * B, ty + dy * k * B + (dx ? k * k * .5 : 0), B, B, '#1f6b3a');
    return t;
  };
  s += palm(34, 1) + palm(216, -1);
  // The boombox, speakers pulsing.
  const bx = gx(52), by = gy(214);
  s += px(bx, by, 12 * PX, 6 * PX, '#2a2e3a') + px(bx + 2 * PX, by - 2 * PX, 8 * PX, PX, '#8a93a6') + px(bx + 2 * PX, by - PX, PX, PX, '#8a93a6') + px(bx + 9 * PX, by - PX, PX, PX, '#8a93a6') + px(bx + 5 * PX, by + PX, 2 * PX, PX, '#4fe3ff', ' opacity=".7"');
  const spk = c => `<g transform="${at(bx + c * PX, by + 2 * PX)}"><g class="pg-pulse">${cell(0, 0, 3, 3, '#111')}${cell(1, 1, 1, 1, '#555')}</g></g>`;
  // A little red crab on the sand to the right, claws up, scuttling side to side.
  const cx = gx(190) + 5.5 * PX, cy = 226;
  const CRAB = ['.O.......O.', 'OO.......OO', '.O..o.o..O.', '..O.k.k.O..', '...OOOOO...', '..OOOOOOO..', '.DOOOOOOOD.', '..D.D.D.D..'];
  const crab = `<g transform="${at(190, cy)}">${art(CRAB, { O: '#e0322a', D: '#a5201c', o: '#ffffff', k: '#111111' }, 0, -8)}</g>`;
  s += `<ellipse cx="${cx}" cy="${cy + .6}" rx="13" ry="1.8" fill="#8a6a3c" opacity=".45"/><g class="pg-crab">${crab}</g>`;
  return { svg: s, party: spk(1) + spk(8), feet: 226, view: V, k: K };
}

// 11. Rooftop court at sunset: sky from orange to purple, the city behind a chain-link fence, the court underfoot.
function rooftop() {
  let s = `<defs>${grad('rt-s', [[0, '#140c26'], [.5, '#4b2a6a'], [.85, '#d4583a'], [1, '#f08a3c']])}</defs>` + rect(X0, Y0, W, 190 - Y0, 'url(#rt-s)');
  const rnd = seeded(37); let x = X0;
  while (x < X1) { const w = (4 + Math.round(rnd() * 3)) * PX, h = (7 + Math.round(rnd() * 12)) * PX; s += px(x, 190 - h, w - PX, h + PX, '#1a1230'); for (let wy = 190 - h + 2 * PX; wy < 186; wy += 3 * PX) if (rnd() < .5) s += px(x + PX, wy, PX, PX, '#f4b24a', ' opacity=".55"'); x += w; }
  s += rect(X0, 190, W, Y1 - 190, '#2c5a5a') + px(X0, 190, W, PX, '#3e7474');
  s += `<path d="M30 ${Y1}L74 198H186L230 ${Y1}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.6"/>` + `<ellipse cx="130" cy="232" rx="34" ry="8" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.6"/>`;
  // Chain-link fence: a lattice of diagonal wires stepped in single pixels, with posts.
  const wires = [];
  for (let j = 0, y = gy(136); y < 188; j++, y += PX) for (let i = 0, x = gx(X0); x < X1; i++, x += PX) if ((i + j) % 8 === 0 || (i - j + 800) % 8 === 0) wires.push([x, y]);
  let fence = dots(wires, '#c9ced8', ' opacity=".2"');
  for (let x = X0 + 8; x < X1; x += 52) fence += px(x, 133, PX, 57, '#8a93a6', ' opacity=".7"');
  fence += px(X0, 133, W, PX, '#8a93a6', ' opacity=".7"');
  const birds = `<g class="pg-birds"><g transform="${at(62, 96)}">${art(['b.b', '.b.'], { b: '#1a1230' })}${art(['b.b', '.b.'], { b: '#1a1230' }, 5, 2)}</g></g>`;
  return { svg: s + fence, party: birds + fall(10, 5, ['#f4d37c', '#ffffff'], {}), feet: 226, view: V, k: K };
}

// 13. Arcade game: a starfield scrolling down, 1UP and HIGH SCORE at the top, a neon grid floor, coins popping out,
// and little space shooters sweeping about in the back, firing.
function arcade() {
  let s = rect(X0, Y0, W, Y1 - Y0, '#05050c');
  s += text('1UP', 48, 80, PX, '#ff4f6a') + text('2026', 48, 80 + 7 * PX, PX, '#fff') + text('HI SCORE', 214 - textW('HI SCORE', PX), 80, PX, '#ff4f6a') + text('99999', 214 - textW('99999', PX), 80 + 7 * PX, PX, '#fff');
  // The neon grid floor, lines running back to a point.
  s += rect(X0, 196, W, Y1 - 196, '#14062a');
  for (const y of [201, 210, 221, 238]) s += px(X0, y, W, PX, '#ff4fd8', ' opacity=".3"');
  s += dots(rowsOf(196, Y1).flatMap((y, j) => Array.from({ length: 13 }, (_, i) => [130 + (i - 6) * (10 + j * 1.45), y])), '#ff4fd8', ' opacity=".3"') + px(X0, 196, W, PX, '#ff4fd8');
  const stars = fall(30, 51, ['#ffffff', '#9fb4ff', '#ffe14f'], { cls: 'pg-star', dur: [1.5, 3] });
  // Coins popping up from either side and falling back.
  const rnd = seeded(61); let coins = '';
  for (let i = 0; i < 6; i++) {
    const x = i < 3 ? 40 + i * 12 : 196 + (i - 3) * 12;
    coins += `<g transform="${at(x, 196)}"><g class="pg-coin" style="animation-delay:${(-rnd() * 2.4).toFixed(2)}s">${cell(-1, -4, 3, 4, '#e9b949')}${cell(0, -3, 1, 2, '#fff2b0')}</g></g>`;
  }
  // Little space shooters in the back: each one sweeps side to side and fires bolts upward.
  const ship = (c, w) => art(['...W...', '..CCC..', '.CCCCC.', 'CCCCCCC', 'w..E..w'], { W: '#ffffff', C: c, w, E: '#4fe3ff' }, -3, -3) + cell(0, 2, 1, 1, '#ffb44f', ' class="pg-twinkle"');
  const bolts = dl => [0, 1, 2].map(i => cell(0, -5, 1, 2, '#ffe14f', ` class="pg-bolt" style="animation-delay:${(dl - i * .45).toFixed(2)}s"`)).join('');
  const chase = [[X0 + W * .26, 128, '#2f55d4', '#9fb4ff', 0, 4.2, 26], [X0 + W * .5, 116, '#c0392b', '#ff8080', -1.3, 5.4, -34], [X0 + W * .76, 140, '#8a5bff', '#cfc0ff', -2.6, 3.6, 22]]
    .map(([x, y, c, w, dl, dur, sw]) => `<g transform="${at(x, y)}"><g class="pg-ship" style="--sw:${Math.round(sw * 1.5)}px;animation-duration:${dur}s;animation-delay:${dl}s">${bolts(dl)}${ship(c, w)}</g></g>`).join('');
  return { svg: s + chase, party: stars + coins, feet: 226, view: V, k: K };
}

// 14. Space: standing on the moon, the Earth rising behind, stars twinkling and a little rocket drifting by.
function space() {
  const rnd = seeded(83), ground = 208;
  let s = `<defs>${grad('sp-s', [[0, '#02030a'], [1, '#0c1026']])}</defs>` + rect(X0, Y0, W, Y1 - Y0, 'url(#sp-s)');
  let stars = '';
  for (let i = 0; i < 46; i++) stars += px(X0 + rnd() * W, Y0 + rnd() * 130, PX, PX, '#fff', ` class="${i % 3 ? '' : 'pg-twinkle'}" opacity="${(.2 + rnd() * .5).toFixed(2)}" style="animation-delay:${(-rnd() * 2).toFixed(2)}s"`);
  // The Earth: a pixel disc of sea with green land, and a thin ring of light one pixel wide.
  const er = 7;
  let earth = `<g transform="${at(196, 104)}">`;
  for (let i = -er - 1; i <= er; i++) for (let j = -er - 1; j <= er; j++) {
    const d = Math.hypot(i + .5, j + .5); if (d > er + 1) continue;
    if (d > er) { earth += cell(i, j, 1, 1, '#4f7cff', ' opacity=".28"'); continue; }
    const land = Math.sin(i * .6 + 1) + Math.cos(j * .74 - .5) > 1.1, night = i + j > 4;
    earth += cell(i, j, 1, 1, land ? (night ? '#1c5a30' : '#3a9a55') : (night ? '#1b3a8a' : '#2f6ad4'));
  }
  earth += '</g>';
  // The moon's surface: grey, with craters.
  let moon = rect(X0, ground, W, Y1 - ground, '#6d7080') + px(X0, ground, W, PX, '#8d909e');
  for (const [x, y, w] of [[40, 222, 22], [92, 240, 16], [176, 232, 26], [214, 216, 14], [X0 + 6, 236, 18], [X1 - 30, 244, 20]]) { const n = cells(w), l = gx(x) - Math.floor(n / 2) * PX; moon += px(l + PX, y - PX, (n - 2) * PX, PX, '#4a4d5e') + px(l, y, n * PX, PX, '#4a4d5e') + px(l + PX, y + PX, (n - 2) * PX, PX, '#5d6072'); }
  // A small flag planted beside the player.
  moon += px(176, 177, PX, 34, '#cfd3db') + px(gx(176) + PX, 177, 6 * PX, 4 * PX, '#2f55d4') + px(gx(176) + PX, 177, 6 * PX, PX, '#e9b949');
  const rocket = `<g class="pg-rocket"><g transform="${at(X0 + 10, 128)}">${art(['r......', '.WWWWW.', '.WbWWWr', '.WWWWW.', 'r......'], { W: '#e8e8ee', r: '#e74c3c', b: '#4fe3ff' })}${cell(-1, 2, 2, 1, '#f4b24a', ' class="pg-twinkle"')}</g></g>`;
  return { svg: s + earth + moon, party: stars + rocket, feet: 226, view: V, k: K };
}

// 15. Neon city rooftop at night: a big flickering MVP sign, rain falling, and the ground shining with its reflection.
function neon() {
  const ground = 204;
  let s = `<defs>${grad('ne-s', [[0, '#05060e'], [1, '#141030']])}${grad('ne-g', [[0, '#1a1630'], [1, '#0a0912']])}</defs>` + rect(X0, Y0, W, ground - Y0, 'url(#ne-s)');
  // Blurred city lights far off.
  const rnd = seeded(13), cols = ['#ff4fd8', '#4fe3ff', '#ffe14f', '#8a5bff'];
  for (let i = 0; i < 40; i++) { const z = (2 + Math.round(rnd() * 3)) * PX; s += px(X0 + rnd() * W, 150 + rnd() * 50, z, z, cols[i % 4], ` opacity="${(.08 + rnd() * .12).toFixed(2)}"`); }
  // The sign on its frame, glowing.
  // The M is five pixels wide (the 3 × 5 font's M reads as an H); V and P come from the font.
  const NP = 3 * PX, mw = 5 * NP, tw = mw + NP + textW('VP', NP), tx = gx(130 - tw / 2), ty = gy(88);
  const M = ['10001', '11011', '10101', '10001', '10001'];
  const word = (x, y, p, fill, extra = '') => `<g${extra}>${M.flatMap((row, j) => [...row].map((c, i) => c === '1' ? px(x + i * p, y + j * p, p, p, fill) : '')).join('')}</g>` + text('VP', x + 6 * p, y, p, fill, extra);
  s += px(tx - 4 * PX, ty - 3 * PX, tw + 8 * PX, 21 * PX, '#2a2638') + px(tx - 3 * PX, ty - 2 * PX, tw + 6 * PX, 19 * PX, '#14121e');
  s += px(tx + PX, ty + 18 * PX, PX, ground - ty - 18 * PX, '#2a2638') + px(tx + tw - 2 * PX, ty + 18 * PX, PX, ground - ty - 18 * PX, '#2a2638');
  const sign = `<g class="pg-neon">${word(tx + PX, ty + PX, NP, '#ff4fd8', ' opacity=".25"')}${word(tx, ty, NP, '#ff7ae4')}</g>`;
  // The wet ground: dark, with the sign reflected in streaks.
  s += rect(X0, ground, W, Y1 - ground, 'url(#ne-g)') + px(X0, ground, W, PX, '#ff4fd8', ' opacity=".25"');
  let refl = '';
  for (let i = 0; i < 9; i++) refl += px(tx + i * tw / 9, ground + 6 + (i % 3) * 4, tw / 12, 18 + (i % 2) * 10, '#ff4fd8', ' opacity=".12"');
  const rain = fall(40, 101, ['#9fb4ff', '#cfe0ff'], { thin: [.9, 7], cls: 'pg-rain', dur: [.5, .9], y0: Y0 - 10 });
  return { svg: s + refl, party: sign + rain, feet: 226, view: V, k: K };
}

export const BACKDROPS = { podium, disco, fireworks, magazine, redcarpet, jumbotron, beach, rooftop, arcade, space, neon };
export const BACKDROP_KEYS = Object.keys(BACKDROPS);
const built = new Map();
// Built once per backdrop (and per player for the jumbotron, which shows them on the screen).
export function backdrop(k, look, wide) {
  const key = (k === 'jumbotron' ? k + JSON.stringify(look) : k) + (wide ? ':wide' : '');
  if (!built.has(key)) {
    if (wide) { X0 = 130 - WIDE; X1 = 130 + WIDE; W = X1 - X0; }
    GY = 226;
    const b = (BACKDROPS[k] || arena)(look);
    X0 = 20; X1 = 240; W = X1 - X0;
    // The wide view keeps the same top and bottom, and reaches out the same distance either side of the player.
    if (wide) { const [, y, , h] = b.view.split(' ').map(Number); b.view = `${130 - WIDE + 6} ${y} ${2 * (WIDE - 6)} ${h}`; }
    built.set(key, b);
  }
  return built.get(key);
}
// How each scene lights the player: a wash of the scene's colour over the whole sprite (tint, strength), and a one-pixel
// rim of light along the edges facing the light: [colour, strength, dx, dy] in sprite pixels (dx 1 lights the left edges,
// -1 the right, dy 1 the top). 'both' lights the left and right edges.
export const LIGHT = {
  podium: { tint: ['#1b2a5c', .08], rim: ['#dfe6ff', .3, 0, 1] },
  disco: { tint: ['#b03cff', .12], rim: ['#ff6ad5', .22, 1, 0] },
  fireworks: { tint: ['#16255c', .16], rim: ['#ffd98a', .4, 1, 0] },
  magazine: { tint: ['#c0392b', .05], rim: ['#ffffff', .25, 0, 1] },
  redcarpet: { tint: ['#3a1020', .08], rim: ['#fff4dc', .4, 1, 0], both: true },
  jumbotron: { tint: ['#1c3896', .1], rim: ['#bcd0ff', .35, 0, 1] },
  beach: { tint: ['#ff8a3c', .07], rim: ['#ffd27a', .3, 1, 0] },
  rooftop: { tint: ['#6a3fa0', .14], rim: ['#ff9a6a', .45, 1, 0] },
  arcade: { tint: ['#7a1fd0', .12], rim: ['#ff4fd8', .45, 0, -1] },
  space: { tint: ['#0d1c4a', .16], rim: ['#cfe0ff', .22, -1, 1] },
  neon: { tint: ['#ff4fd8', .12], rim: ['#ff8ae6', .22, 0, 1] },
};
// A different backdrop from last time, each time a Game page opens.
let last = null;
export function randomBackdrop() {
  const ks = BACKDROP_KEYS.filter(k => k !== last);
  return (last = ks[Math.floor(Math.random() * ks.length)]);
}
