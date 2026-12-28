// The pixel art for hot and cold form on the player page: the flame buddy, the lightning bolt, the snowmen and
// the weather round the player. Everything is drawn in the player sprite's pixels (34 to the player's height, feet on row 34,
// the player's back at the left and their face at the right, around x 8-19) and placed with the same transform as
// the player, so it lines up with any player's look. The pets stand off to the player's left (x -27 to -6), clear of
// the player; the stage makes room for them (.pstage-wrap.pet). Animations live in styles.css under "Hot and cold form".
import { formGeom } from './avatar.js';

const TF = `translate(50 0) scale(${(104 / 34).toFixed(4)}) translate(-13 0)`;
export const wrap = (s, cls = '') => `<g class="fm ${cls}" transform="${TF}" shape-rendering="crispEdges">${s}</g>`;
const hit = (x, y, w, h) => `<rect class="fm-hit" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const px = (x, y, w, h, col, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}"${o != null ? ` opacity="${o}"` : ''}/>`;

// A picture from rows of letters: each letter is a colour from the palette, '.' is clear. Runs of one colour on a
// row become one rect. flip mirrors it (for facing left).
export function art(rows, pal, x0 = 0, y0 = 0, flip = false) {
  const w = Math.max(...rows.map(r => r.length));
  let out = '';
  rows.forEach((row, j) => {
    const r = flip ? row.padEnd(w, '.').split('').reverse().join('') : row;
    for (let i = 0; i < r.length;) {
      const ch = r[i];
      if (ch === '.' || ch === ' ' || !pal[ch]) { i++; continue; }
      let n = 1; while (r[i + n] === ch) n++;
      out += px(x0 + i, y0 + j, n, 1, pal[ch]);
      i += n;
    }
  });
  return out;
}

/* ---------------- the snowman ---------------- */
const SPAL = { W: '#f4f8ff', S: '#c6d4ea', K: '#1b1b22', O: '#f08a24', R: '#d23b2c', r: '#8f2a20', H: '#3a3a4a', h: '#d23b2c', B: '#7a5230' };
// Size 2: two balls.
const SNOW2 = [
  '...WWWW...',
  '..WKWWKW..',
  '..WWWWWW..',
  '..SWWWWS..',
  '...SSSS...',
  '..WWWWWW..',
  '.WWWKWWWW.',
  'WWWWWWWWWW',
  'WWWWKWWWWW',
  'SWWWWWWWWS',
  '.SSSSSSSS.',
];
// Size 3: hat, scarf and stick arms.
const SNOW3 = [
  '....HHHH.....',
  '....HHHH.....',
  '....hhhh.....',
  '...HHHHHH....',
  '....WWWW.....',
  '...WKWWKW....',
  '...WWWWWW....',
  '...SWWWWS....',
  '...RRRRRR....',
  'B..WRrWWWW..B',
  '.B.WRRWWWW.B.',
  '..BWRrWKWWWB.',
  '..WWWWWWWWWW.',
  '..WWWWWKWWWW.',
  '..SWWWWWWWWS.',
  '...SSSSSSSS..',
];
// Size 0, for cooling off: a little plain snowman, just two balls, coal eyes and a carrot.
const SNOW0 = [
  '..WWW..',
  '.WKWKW.',
  '.WWWWW.',
  '..SSS..',
  '.WWWWW.',
  'WWWWWWW',
  'WWWWWWW',
  'SWWWWWS',
  '.SSSSS.',
];
// The snowman to the player's left, feet on the floor, with its carrot nose as its own group (it falls off when tapped).
export function snowman(size) {
  const rows = [SNOW0, null, SNOW2, SNOW3][size], h = rows.length, w = rows[0].length;
  const x = [-15, -15, -17, -20][size], y = 34 - h;
  // The nose sits beside the eyes' row, pointing right (toward the player).
  const ey = y + [1, 3, 2, 6][size], nx = x + [5, 6, 7, 8][size];
  // The little Cooling off snowman has a shorter carrot (2px).
  const nose = size ? px(nx, ey, 2, 1, '#f08a24') + px(nx + 2, ey, 1, 1, '#d46a12') : px(nx, ey, 1, 1, '#f08a24') + px(nx + 1, ey, 1, 1, '#d46a12');
  return `<g class="fm-snowman s${size}" style="--fall:${33 - ey}px">${hit(x - 2, y - 2, w + 4, h + 3)}${px(x - 1, 33, w + 2, 1, '#e7eefb', .55)}${art(rows, SPAL, x, y)}<g class="fm-nose">${nose}</g></g>`;
}
/* ---------------- the in-between pets ---------------- */
// Hot form: a little living flame with eyes, bouncing beside the player. Two flicker frames for the tips; tapped, it
// jumps and flares. How it grows is with flameBuddy, below.
const FLAME_BIG = [[
  '....R....',
  '...RO.R..',
  '...ROROR.',
  '..ROOOOR.',
  '.ROOYOOR.',
  '.ROYYYOOR',
  'ROOYYYYOR',
  'ROYKYYKYR',
  'ROYYYYYOR',
  'ROOYYYOOR',
  '.ROOOOOR.',
  '..RRRRR..',
], [
  '.R.......',
  '.RR..R...',
  '..RORR...',
  '..ROOOR..',
  '.ROOYOOR.',
  '.ROYYYOOR',
  'ROOYYYYOR',
  'ROYKYYKYR',
  'ROYYYYYOR',
  'ROOYYYOOR',
  '.ROOOOOR.',
  '..RRRRR..',
]];
const FLAME_SMALL = [[
  '...R...',
  '..ROR..',
  '.ROYOR.',
  'ROYYYOR',
  'RYKYKYR',
  'ROYYYOR',
  '.ROOOR.',
  '..RRR..',
], [
  '.R.....',
  '..RR.R.',
  '.ROYOR.',
  'ROYYYOR',
  'RYKYKYR',
  'ROYYYOR',
  '.ROOOR.',
  '..RRR..',
]];
// The flame buddy grows with the run, like the snowmen: small at 1 hot game, bigger with a white headband at 2, and
// bigger again, red and with a blue scarf when on fire (size 3). More embers, and the flame flares up taller now and
// then, more often each stage.
// On fire: the flame buddy one size up, burning red, with the headband and a scarf in the team's blue. Only the tips
// flicker between the two frames.
const FIRE_BODY = [
  '.ROOYYYYOOR',
  'HHHHHHHHHhH',
  'ROYKYYYKYOR',
  'ROYYYYYYYOR',
  'ROOYYYYYOOR',
  '.BBbBBBBBB.',
  '..ROOOOBb..',
  '...RRRRBb..',
];
const FLAME_FIRE = [[
  '.....R.....',
  '....RO.R...',
  '....ROROR..',
  '..R.ROOOR..',
  '..RROOOOOR.',
  '..ROOOYOOR.',
  '.ROOOYYOOOR',
  ...FIRE_BODY,
], [
  '....R......',
  '....RR..R..',
  '...ROR.RR..',
  '...ROOROR..',
  '..ROOOOOR..',
  '..ROOYOOOR.',
  '.ROOOYYOOOR',
  ...FIRE_BODY,
]];
// The flare, frame by frame. The bottom two rows sit on the flame's own tip, so it always looks part of the flame.
const FLARE = [
  ['..R..', '.ROR.', '.ROR.'],
  ['..R..', '.RR..', '.ROR.', '.ROR.', '.ROR.'],
  ['.R...', '.RR..', '.ROR.', '.RYR.', '.RYR.', '.ROR.'],
  ['...R.', '..RR.', '.ROR.', '.RYR.', '.ROR.'],
  ['..R..', '..RR.', '.....', '..R..', '.ROR.', '.ROR.'],
  ['...R.', '.....', '.....', '.....', '.....', '.....', '.....'],
];
export function flameBuddy(size) {
  const pal = { R: '#f08a32', O: '#ffb347', Y: '#ffe08a', K: '#4a2410', H: '#f4f6fb', h: '#c9d3e6', B: '#3156d8', b: '#1f3c9c' };
  // A deeper orange at 2 hot games, halfway to On fire's red.
  if (size === 2) { pal.R = '#e5672f'; pal.O = '#fa9d39'; }
  // On fire it burns red.
  if (size > 2) { pal.R = '#d9442b'; pal.O = '#f5862b'; }
  const fire = size > 2, fr = fire ? FLAME_FIRE : size > 1 ? FLAME_BIG : FLAME_SMALL, h = fr[0].length, w = fr[0][0].length;
  const x = fire ? -19 : size > 1 ? -18 : -17, y = 33 - h;
  const ey = y + (fire ? 9 : size > 1 ? 7 : 4), ex = fire ? [x + 3, x + 7] : size > 1 ? [x + 3, x + 6] : [x + 2, x + 4];
  // A headband across the forehead at 2 (the On fire one has it drawn in).
  const band = size === 2 ? px(x, ey - 1, w, 1, '#f4f6fb') + px(x + w - 2, ey - 1, 1, 1, '#c9d3e6') : '';
  // Happy eyes (^ ^) for the tap: the eye pixels go back to flame and a little arch sits above each.
  const happy = ex.map(e => px(e, ey, 1, 1, pal.Y) + px(e - 1, ey, 1, 1, pal.K) + px(e, ey - 1, 1, 1, pal.K) + px(e + 1, ey, 1, 1, pal.K)).join('');
  // Every now and then the flame flares: a tongue licks up out of the tip, sways, breaks off and floats away.
  const flare = FLARE.map((r, k) => `<g class="fm-flare" style="--k:${k}">${art(r, pal, x + Math.floor(w / 2) - 2, y + 2 - r.length)}</g>`).join('');
  // Embers: none at first, then 2, then 7.
  const EM = [[-2, 2, '#ffd04a'], [w + 1, 4, '#ff8a1f'], [1, -2, '#ffb02e'], [w - 1, -1, '#ffd04a'], [-1, 6, '#ff8a1f'], [w, 1, '#fff2b0'], [3, -4, '#ffb02e']];
  const embers = EM.slice(0, [0, 0, 2, 7][size]).map(([dx, dy, c], i) => `<g class="fm-ember e${i}">${px(x + dx, y + dy, 1, 1, c)}</g>`).join('');
  return `<g class="fm-flamebud s${size}">${hit(x - 3, y - 6, w + 6, h + 8)}<g class="fm-fsh">${px(x + 1, 33, w - 2, 1, '#000', .3)}</g>`
    + `<g class="fm-fbody"><g class="fm-ff f0">${art(fr[0], pal, x, y)}</g><g class="fm-ff f1">${art(fr[1], pal, x, y)}</g>${flare}${band}<g class="fm-happy">${happy}</g></g>${embers}</g>`;
}

// A breakout game: a little lightning bolt with eyes, flashing now and then with sparks crackling round it. Tapped, it
// jumps and crackles faster.
const BOLT = [
  '....LYYY.',
  '...LYYY..',
  '..LYYYG..',
  '.LYYYYYYY',
  '.YYKYYKYG',
  '.GGGYYYG.',
  '...YYYG..',
  '...YYG...',
  '..YYG....',
  '..YG.....',
];
const VOLT = { Y: '#ffd93b', L: '#fff4b0', G: '#d9971a', K: '#2a1c10' };
const zapAt = (pts, k, cls) => `<g class="${cls} z${k}">${pts.map(([x, y], i) => px(x, y, 1, 1, i % 3 ? VOLT.L : VOLT.Y)).join('')}</g>`;
export function boltBuddy() {
  const x = -18, y = 21;
  const zaps = [[[9, 0], [10, 1], [9, 2]], [[-1, 2], [-2, 3], [-1, 4]], [[8, 7], [9, 8], [8, 9]]].map((z, i) => zapAt(z.map(([a, b]) => [x + a, y + b]), i, 'fm-zap')).join('');
  return `<g class="fm-boltbud">${hit(x - 4, y - 6, 16, 18)}<g class="fm-fsh">${px(x + 1, 33, 6, 1, '#000', .3)}</g>`
    + `<g class="fm-fbody">${art(BOLT, VOLT, x, y)}<g class="fm-flash">${art(BOLT, { ...VOLT, Y: VOLT.L }, x, y)}</g>${zaps}</g></g>`;
}
// Static shocks snapping round the player's outline, one after another (they move with the player).
export function shocks(raw) {
  const { hy, bx, fx } = formGeom(raw);
  return [
    [[bx - 2, hy + 1], [bx - 3, hy + 2], [bx - 2, hy + 3], [bx - 3, hy + 4]],
    [[fx + 5, 27], [fx + 6, 28], [fx + 5, 29], [fx + 6, 30]],
    [[bx - 3, 28], [bx - 4, 29], [bx - 3, 30], [bx - 4, 31]],
  ].map((z, i) => zapAt(z, i, 'fm-shock')).join('');
}
// Lightning striking the floor behind the player, first on one side, then the other.
const STRIKE = [[0, -10], [-4, 1], [1, 2], [-3, 13], [2, 14], [-2, 24], [2, 25], [0, 33]];
export function strikes(raw) {
  const { bx, fx } = formGeom(raw);
  const one = (x0, k, m) => {
    let out = '';
    for (let i = 1; i < STRIKE.length; i++) {
      const [ax, ay] = STRIKE[i - 1], [cx, cy] = STRIKE[i];
      if (cy - ay === 1) { const l = Math.min(m * ax, m * cx); out += px(x0 + l, ay, Math.abs(cx - ax) + 1, 1, VOLT.L); continue; }
      for (let y = ay; y < cy; y++) out += px(x0 + m * Math.round(ax + (cx - ax) * (y - ay) / (cy - ay)), y, 1, 1, VOLT.L);
    }
    const fork = [[2, 3], [3, 4], [3, 5], [4, 6], [4, 7]].map(([a, b]) => px(x0 + m * a, b, 1, 1, VOLT.Y)).join('');
    return `<g class="fm-strike z${k}">${out}${fork}${px(x0 - 3, 33, 7, 1, VOLT.Y, .7)}${px(x0 - 5, 34, 11, 1, VOLT.Y, .3)}</g>`;
  };
  return one(bx - 7, 0, 1) + one(fx + 11, 1, -1);
}

/* ---------------- weather round the player ---------------- */
// Low flames licking round both shoes (two frames, flickering), starting 3px lower than before, down at the soles.
export function flamingShoes(raw) {
  const { L1, L2 } = formGeom(raw);
  const f = (x, k) => `<g class="fm-flame f${k}">`
    + (k ? px(x - 2, 34, 1, 1, '#ff6a1a') + px(x - 1, 34, 1, 1, '#ffb02e') + px(x + 1, 33, 1, 2, '#ff8a1f') + px(x + 2, 34, 1, 1, '#ffd04a') + px(x + 3, 34, 1, 1, '#ff6a1a')
      : px(x - 2, 33, 1, 2, '#ffb02e') + px(x, 34, 1, 1, '#ffd04a') + px(x + 1, 34, 1, 1, '#ff6a1a') + px(x + 2, 33, 1, 2, '#ff8a1f') + px(x + 3, 33, 1, 1, '#ffb02e'))
    + '</g>';
  return `<g class="fm-shoes">${f(L1, 0)}${f(L1, 1)}${f(L2 + 1, 1)}${f(L2 + 1, 0)}</g>`;
}
// Sparks that fly up off the floor where the ball bounces (shown with each bounce).
// Sets under the ball on the right (the usual dribble), mirrored under the left hand, and in the middle.
const SPARKS = [[-3, -2, '#ffd04a'], [-1, -4, '#fff2b0'], [2, -3, '#ffb02e'], [4, -1, '#ff8a1f'], [0, -6, '#ffd04a']];
export function sparks(raw) {
  const { fx, bx } = formGeom(raw), set = (side, x, m) => `<g class="fm-sparks ${side}">${SPARKS.map(([dx, dy, c], i) => `<g class="sp sp${i}" style="--dx:${dx * m}px;--dy:${dy}px">${px(x, 33, 1, 1, c)}</g>`).join('')}</g>`;
  // Each 2px left of the ball's centre (fx + 5 on the right, as in avatar.js; bx - 5 on the left).
  // A third set midway between them, for a ball that bounces between or behind the feet (crossovers, between the legs,
  // behind the back).
  const L = Math.max(bx - 5, 3), R = fx + 5;
  return set('r', R - 2, 1) + set('l', L - 2, -1) + set('c', Math.round((L + R) / 2) - 2, 1);
}
// Frosty breath from the mouth, a puff at a time.
export function frostBreath(raw) {
  const { hy } = formGeom(raw), y = hy + 8;
  return `<g class="fm-breath">${px(20, y, 2, 1, '#e8f1ff', .8)}${px(22, y - 1, 2, 2, '#e8f1ff', .6)}${px(24, y - 1, 1, 1, '#e8f1ff', .4)}</g>`;
}
// Snow falling in front of and round the player: light flurries (cool) or a proper fall (ice).
export function snowfall(heavy) {
  const n = heavy ? 16 : 7, out = [];
  for (let i = 0; i < n; i++) {
    const x = -28 + ((i * 37) % 56), d = 4 + (i * 7) % 5, del = -((i * 1.37) % d).toFixed(2), big = heavy && i % 3 === 0;
    out.push(`<g class="fm-flake" style="animation-duration:${d}s;animation-delay:${del}s;--sway:${i % 2 ? 2 : -2}px">${px(x, -8, big ? 2 : 1, big ? 2 : 1, '#f4f8ff', big ? .9 : .75)}</g>`);
  }
  return `<g class="fm-snow">${out.join('')}</g>`;
}
// Embers drifting up off the floor behind the player and the flame buddy, so they never cross a face: a few faint ones
// at the first hot game, more and brighter at the second, and more again, rising faster and higher, when on fire.
const RISE = { 1: { n: 5, o: .5, d: 5.5, up: 20 }, 2: { n: 9, o: .65, d: 4.6, up: 25 }, 3: { n: 16, o: .85, d: 3.6, up: 30 } };
// Where each one starts: spread either side of the player (whose middle is at 13), mostly clear of them.
const RISE_X = [-6, 31, -23, 24, -2, 37, -14, 28, 2, -20, 34, -10, 22, 16, -4, 40];
const RISE_COL = ['#ff8a1f', '#ffb02e', '#ff6a1a', '#ffd04a'];
export function embersUp(size) {
  const { n, o, d, up } = RISE[size], out = [];
  for (let i = 0; i < n; i++) {
    // Each has its own pace and height.
    const t = d + (i * 7) % 5 * .4, del = -((i * 1.37) % t).toFixed(2);
    out.push(`<g class="fm-rise" style="animation-duration:${t.toFixed(1)}s;animation-delay:${del}s;--o:${o};--up:${-(up + (i * 5) % 7)}px;--sway:${i % 2 ? 2 : -2}px">${px(RISE_X[i], 33 - (i * 3) % 5, 1, 1, RISE_COL[i % 4])}</g>`);
  }
  return out.join('');
}
// Everything for one player's form, in three layers: behind the player, moving with the player (shoes, breath,
// sparks), and in front. fm is from playerForm, pet from petOf.
export function formLayers(raw, fm, pet) {
  let back = '', mid = '', front = '';
  const lv = fm.level, hot = lv === 'fire' || lv === 'heat', cold = lv === 'cool' || lv === 'ice';
  const kind = pet?.kind; // Steady has no pet.
  if (kind === 'snowman') back += snowman(pet.size);
  else if (kind === 'flame') back += embersUp(pet.size) + flameBuddy(pet.size);
  else if (kind === 'bolt') { back += strikes(raw) + boltBuddy(); mid += sparks(raw) + shocks(raw); }
  // The shoe flames bob with the player's feet (.fm-bob takes the sprite's idle bob, outside the pixel scale).
  const shoes = lv === 'fire' ? `<g class="fm-bob">${wrap(flamingShoes(raw))}</g>` : '';
  if (hot) mid += sparks(raw);
  if (cold) { mid += frostBreath(raw); front += snowfall(lv === 'ice'); }
  return { back: wrap(back), mid: (shoes + (mid && wrap(mid))) || '', front: front && wrap(front) };
}
