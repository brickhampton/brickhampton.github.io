import { memo, useEffect, useRef, useState } from 'react';
import { P, numIn, perTxt, perCls } from '../lib/core.js';
import { sfx } from '../lib/sfx.js';
import { figure, cleanLook, pxShadow, trickExtras, CASH } from '../lib/avatar.js';
import { backdrop, randomBackdrop, BACKDROPS, LIGHT, PX } from '../lib/potgBg.js';
import { playerOfGame, potgShort } from '../lib/potg.js';

// The dance, one frame a beat-and-a-half: [pose, body x, body y, head x], in sprite pixels.
// Fist pumps side to side, a shoulder shimmy (the body shakes, the head stays put), hands-up hops, then a head-nod groove.
// Idle is a gentle bob with the arms down. Every few seconds the player does one of the tricks below, then goes back to bobbing.
// Frames: [pose, body x, body y, head x, extra], extra being 'spin' (the spinning marks) or 'shades' (sunglasses on).
const BOB = [['down', 0, 0, 0], ['down', 0, 1, 0]];
const bob = (pose, n, extra) => Array.from({ length: n }, (_, i) => [pose, 0, i % 2, 0, extra]);
const rep = (f, n) => Array.from({ length: n }, () => f);
const TRICKS = {
  // A glass of champagne: held out, a sip, held out again.
  champagne: [...bob('toast', 4), ['sip', 0, 0, 0], ['sip', 0, 0, 0], ['sip', 0, 0, 0], ['sip', 0, 0, 0], ['sip', 0, 0, 0], ...bob('toast', 4)],
  spin: [['down', 0, 0, 0], ...Array.from({ length: 12 }, (_, i) => ['spin', 0, 0, 0, i % 2 ? 'spin' : null]), ['down', 0, 0, 0]],
  // Sunglasses on, a cool bob, sunglasses off.
  shades: bob('down', 12, 'shades'),
  // The ball bounced behind the back, off the floor just behind the heels, from one hand to the other and back again.
  behind: [['dribble', 0, 0, 0], ['dribble', 0, 1, 0], ['dribble', 0, 0, 0, 'bdR'], ['dribbleL', 0, 0, 0, 'buL'], ['dribbleL', 0, 1, 0], ['dribbleL', 0, 0, 0, 'bdL'], ['dribble', 0, 0, 0, 'buR'], ['dribble', 0, 1, 0]],
  // Pointing out to the crowd on one side, then the other, looking where he points.
  point: [...rep(['pointR', 0, 0, 0, 'eyesR'], 4), ['down', 0, 0, 0], ...rep(['pointL', 0, 0, 0, 'away'], 4), ['down', 0, 0, 0]],
  // Making it rain: notes flicked off the top of a wad held just right of his number, arcing out and tumbling to the floor.
  cash: CASH.map(([pose, notes]) => [pose, 0, 0, 0, notes]),
};
const TRICK_KEYS = Object.keys(TRICKS);
// After a loss, low-key tricks only and no smile: a few bounces of the ball, the ball behind the back, a look left and right.
// 'bounce', 'look' and 'shrug' are classes on the stage that animate the ball and the eyes (see .potg-stage .pk-*).
TRICKS.bounce = Array.from({ length: 10 }, () => ['dribble', 0, 0, 0, 'bounce']);
TRICKS.look = Array.from({ length: 6 }, () => ['dribble', 0, 0, 0, 'look']);
// A shrug (only for a tap after a loss): palms up for a moment, head tipped down a touch, no ball.
TRICKS.shrug = Array.from({ length: 6 }, () => ['shrug', 0, 0, 0, 'shrug']);
const CALM_KEYS = ['bounce', 'behind', 'look'];
const CLASS_EXTRAS = new Set(['bounce', 'look', 'shrug', 'down', 'eyesR', 'away', 'bdR', 'buL', 'bdL', 'buR']);
// After a loss there's no celebrating: arms by his sides, nodding along, no smile, no confetti.
const NOD = [['down', 0, 0, 0], ['down', 0, 1, 0]];
// A tap: a double fist pump, jumping with both fists up, twice.
const CELEBRATE = [['down', 0, 1, 0], ['fist2', 0, -3, 0], ['fist2', 0, -6, 0], ['fist2', 0, -4, 0], ['fist2', 0, 0, 0],
  ['down', 0, 1, 0], ['fist2', 0, -3, 0], ['fist2', 0, -6, 0], ['fist2', 0, -4, 0], ['fist2', 0, 0, 0]];
// The clock ticks every 160 ms. A tap's celebration moves every tick, idle frames and tricks every 2, the after-a-loss nod every 3.
const BEAT = 160, U = 104 / 34;
// Poses with a ball in the hand. A ball never just appears or vanishes: a trick that uses one opens and closes with a
// frame of the ball held at the chest.
const WITH_BALL = new Set(['dribble', 'dribbleL', 'spin', 'ball']), HOLD = ['ball', 0, 0, 0];
for (const k of ['spin', 'behind', 'bounce', 'look']) TRICKS[k] = [HOLD, ...TRICKS[k].filter(([pose]) => pose !== 'down'), HOLD];
// A burst of confetti for a tap, moving the way paper does: thrown up and out from the top of the player's head, slowed
// by the air, hanging a moment, then floating down at its own slow speed, swaying and flipping over, some fading
// on the way and the rest near his feet. Everything's counted in the scene's pixels (heights above the feet), and a piece
// only ever sits on a whole one. It's drawn in two layers: one over the scene, free to fly up past its faded edges, and
// one inside it behind the player, which the pieces near him drop into once they're below POP_OVER, so none ever crosses his face.
const POP_COLS = [['#2f55d4', '#1f3a94'], ['#4f7cff', '#3555b5'], ['#ffffff', '#b4bccf'], ['#e9b949', '#a37d28'], ['#f4d37c', '#b39548'], ['#ff8080', '#b45555']]; // each side of the paper: lit, turned away
const POP_TOP = 35, POP_OVER = 44, DRAG = 4;
const POP_N = 72, POP_LOW = 28, POP_OUT = 27;
let popId = 0;
const newPop = () => {
  const r = (a, b) => a + Math.random() * (b - a), pieces = [];
  for (let i = 0; i < POP_N + POP_LOW; i++) {
    const side = i % 2 ? 1 : -1, x0 = side * r(0, 4), low = i >= POP_N, out = low ? r(4, 18) : r(1, POP_OUT), u = (out / POP_OUT) ** 2;
    // The burst opens like an umbrella: highest over his head, lower the further out it goes (u), and the rim comes down a touch sooner.
    // The last few (low) aren't thrown as high or as far, filling in under it, close around him.
    pieces.push({ x0, dx: side * out, near: Math.abs(x0) + out < 13, up: low ? r(-2, 11) : r(12 - 9 * u, 27 - 14 * u), fall: r(10, 15) + 2 * u, sway: r(.8, 2.2), rate: r(2.2, 3.8), ph: r(0, 6.28), flip: r(.5, 1.1), end: i % 5 < 2 ? r(8, 24) : r(1, 7), fade: r(5, 11), wide: i % 3 ? 2 : 1, col: POP_COLS[(i >> 1) % POP_COLS.length] });
  }
  return { id: ++popId, pieces };
};
const Pop = memo(function Pop({ burst, over }) {
  const ref = useRef(null);
  useEffect(() => {
    const els = [...ref.current.children];
    const { pieces } = burst;
    let raf;
    const draw = now => {
      burst.t0 ??= now;
      const t = (now - burst.t0) / 1000, gone = 1 - Math.exp(-DRAG * t);
      let live = false;
      pieces.forEach((p, i) => {
        const y = POP_TOP + (p.up + p.fall / DRAG) * gone - p.fall * t, el = els[i];
        if (y <= p.end) { el.setAttribute('visibility', 'hidden'); return; }
        live = true;
        const here = over ? !p.near || y > POP_OVER : p.near && y <= POP_OVER;
        el.setAttribute('visibility', here ? 'visible' : 'hidden');
        if (!here) return;
        const turned = (t / p.flip + p.ph) % 1 > .5, x = p.x0 + p.dx * gone + p.sway * gone * Math.sin(p.rate * t + p.ph);
        el.setAttribute('x', (130 + Math.round(x) * PX).toFixed(2));
        el.setAttribute('y', (226 - Math.round(y) * PX).toFixed(2));
        el.setAttribute('width', ((turned ? 1 : p.wide) * PX).toFixed(2));
        el.setAttribute('fill', p.col[turned ? 1 : 0]);
        el.setAttribute('opacity', Math.min(1, (y - p.end) / p.fade).toFixed(2));
      });
      if (live) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [burst, over]);
  return <g ref={ref} className="potg-pop" shapeRendering="crispEdges">{burst.pieces.map((_, i) => <rect key={i} height={PX.toFixed(2)} />)}</g>;
});

// Preview only: ?pbg=<name> fixes the backdrop (otherwise it's a random one each time); ?ptrick=<name> picks the first idle trick.
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams(), FIXED = Q.get('pbg'), FIRST = Q.get('ptrick');

// On iPad and computer the stage is wider, the backdrop reaching out either side of the player.
const WIDE_MQ = '(min-width: 701px)';
const useWide = () => {
  const mq = typeof matchMedia === 'function' ? matchMedia(WIDE_MQ) : null;
  const [w, setW] = useState(() => !!mq?.matches);
  useEffect(() => { if (!mq) return; const f = () => setW(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, []);
  return w;
};
export function PotgSection({ g, games }) {
  const potg = playerOfGame(g, games), p = P(potg.id);
  const calm = g.result === 'L';
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [bgKey] = useState(() => FIXED in BACKDROPS ? FIXED : randomBackdrop());
  const [n, setN] = useState(0), [grin, setGrin] = useState(false), [pops, setPops] = useState([]);
  // What's playing now (a tap's celebration or an idle trick): its frames, which one, and how many ticks each lasts.
  const play = useRef(null), lastTrick = useRef(null);
  const start = (frames, every, smile) => { play.current = { frames, i: 0, t: 0, every }; if (smile) setGrin(true); };
  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => {
      setN(x => x + 1);
      const pl = play.current;
      if (pl && ++pl.t >= pl.every) { pl.t = 0; if (++pl.i >= pl.frames.length) { play.current = null; setGrin(false); } }
      // A tap's confetti pops on the frame the hands first go up.
      if (pl?.pop && pl.frames[pl.i]?.[0] === 'fist2') { pl.pop = false; setPops(ps => [...ps.slice(-2), newPop()]); }
    }, BEAT);
    return () => clearInterval(t);
  }, [reduced]);
  // Idle: every few seconds a trick, never the same one twice running; in between, now and then a smile (not after a loss).
  useEffect(() => {
    if (reduced) return;
    const keys = calm ? CALM_KEYS : TRICK_KEYS;
    let t;
    const next = () => { t = setTimeout(() => {
      if (!play.current) {
        if (!calm && Math.random() < .3) { setGrin(true); setTimeout(() => !play.current && setGrin(false), 1600); }
        else { const ks = keys.filter(k => k !== lastTrick.current), k = ks[Math.floor(Math.random() * ks.length)]; lastTrick.current = k; start(TRICKS[k], 2, !calm); }
      }
      next();
    }, 3500 + Math.random() * 3500); };
    const first = keys.includes(FIRST) ? FIRST : keys[Math.floor(Math.random() * keys.length)];
    t = setTimeout(() => { if (!play.current) { lastTrick.current = first; start(TRICKS[first], 2, !calm); } next(); }, FIRST ? 300 : 1500);
    return () => clearTimeout(t);
  }, [calm, reduced]);
  if (!p) return null;
  const look = { ...p, num: numIn(g, potg.id) ?? p.num };
  const wide = useWide();
  const lit = LIGHT[bgKey];
  const bg = backdrop(bgKey, look, wide), K = bg.k, fx = 130 - 50 * K, fy = bg.feet - 104 * K;
  // Tap to celebrate: a double fist pump with a jump, a pop of confetti and a cheer.
  // After a loss a tap gets a shrug: no jump, confetti, smile or cheer.
  const tap = () => {
    // Caught mid-trick with the ball: it comes back to the chest for a beat first, so the shrug itself never has one.
    const held = WITH_BALL.has(pose) ? [HOLD] : [];
    if (calm) { if (!reduced) start([...held, ...TRICKS.shrug], 2, false); return; }
    sfx('cheer'); if (reduced) { setGrin(true); setTimeout(() => setGrin(false), 1500); return; } start([...held, ...CELEBRATE], 1, true); play.current.pop = true;
  };
  // Glasses wearers keep their normal eyes and get a glint on the lenses instead (see figure in avatar.js).
  const smile = grin;
  const pl = play.current;
  const [pose, dx, dy, hx, extra] = pl ? pl.frames[pl.i] : reduced ? ['down', 0, 0, 0] : calm ? NOD[Math.floor(n / 3) % NOD.length] : BOB[Math.floor(n / 2) % BOB.length];
  // An extra can be several words: classes on the stage (CLASS_EXTRAS) and things drawn on the player (trickExtras).
  const xs = extra ? extra.split(' ') : [];
  // Tapping again throws more up while the last lot is still coming down.
  const pop = over => <g transform={`translate(0 ${bg.feet - 226})`}>{pops.map(b => <Pop key={b.id} burst={b} over={over} />)}</g>;
  const s = potg.s;
  const line = [['pts', 'PTS'], ['reb', 'REB'], ['ast', 'AST'], ['stl', 'STL'], ['blk', 'BLK']].filter(([k], i) => i < 3 || s[k] > 0);
  return (
    <div className="sec potg" id="g-potg" data-sec="potg">
      <div className="potg-row">
        <div className="potg-wrap">
        <button className={`potg-stage${wide ? ' wide' : ''}`} onClick={tap} aria-label={`${p.name}, player of the game. Tap to celebrate`}>
          <svg viewBox={bg.view} aria-hidden="true" className={`bg-${bgKey}${smile ? ' smiling' : ''}${xs.filter(x => CLASS_EXTRAS.has(x)).map(x => ` pk-${x}`).join('')}`}>
            <g dangerouslySetInnerHTML={{ __html: bg.svg + (calm ? '' : bg.party) }} />
            {/* The scene's light on the player: a wash of its colour, and a one-pixel rim along the edges that face the light. */}
            {lit && <defs><filter id="potg-lit" x="-60%" y="-60%" width="220%" height="220%" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
              <feFlood floodColor={lit.tint[0]} floodOpacity={lit.tint[1]} /><feComposite in2="SourceAlpha" operator="in" result="wash" />
              <feOffset in="SourceAlpha" dx={lit.rim[2] * U} dy={lit.rim[3] * U} result="off" /><feComposite in="SourceAlpha" in2="off" operator="out" result="edge" />
              {lit.both && <><feOffset in="SourceAlpha" dx={-lit.rim[2] * U} dy={-lit.rim[3] * U} result="off2" /><feComposite in="SourceAlpha" in2="off2" operator="out" result="edge2" /><feMerge result="edges"><feMergeNode in="edge" /><feMergeNode in="edge2" /></feMerge></>}
              <feFlood floodColor={lit.rim[0]} floodOpacity={lit.rim[1]} /><feComposite in2={lit.both ? 'edges' : 'edge'} operator="in" result="rim" />
              <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="wash" /><feMergeNode in="rim" /></feMerge>
            </filter></defs>}
            {pop(false)}
            <g transform={`translate(${fx} ${fy}) scale(${K})`}>
              <g className={dy <= -4 ? 'sh-high' : dy < 0 ? 'sh-low' : undefined} dangerouslySetInnerHTML={{ __html: pxShadow(50, 103.5, 22, U) }} />
              <g transform={`translate(${dx * U} ${dy * U})`} filter={lit ? 'url(#potg-lit)' : undefined} style={{ '--hx': `${hx * U}px` }} dangerouslySetInnerHTML={{ __html: figure(look, { stage: true, pose }) + xs.filter(x => !CLASS_EXTRAS.has(x)).map(x => trickExtras(look, x)).join('') }} />
            </g>
          </svg>
        </button>
        <svg className="potg-over" viewBox={bg.view} aria-hidden="true">{pop(true)}</svg>
        </div>
        <div className="potg-txt">
          <div className="potg-kick">Player of the game</div>
          <div className="potg-name">{p.name}<span className={`potg-per ${perCls(s.per)}`}>{perTxt(s.per)} PER</span></div>
          <div className="potg-line">{line.map(([k, l]) => <div key={k}><b className="num">{s[k]}</b><span>{l}</span></div>)}</div>
          <p className="potg-why">{potgShort(potg, g)}</p>
        </div>
      </div>
    </div>
  );
}
