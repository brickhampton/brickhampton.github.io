import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { S, useStore, boot, set, retry } from './lib/store.js';
import { allGames, statPlayers } from './lib/core.js';
import { go, fromHash, peekHash, openTab, openPlayer, POS, posKey } from './lib/nav.js';
import { holdPlace, settle } from './lib/keepPlace.js';
import { reduced } from './lib/charts.js';
import { Gear, Shield, Plus, TAB_ICONS } from './components/icons.jsx';
import { Skeleton, EmptyState } from './components/ui.jsx';
import { Home, heroH } from './screens/Home.jsx';
import { Games } from './screens/Games.jsx';
import { Game } from './screens/Game.jsx';
import { Stats } from './screens/Stats.jsx';
import { Player } from './screens/Player.jsx';
import { Settings, Setup, Entry, preloadRest } from './lazy.jsx';
import { SheetRoot } from './components/Sheet.jsx';
import { recordGame } from './components/PinSheet.jsx';
import { isAdmin, lock, touch } from './lib/admin.js';
import { startEdgeFade } from './lib/edgeFade.js';

const $ = s => document.querySelector(s);
peekHash();

// The thin underline that slides under the current tab, sized to its icon and word (just the icon on a phone).
function moveTabInd() {
  const bar = $('#appbar'), ind = bar?.querySelector('.tab-ind'); if (!ind) return;
  const b = document.body.dataset.scr === 'home' ? null : bar.querySelector('.tabs button[aria-current="true"]');
  if (!b || !b.offsetWidth) { ind.style.opacity = 0; return; }
  const first = !ind.dataset.placed;
  if (first) ind.style.transition = 'none';
  const rg = document.createRange(); rg.selectNodeContents(b); const t = rg.getBoundingClientRect(), br = bar.getBoundingClientRect();
  ind.style.opacity = 1; ind.style.width = t.width + 'px'; ind.style.transform = `translateX(${(t.left - br.left).toFixed(1)}px)`;
  if (first) { void ind.offsetWidth; ind.style.transition = ''; ind.dataset.placed = '1'; }
}

// Sections below the fold fade up as they scroll into view (only on arriving at a screen, never on re-renders).
// Anything that has scrolled past, even in one jump, is shown too.
let revealOff = null;
function reveal(root) {
  revealOff?.();
  const top = root.getBoundingClientRect().top, vh = root.clientHeight;
  let pending = [...root.querySelectorAll('.wrap > .sec, .wrap > .two, .wrap > .season-block')].filter(el => el.getBoundingClientRect().top - top > vh * .9);
  pending.forEach(el => el.classList.add('rv'));
  let raf = 0;
  const check = () => {
    raf = 0; const bottom = root.getBoundingClientRect().bottom - 30;
    pending = pending.filter(el => { if (!el.isConnected) return false; if (el.getBoundingClientRect().top < bottom) { el.classList.add('in'); return false; } return true; });
    if (!pending.length) revealOff();
  };
  const on = () => { if (!raf) raf = requestAnimationFrame(check); };
  root.addEventListener('scroll', on, { passive: true });
  // A window that grows without scrolling (resizing on a PC, iPad Split View) shows what came into view too.
  const ro = window.ResizeObserver ? new ResizeObserver(on) : null;
  ro?.observe(root);
  revealOff = () => { root.removeEventListener('scroll', on); ro?.disconnect(); pending.forEach(el => el.classList.add('in')); pending = []; revealOff = null; };
}

// As you scroll down Home, the photo fades and drifts back; past halfway, the Games tab lights up.
function homeFade() {
  if (S.screen !== 'games') return;
  const y = $('#s-games').scrollTop, h = heroH() || 1, p = Math.min(1, y / (h * .75)), st = $('#home .hstage');
  if (st) { st.style.opacity = (1 - p).toFixed(3); st.style.transform = reduced ? '' : `translateY(${(Math.min(y, h) * .4).toFixed(1)}px) scale(${(1 - p * .06).toFixed(3)})`; }
  const top = y < h * .5;
  if (S.homeTop !== top) set({ homeTop: top });
}

// Swipe sideways between games, or between players (touch screens).
function swipeTo(scr, dir) {
  const inner = $('#s-' + scr).firstElementChild;
  let target = null;
  if (scr === 'game') { const games = allGames(), i = games.findIndex(g => g.id === S.gameId); target = games[i + dir] ? () => go('game', { gameId: games[i + dir].id, nudge: dir }) : null; }
  else {
    const strip = statPlayers().filter(x => allGames().some(g => g.rows[x])), i = strip.indexOf(S.playerId);
    // A sub's page doesn't swipe: subs aren't in the starters' order.
    if (strip.length > 1 && i >= 0) { const nx = strip[(i + dir + strip.length) % strip.length]; target = () => go('player', { playerId: nx, pScope: S.pScope, nudge: dir }); }
  }
  if (!target) { if (!reduced) inner.animate([{ transform: 'none' }, { transform: `translateX(${-dir * 18}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); return; }
  target();
}

const Section = ({ id, cls, show, children }) => (
  <section className="screen pad-x" id={'s-' + id} hidden={!show}>{children ?? <div className={`wrap ${cls}`} id={cls} />}</section>
);

// Shown while the database can't be reached and the site is showing the stats this device saved last time.
function Offline({ show }) {
  const [busy, setBusy] = useState(false);
  if (!show) return null;
  const again = () => { setBusy(true); retry().finally(() => setBusy(false)); };
  return (
    <div className="offline" role="status">
      <span className="dot" aria-hidden="true" />
      <span>Offline, showing saved stats</span>
      <button onClick={again} disabled={busy}>{busy ? 'Trying' : 'Try again'}</button>
    </div>
  );
}

export default function App() {
  const s = useStore();
  const scr = s.screen;

  useEffect(() => startEdgeFade(), []);
  useEffect(() => {
    boot().then(() => { if (S.ready) fromHash({ fromHistory: true }); }).finally(preloadRest);
    const pop = () => S.ready && fromHash({ fromHistory: true });
    addEventListener('popstate', pop);
    // After a failed load, try again as soon as the connection is back or the site is reopened.
    const again = () => {
      if (document.visibilityState !== 'visible') return;
      const was = S.ready;
      retry().then(() => { if (!was && S.ready) fromHash({ fromHistory: true }); });
    };
    addEventListener('online', again); document.addEventListener('visibilitychange', again);
    // Avatars open the player's page on Games, a game page and Stats.
    const avClick = e => {
      // A leader or top performance card opens its player too, wherever it is tapped.
      const av = e.target.closest?.('[data-av], [data-op]');
      if (!av || !['games', 'game', 'stats', 'player'].includes(S.screen) || av.closest('.panel, .p-strip')) return;
      e.preventDefault(); e.stopPropagation(); openPlayer(av.dataset.av || av.dataset.op);
    };
    addEventListener('click', avClick, true);
    // The chosen chip pops when it's tapped, not each time a screen with chips opens.
    const chip = e => {
      const b = e.target.closest?.('.chips button'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
      b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 400);
    };
    addEventListener('click', chip, true);
    // Any tap keeps Admin mode unlocked; 15 minutes without one locks it.
    const tap = () => touch();
    addEventListener('pointerdown', tap, true);
    const idle = setInterval(() => { if (S.adminToken && !isAdmin()) lock(); }, 30e3);
    const rz = () => moveTabInd();
    addEventListener('resize', rz);
    document.fonts?.ready.then(moveTabInd);
    // Decided while the finger is still moving: iOS cancels the touch (no touchend) once it starts scrolling.
    let sx = 0, sy = 0, ok = false;
    const skip = el => el.closest('.tbl-wrap, .chart, select, input, .chips, .p-strip, .tog, .sheet');
    // On the document, because while a page dissolves into the next one touches land there and not on the page.
    const onPage = t => ['game', 'player'].includes(S.screen) && ($('#s-' + S.screen).contains(t) || (S.vt && t === document.documentElement));
    const ts = e => { const t = e.touches[0]; ok = e.touches.length === 1 && onPage(e.target) && !skip(e.target); sx = t.clientX; sy = t.clientY; };
    const tm = e => {
      if (!ok) return; const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx)) { ok = false; return; }
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) { ok = false; swipeTo(S.screen, dx < 0 ? 1 : -1); }
    };
    const te = () => { ok = false; };
    document.addEventListener('touchstart', ts, { passive: true }); document.addEventListener('touchmove', tm, { passive: true }); document.addEventListener('touchend', te, { passive: true });
    // The app bar's hairline appears only once the page has scrolled.
    const scrolled = e => { const el = e.target; if (el.classList?.contains('screen') && !el.hidden) $('#app')?.toggleAttribute('data-scrolled', el.scrollTop > 4); };
    document.addEventListener('scroll', scrolled, { capture: true, passive: true });
    let raf = 0;
    const gs = $('#s-games'), onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; homeFade(); }); };
    gs.addEventListener('scroll', onScroll, { passive: true });
    return () => { removeEventListener('popstate', pop); removeEventListener('online', again); document.removeEventListener('visibilitychange', again); removeEventListener('click', avClick, true); removeEventListener('pointerdown', tap, true); clearInterval(idle); removeEventListener('resize', rz); document.removeEventListener('touchstart', ts); document.removeEventListener('touchmove', tm); document.removeEventListener('touchend', te); gs.removeEventListener('scroll', onScroll); document.removeEventListener('scroll', scrolled, { capture: true }); };
  }, []);

  // Which tab is lit: Home (top of Games) lights none.
  const bodyScr = scr === 'games' && s.homeTop ? 'home' : scr;
  useLayoutEffect(() => { document.body.dataset.scr = bodyScr; moveTabInd(); }, [bodyScr, s.ready]);

  // Arriving at a screen: restore its scroll position, then fade it in.
  const first = useRef(true), was = useRef(null);
  useLayoutEffect(() => {
    if (!s.ready) return;
    const el = $('#s-' + scr); if (!el) return;
    if (S.paged) {
      // From one player or game to another: same place on the page, and a soft dissolve (a swipe drifts it a little too).
      revealOff?.(); holdPlace(el, S.paged); settle(el);
      $('#app')?.toggleAttribute('data-scrolled', el.scrollTop > 4);
      // Browsers without view transitions fade the new page up from half; the pinned row stays put.
      if (!reduced && !S.vt) for (const c of el.firstElementChild.children) if (!c.matches('.gnav, .gbar-pin')) {
        c.animate([{ opacity: .4 }, { opacity: 1 }], { duration: S.nudge ? 340 : 240, easing: 'ease-out' });
        if (S.nudge) c.animate([{ transform: `translateX(${S.nudge * 8}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
      return;
    }
    // Switching tabs slides the page a little in tab order.
    const TAB = { games: 0, game: 0, stats: 1, player: 2 }, from = was.current; was.current = scr;
    const tabDir = from in TAB && scr in TAB && TAB[from] !== TAB[scr] ? Math.sign(TAB[scr] - TAB[from]) : 0;
    el.scrollTop = S.navTop ? 0 : scr === 'games' ? Math.max(POS[posKey(scr)] || 0, heroH()) : POS[posKey(scr)] || 0;
    $('#app')?.toggleAttribute('data-scrolled', el.scrollTop > 4);
    homeFade(); moveTabInd();
    if (!reduced) {
      const wrap = el.querySelector(':scope > .wrap') || el.firstElementChild;
      const from0 = tabDir ? `translateX(${tabDir * 24}px)` : 'translateY(8px)';
      if (!(first.current && scr === 'games') && !S.vt) wrap?.animate([{ opacity: 0, transform: from0 }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
      reveal(el);
    }
    first.current = false;
  }, [s.nav, s.ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const tab = scr === 'game' ? 'games' : scr;
  const goHome = () => S.screen === 'games' ? $('#s-games').scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) : go('games', { top: true });
  const onTab = t => {
    if (t === tab && !(t === 'games' && s.homeTop)) {
      if (S.screen === 'game') return go('games');
      return $('#s-' + S.screen).scrollTo({ top: S.screen === 'games' ? heroH() : 0, behavior: reduced ? 'auto' : 'smooth' });
    }
    if (t === 'games' && S.screen === 'games') return $('#s-games').scrollTo({ top: heroH(), behavior: reduced ? 'auto' : 'smooth' });
    openTab(t);
  };
  const body = (name, El, kind) => scr !== name ? null : s.error ? <EmptyState title="Couldn't load the stats" text="Check your connection. The site tries again as soon as you're back online."><p className="foot">{s.error}</p></EmptyState> : s.ready ? <El /> : <Skeleton kind={kind} />;

  return (
    <div id="app">
      <header className="appbar pad-x" id="appbar" hidden={scr === 'setup' || scr === 'entry'}>
        <div className="wordmark home-link" id="go-home" role="link" tabIndex={0} aria-label="Brickhampton home" onClick={goHome}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } }}>Brickhampton</div>
        <nav className="tabs" aria-label="Main">
          {[['games', 'Games'], ['stats', 'Stats'], ['player', 'Player']].map(([k, l]) => (
            <button key={k} data-tab={k} aria-label={l} aria-current={bodyScr !== 'home' && tab === k} onClick={() => onTab(k)}>{TAB_ICONS[k]}<span className="tl">{l}</span></button>))}
        </nav>
        <span className="grow" />
        <button className="admintag" id="admintag" hidden={!isAdmin()} onClick={() => go('settings')}><Shield /><span className="nl">Admin</span></button>
        <button className="gear" id="open-settings" aria-label="Settings" aria-current={scr === 'settings'} onClick={() => go('settings')}><Gear /></button>
        <button className="btn primary" id="new-game" aria-label="Record a game" disabled={!s.ready} onClick={recordGame}><Plus /><span className="nl">Record a game</span></button>
        <span className="tab-ind" aria-hidden="true" />
      </header>

      <main style={{ minHeight: 0, display: 'grid', gridRow: 2 }}>
        <section className="screen pad-x" id="s-games" hidden={scr !== 'games'}>
          {s.ready && <Home />}
          <div className="wrap games" id="games">{body('games', Games, 'games')}</div>
        </section>
        <Section id="game" show={scr === 'game'}><div className="wrap summary" id="summary">{body('game', Game, 'games')}</div></Section>
        <Section id="stats" show={scr === 'stats'}><div className="wrap stats" id="stats">{body('stats', Stats, 'stats')}</div></Section>
        <Section id="player" show={scr === 'player'}><div className="wrap player" id="player">{body('player', Player, 'player')}</div></Section>
        <Section id="settings" show={scr === 'settings'}><div className="wrap settings" id="settings">{body('settings', Settings, 'games')}</div></Section>
        <Section id="setup" show={scr === 'setup'}>{s.ready && scr === 'setup' ? <Setup /> : <div />}</Section>
        <section className="screen" id="s-entry" hidden={scr !== 'entry'} style={{ overflow: 'hidden' }}>{s.ready && scr === 'entry' && <Entry />}</section>
      </main>
      <Offline show={s.offline && scr !== 'setup' && scr !== 'entry'} />
      <SheetRoot />
    </div>
  );
}
