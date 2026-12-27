import { allGames, calc, perTxt } from './core.js';

// Hot and cold form, for the player page.
// Each game gets a form score, in standard deviations from the player's own usual game:
//   60% PER against their own average PER,
//   25% TS% against their own average TS% (games with fewer than 2 shots count as average),
//   15% where their PER ranked in the team that night (top = +1.5, bottom = -1.5).
// Their own average is their last 15 games up to that point (all of them until they have 15), so it follows how
// they're playing now, and a bench player's big night counts as much as a star's. Form is the last 3 games they
// played, weighted 50 / 30 / 20 (latest first), and fades 25% toward neutral for every team game they've missed since. Fewer than 3 games is always neutral.
export const WINDOW = 15, MIN_GAMES = 3, HOT = .3, FIRE = .75, MISS_FADE = .75, FIRE_RUN = 3, BREAKOUT = 1.2;
const WEIGHTS = [.5, .3, .2];
// The levels from hottest to coldest, with the score each one needs.
export const LEVELS = { fire: 'On fire', breakout: 'Breakout game', heat: 'Heating up', neutral: 'Steady', cool: 'Cooling off', ice: 'Ice cold' };
export const levelOf = f => f >= FIRE ? 'fire' : f >= HOT ? 'heat' : f <= -FIRE ? 'ice' : f <= -HOT ? 'cool' : 'neutral';

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a, floor) => { if (a.length < 2) return floor; const m = mean(a); return Math.max(floor, Math.sqrt(mean(a.map(x => (x - m) ** 2)))); };
const clip = v => Math.max(-2.5, Math.min(2.5, v));

// Every game the player played, oldest first, with their line and where their PER ranked that night (+1.5 to -1.5).
function lines(id, games) {
  return games.filter(g => g.rows[id]).map(g => {
    const s = calc(g.rows[id]), pers = Object.values(g.rows).map(c => calc(c).per), n = pers.length;
    const above = pers.filter(p => p > s.per + 1e-9).length, below = pers.filter(p => p < s.per - 1e-9).length;
    return { g, s, rank: n > 1 ? 1.5 * (below - above) / (n - 1) : 0 };
  });
}

// Each game's score, measured against the player's games up to and including the game at index `upto`.
function scorer(L, upto) {
  const base = L.slice(Math.max(0, upto + 1 - WINDOW), upto + 1), pers = base.map(l => l.s.per), shots = base.filter(l => l.s.tsa >= 2);
  const mPer = mean(pers), sPer = sd(pers, 5);
  const pts = shots.reduce((t, l) => t + l.s.pts, 0), tsa = shots.reduce((t, l) => t + l.s.tsa, 0);
  const mTs = tsa ? pts / (2 * tsa) : 0, sTs = sd(shots.map(l => l.s.ts), .12);
  return l => .6 * clip((l.s.per - mPer) / sPer) + .25 * (l.s.tsa >= 2 && tsa ? clip((l.s.ts - mTs) / sTs) : 0) + .15 * l.rank;
}
// Form as of the game at index `upto` (before any fading for missed games).
function formAt(L, upto) {
  if (upto + 1 < MIN_GAMES) return { f: 0, scores: [] };
  const sc = scorer(L, upto), scores = L.slice(upto - 2, upto + 1).reverse().map(sc);
  return { f: scores.reduce((t, v, i) => t + v * WEIGHTS[i], 0), scores, sc };
}
// How many games in a row (latest first) were hot (or cold), by the latest game's measure.
const run = (L, upto, sc, hot) => { let n = 0; for (let i = upto; i >= 0 && (hot ? sc(L[i]) >= HOT : sc(L[i]) <= -HOT); i--) n++; return n; };

// A player's form now. Returns the level, the score, how long the hot or cold run is, and their last 3 PERs.
export function playerForm(id, games = allGames()) {
  const L = lines(id, games), i = L.length - 1;
  if (L.length < MIN_GAMES) return { level: 'neutral', f: 0, n: L.length, hot: 0, cold: 0, missed: 0, last: L.map(l => l.s.per).reverse(), few: true };
  const { f: raw, scores, sc } = formAt(L, i);
  const lastG = L[i].g, missed = games.length - 1 - games.indexOf(lastG);
  const f = raw * MISS_FADE ** missed, hot = run(L, i, sc, true), cold = run(L, i, sc, false);
  // One huge game after one that wasn't hot is a breakout, not On fire. It lasts until the next game, played or missed.
  // On fire takes a run: 2 hot games in a row with the score for it, or 3 in a row if they've not missed one since.
  let level = levelOf(f);
  if (scores[0] >= BREAKOUT && hot === 1 && !missed) level = 'breakout';
  else if (level === 'fire' && hot < 2) level = 'heat';
  else if (level === 'heat' && hot >= FIRE_RUN && !missed) level = 'fire';
  return { level, f, n: L.length, hot, cold, missed, latest: scores[0], last: L.slice(-3).map(l => l.s.per).reverse() };
}

// Which pet stands beside the player, if any: a living flame when heating up (bigger after 2 hot games in a row), a
// bigger red one with a scarf when on fire, a crackling lightning bolt after a breakout game, a little plain snowman when cooling off, or a bigger snowman when ice cold
// (hat, scarf and arms after 3 cold games in a row). Steady has no pet.
export function petOf(fm) {
  if (fm.level === 'fire') return { kind: 'flame', size: 3 };
  if (fm.level === 'breakout') return { kind: 'bolt', size: 1 };
  if (fm.level === 'heat') return { kind: 'flame', size: Math.min(2, Math.max(1, fm.hot)) };
  if (fm.level === 'ice') return { kind: 'snowman', size: fm.cold >= 3 ? 3 : 2 };
  if (fm.level === 'cool') return { kind: 'snowman', size: 0 };
  return null;
}

// What a tap on the pet shows: a headline and a line of detail.
export function formReason(fm) {
  if (fm.few) return ['No form yet', `Shows after ${MIN_GAMES} games (${fm.n} so far)`];
  const last3 = `Last 3: ${fm.last.map(v => perTxt(v)).join(', ')} PER`;
  if (fm.missed) return [`${LEVELS[fm.level]}, settling back`, `Missed ${fm.missed === 1 ? 'the last game' : `the last ${fm.missed} games`}. ${last3}`];
  const run = fm.level === 'fire' || fm.level === 'heat' ? fm.hot : fm.level === 'ice' || fm.level === 'cool' ? fm.cold : 0;
  const head = `${LEVELS[fm.level]}${run >= 2 ? `: ${run} ${fm.f > 0 ? 'hot' : 'cold'} games in a row` : ''}`;
  return [head, last3];
}
