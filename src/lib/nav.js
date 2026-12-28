import { flushSync } from 'react-dom';
import { S, set } from './store.js';
import { rec } from './record.js';
import { notePlace } from './keepPlace.js';
import { allGames, statPlayers, hasPage } from './core.js';

// Screens keep their scroll position, so switching tabs or going back never jumps to the top.
export const POS_SCREENS = ['games', 'game', 'stats', 'player'];
export const POS = {};
export const posKey = scr => scr === 'game' ? 'game:' + S.gameId : scr === 'player' ? 'player:' + S.playerId : scr === 'games' ? 'games:' + S.gSeason : scr;

// Each screen has its own address, so a game or player can be shared as a link and the browser's Back works.
const hashFor = () => S.screen === 'game' ? `#/game/${S.gameId}` : S.screen === 'player' ? `#/player/${S.playerId}`
  : S.screen === 'games' ? (S.navTop ? '#/' : '#/games') : `#/${S.screen}`;

// The last thing tapped, so a drill-in can grow it into the next screen.
let lastTap = null, lastAt = 0;
if (typeof addEventListener === 'function') addEventListener('pointerdown', e => { lastTap = e.target; lastAt = performance.now(); }, true);
const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Drill-ins morph: a game row's opponent moves into the game header (the score and result fade in
// place, because they would cross the name on the way), and a tapped avatar grows into
// the player's stage. Each pair shares a view-transition-name: set here on the tapped element, and in CSS on the new screen.
function morphFrom(screen) {
  if (!lastTap?.isConnected || performance.now() - lastAt > 1500) return null;
  if (screen === 'game') {
    const row = lastTap.closest('.grow-row');
    return row && [[row.querySelector('.opp'), 'g-opp']].filter(([el]) => el);
  }
  if (screen === 'player') {
    const av = lastTap.closest('[data-av], [data-op]');
    const face = av?.matches('.av-wrap') ? av : av?.querySelector('.av-wrap');
    return face ? [[face, 'p-av']] : null;
  }
  return null;
}

let vt = null;
// While a page dissolves the browser sends every tap to the document instead of the button under it. Finish the
// dissolve and pass the tap on, so tapping Next quickly never misses one.
if (typeof addEventListener === 'function') addEventListener('click', e => {
  if (!vt || !e.isTrusted || e.target !== document.documentElement) return;
  const { clientX: x, clientY: y } = e, pass = () => document.elementFromPoint(x, y)?.closest('button, a, [tabindex], [data-av], [data-op]')?.click();
  vt.finished.then(pass, pass); vt.skipTransition();
}, true);
export function go(screen, opts = {}) {
  const was = S.screen, el = document.getElementById('s-' + was);
  if (POS_SCREENS.includes(was) && el && !el.hidden) POS[posKey(was)] = el.scrollTop;
  const { fromHistory, nudge = 0, ...rest } = opts; // nudge: a swipe's direction, 1 for the next page and -1 for the one before
  // Straight from one player or game to another: the page keeps its place and dissolves into the next one.
  const paging = !fromHistory && screen === was && el && !el.hidden
    && ((screen === 'player' && opts.playerId && opts.playerId !== S.playerId) || (screen === 'game' && opts.gameId && opts.gameId !== S.gameId));
  const paged = paging ? notePlace(el) : null;
  const apply = () => {
    set({ ...rest, screen, navTop: !!opts.top, paged, nudge, nav: S.nav + 1, ...(screen === 'games' || screen === 'game' ? { gamesSub: screen } : {}) });
    const h = hashFor();
    if (!fromHistory && location.hash !== h && !(h === '#/' && !location.hash)) history.pushState(place(), '', h);
  };
  const can = !fromHistory && !reducedMotion && document.startViewTransition;
  const pairs = can && (paging ? [] : morphFrom(screen));
  if (pairs && (paging || pairs.length)) {
    pairs.forEach(([n, name]) => { n.style.viewTransitionName = name; });
    S.vt = true; 
    // A swipe drifts the page a little the way the finger went. The pinned rows stay still, so they're kept apart from the page.
    const root = document.documentElement, cl = root.classList;
    cl.toggle('paging', !!paging); cl.toggle('nudge', !!(paging && nudge)); cl.toggle('at-top', !!paging && el.scrollTop <= 4);
    root.style.setProperty('--nudge', nudge);
    const t = vt = document.startViewTransition(() => { pairs.forEach(([n]) => { n.style.viewTransitionName = ''; }); flushSync(apply); });
    t.ready.catch(() => {}); // skipped by a quick second tap: the page still changes
    t.finished.catch(() => {}).finally(() => {
      if (vt !== t) return; // a quick second tap has already started the next one
      vt = null; S.vt = false; cl.remove('paging', 'nudge', 'at-top');
    });
  } else apply();
}

// Where you are now, with what its own Back button needs. Kept on each game opened from here (gFrom), and in the
// browser's history so its Back and a reload remember it too.
const place = () => ({ screen: S.screen, gamesSub: S.gamesSub, gameId: S.gameId, gFrom: S.gFrom, playerId: S.playerId, pFrom: S.pFrom, pScope: S.pScope });

// A game opens from the games list, a record on Stats or a player's page. Its Back button returns there,
// even after stepping through other games with Previous and Next.
export const openGame = (id, opts = {}) => go('game', { gameId: id, gFrom: S.screen === 'stats' || S.screen === 'player' ? place() : null, ...opts });

export function backFromGame() {
  const { screen, ...from } = S.gFrom || {};
  if (screen === 'stats' || (screen === 'player' && hasPage(from.playerId))) return go(screen, from);
  // The list shows the season of the game you were on, unless it's showing them all.
  const g = allGames().find(x => x.id === S.gameId);
  go('games', g && S.gSeason !== 'ALL' ? { gSeason: g.season } : {});
}

export function openPlayer(id) {
  if (!hasPage(id)) return;
  const from = S.screen === 'player' ? S.pFrom : S.screen;
  go('player', { playerId: id, pFrom: from || 'stats', pScope: null });
}

// Read the address bar: #/, #/games, #/game/S26-5, #/stats, #/player/lim, #/settings.
export function fromHash(opts = {}) {
  const [, scr, id] = (location.hash.replace(/^#\/?/, '/').split('/'));
  const { gFrom = null, gameId = S.gameId, gamesSub = S.gamesSub, pFrom = S.pFrom } = history.state || {};
  if (scr === 'game' && id && allGames().some(g => g.id === id)) return go('game', { gameId: id, gFrom, ...opts });
  if (scr === 'player' && id && hasPage(id)) return go('player', { playerId: id, pFrom: pFrom || 'stats', gameId, gFrom, gamesSub, ...opts });
  if (scr === 'stats' || scr === 'settings') return go(scr, { gameId, gFrom, gamesSub, ...opts });
  // A game being recorded is kept on this device, so a reload goes straight back to it.
  if ((scr === 'setup' || scr === 'entry') && rec()) return go(scr === 'entry' && !rec().nums ? 'setup' : scr, opts);
  if (scr === 'games') return go('games', opts);
  return go('games', { top: true, ...opts });
}

// Before the games have loaded, show the right screen's loading shimmer.
export function peekHash() {
  const scr = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (['game', 'player', 'stats', 'settings', 'games'].includes(scr)) S.screen = scr;
}

export const openTab = tab => {
  if (tab === 'games') return go(S.gamesSub === 'game' && S.gameId && allGames().some(g => g.id === S.gameId) ? 'game' : 'games');
  if (tab === 'player') return S.playerId && hasPage(S.playerId) ? go('player', { pFrom: S.screen }) : openPlayer(statPlayers()[0]);
  go(tab);
};
