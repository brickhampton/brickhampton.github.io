import { useEffect, useRef, useState } from 'react';
import { S, set } from '../lib/store.js';
import { allGames, calc, sumRows, ratio, pctTxt, perTxt, tier, f1, fmtDate, RES, P, numIn, perfTags, teamFeat, hasPage } from '../lib/core.js';
import { go, backFromGame } from '../lib/nav.js';
import { drawGameTrend, GT_STATS, moreFor } from '../lib/charts.js';
import { Avatar } from '../components/Avatar.jsx';
import { BoxScore } from '../components/BoxScore.jsx';
import { Back, Fwd, BIC, Pencil, ShareIcon, VideoPlay, VideoOff } from '../components/icons.jsx';
import { VideoSheet } from '../components/VideoSheet.jsx';
import { isAdmin } from '../lib/admin.js';
import { openSheet } from '../components/Sheet.jsx';
import { EditGame, ShareSheet } from '../lazy.jsx';
import { PotgSection } from '../components/PotgSection.jsx';
import { Chart, StatChips } from '../components/ui.jsx';

export function ShootBar({ k, label, m, a, v }) {
  const tr = tier(k, v, a).replace('t-', '');
  return (
    <div className={`sbar${tr ? ' ' + tr : ''}`}><div className="h"><span>{label}</span><b className="num">{pctTxt(v)}</b></div>
      <div className="track"><div className="fill" style={{ width: `${v === null ? 0 : Math.min(100, v * 100)}%` }} /></div><span className="m num">{m}</span></div>
  );
}

function Leader({ rows, k, label, fmt = v => v, g, games }) {
  const best = rows.reduce((a, b) => b.s[k] > a.s[k] ? b : a);
  if (k !== 'per' && best.s[k] <= 0) return (
    <div className="lead-card none"><div className="ll">{label}</div><div className="lbot"><div className="lv num">0</div></div><div className="top"><div className="ln">Nobody</div></div></div>
  );
  return (
    <div className="lead-card" data-op={hasPage(best.id) ? best.id : undefined}>
      <div className="ll">{label}</div>
      <div className="lbot"><div className={`lv num${k === 'per' ? (best.s.per >= 0 ? ' pos' : ' neg') : ''}`}>{fmt(best.s[k])}</div>
        <div className="ltags">{perfTags(g, best.id, k, games).map(t => <span key={t.t} className={`mtag sm ${t.t}`} title={t.title}>{BIC[t.icon]}{t.label}</span>)}</div></div>
      <div className="top"><Avatar id={best.id} num={best.num} /><div className="ln">{P(best.id).name}</div></div>
    </div>
  );
}

// The arrow shows which way the number moved; the colour shows whether that's good (fewer turnovers is green).
function CmpTile({ label, val, base, lowerBetter, pctMode }) {
  const d = val - base, good = lowerBetter ? d < 0 : d > 0, flat = Math.abs(d) < (pctMode ? .0005 : .05);
  // TS% moves by a tenth of a point; the game's own TS% stays a whole number.
  const txt = pctMode ? (d >= 0 ? '+' : '−') + (Math.abs(d) * 100).toFixed(1) + '%' : (d >= 0 ? '+' : '−') + f1(Math.abs(d));
  return <div><span>{label}</span><b className="num">{pctMode ? pctTxt(val) : val}</b><em className={flat ? 'flat' : good ? 'up' : 'down'}>{flat ? 'same' : `${d > 0 ? '▲' : '▼'} ${txt}`}</em></div>;
}

// The game's YouTube recording. Greyed out when there isn't one. In Admin mode it opens the link editor.
function VideoBtn({ g }) {
  const admin = isAdmin();
  const edit = () => openSheet(<VideoSheet id={g.id} />);
  if (g.video && !admin) return <a className="vbtn" id="g-video" href={g.video} target="_blank" rel="noopener noreferrer" aria-label="Watch the game video" title="Watch the game video"><span>VOD</span><VideoPlay /></a>;
  if (g.video) return <button className="vbtn admin" id="g-video" onClick={edit} aria-label="Game video (edit link)" title="Game video"><span>VOD</span><VideoPlay /><i className="vpen"><Pencil width="9" height="9" /></i></button>;
  if (admin) return <button className="vbtn none admin" id="g-video" onClick={edit} aria-label="Add a video link" title="Add a video link"><span>VOD</span><VideoOff /><i className="vpen"><Pencil width="9" height="9" /></i></button>;
  return <span className="vbtn none" id="g-video" role="img" aria-label="No game video" title="No game video"><span>VOD</span><VideoOff /></span>;
}

// Once the score scrolls away, a slim bar keeps the game, a back arrow and Previous/Next in view (all screen sizes).
// The left and right arrow keys also step through games on a keyboard.
function GameBar({ g, pts, prev, next, heroRef }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const hero = heroRef.current, root = document.getElementById('s-game');
    if (!hero || !root || !window.IntersectionObserver) return;
    const io = new IntersectionObserver(([e]) => setOn(!e.isIntersecting && e.boundingClientRect.top < 0), { root, threshold: 0 });
    io.observe(hero);
    return () => io.disconnect();
  }, [heroRef]);
  useEffect(() => {
    const key = e => {
      if (S.screen !== 'game' || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.sheet') || e.target.closest?.('input, select, textarea, [contenteditable]')) return;
      const to = e.key === 'ArrowLeft' ? prev : e.key === 'ArrowRight' ? next : null;
      if (to) { e.preventDefault(); go('game', { gameId: to.id }); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [prev, next]);
  return (
    <div className="gbar-pin" aria-hidden={!on}><div className={`gbar${on ? ' on' : ''}`} inert={on ? undefined : ''}>
      <button className="gbar-back" aria-label="Back" title="Back" onClick={backFromGame}><Back /><span className="bk">Back</span></button>
      <b className="num">{pts}</b><span className="o">vs {g.opp}</span><span className="w">{g.season} G{g.no}</span><span className={`badge ${g.result}`}>{RES[g.result]}</span>
      <span className="grow" />
      <div className="pager">
        <button className="btn" aria-label="Previous game" disabled={!prev} onClick={() => prev && go('game', { gameId: prev.id })}><Back /></button>
        <i aria-hidden="true" />
        <button className="btn" aria-label="Next game" disabled={!next} onClick={() => next && go('game', { gameId: next.id })}><Fwd /></button>
      </div>
    </div></div>
  );
}

export function Game() {
  const heroRef = useRef(null);
  const games = allGames();
  let i = games.findIndex(g => g.id === S.gameId);
  if (i < 0) i = games.length - 1;
  const g = games[i], prev = games[i - 1], next = games[i + 1];
  const rows = Object.entries(g.rows).map(([id, c]) => ({ id, c, s: calc(c), num: numIn(g, id) }));
  const t = sumRows(rows.map(r => r.c));
  const seasonGames = games.filter(x => x.season === g.season && x.id !== g.id);
  const feat = teamFeat(g, games);
  let cmp = null;
  if (seasonGames.length) {
    const tots = seasonGames.map(x => sumRows(Object.values(x.rows)));
    const avg = k => tots.reduce((a, b) => a + b[k], 0) / tots.length;
    const tsAvg = tots.reduce((a, b) => a + (b.ts || 0), 0) / tots.length;
    cmp = (
      <div className="sec" data-sec="compare"><h3>Compared with season average</h3><p className="hint">Team totals this game against the other {seasonGames.length} game{seasonGames.length === 1 ? '' : 's'} in {g.season}</p>
        <div className="cmp">
          <CmpTile label="Points" val={t.pts} base={avg('pts')} /><CmpTile label="Rebounds" val={t.reb} base={avg('reb')} /><CmpTile label="Assists" val={t.ast} base={avg('ast')} />
          <CmpTile label="Steals" val={t.stl} base={avg('stl')} /><CmpTile label="Turnovers" val={t.to} base={avg('to')} lowerBetter /><CmpTile label="TS%" val={t.ts} base={tsAvg} pctMode />
        </div></div>
    );
  }
  const seasonList = games.filter(x => x.season === g.season);
  const more = Object.fromEntries(moreFor(seasonList));
  const stat = S.gtStat in GT_STATS || S.gtStat in more ? S.gtStat : 'pts';
  return <>
    <div className="gnav game-nav">
      <button className="btn ghost" id="g-back" aria-label="Back" title="Back" onClick={backFromGame}><Back /><span className="bk">Back</span></button>
      {isAdmin() && <button className="btn admin-edit" id="g-edit" onClick={() => openSheet(<EditGame id={g.id} />, { wide: true })}><Pencil width="16" height="16" />Edit game</button>}
      <span className="grow" />
      <div className="pager">
        <button className="btn" id="g-prev" aria-label="Previous game" disabled={!prev} onClick={() => prev && go('game', { gameId: prev.id })}><Back /><span className="nl">Previous</span></button>
        <i aria-hidden="true" />
        <button className="btn" id="g-next" aria-label="Next game" disabled={!next} onClick={() => next && go('game', { gameId: next.id })}><span className="nl">Next</span><Fwd /></button>
      </div>
    </div>
    <GameBar g={g} pts={t.pts} prev={prev} next={next} heroRef={heroRef} />
    <div className="jersey" ref={heroRef}>
      <div><div className="team">Brickhampton</div><div className="ptsrow"><div className="big num">{t.pts}<small>points</small></div><span className={`badge ${g.result}`}>{RES[g.result]}</span><VideoBtn g={g} /></div></div>
      <div className="who"><span className="vs">vs {g.opp}</span><span className="when">{g.season}, Game {g.no}, {fmtDate(g.date)}{g.oppPts != null ? ` · Final score ${t.pts}–${g.oppPts}` : ''}</span></div>
      <div className="jres">{feat ? <span className={`tfeat ${feat[0]}`}>{BIC[feat[1]]}{feat[2]}</span> : null}</div>
    </div>
    {/* Player of the game, above Top performances. */}
    {rows.length ? <PotgSection key={g.id} g={g} games={games} /> : null}
    <div className="sec" data-sec="top"><h3>Top performances</h3><div className="leaders">
      <Leader rows={rows} g={g} games={games} k="per" label="Best PER" fmt={v => perTxt(v)} />
      <Leader rows={rows} g={g} games={games} k="pts" label="Most points" />
      <Leader rows={rows} g={g} games={games} k="reb" label="Most rebounds" />
      <Leader rows={rows} g={g} games={games} k="ast" label="Most assists" />
      <Leader rows={rows} g={g} games={games} k="stl" label="Most steals" />
      <Leader rows={rows} g={g} games={games} k="blk" label="Most blocks" />
    </div></div>
    {cmp}
    <div className="sec" data-sec="shooting"><h3>Team shooting</h3><div className="shoot">
      <ShootBar k="fg" label="FG" m={`${t.fgm} of ${t.fga}`} a={t.fga} v={ratio(t.fgm, t.fga)} />
      <ShootBar k="m2" label="2FG" m={`${t.m2} of ${t.a2}`} a={t.a2} v={ratio(t.m2, t.a2)} />
      <ShootBar k="m3" label="3FG" m={`${t.m3} of ${t.a3}`} a={t.a3} v={ratio(t.m3, t.a3)} />
      <ShootBar k="ft" label="FT" m={`${t.ftm} of ${t.fta}`} a={t.fta} v={ratio(t.ftm, t.fta)} />
      <ShootBar k="ts" label="TS%" m={`${t.tsa.toFixed(1)} TSA`} a={t.tsa} v={t.ts} />
    </div></div>
    <div className="sec" data-sec="box"><div className="sec-head"><h3>Box score</h3><button className="btn ghost share-btn" id="g-share" onClick={() => openSheet(<ShareSheet g={g} games={games} />, { cls: 'share-panel' })}><ShareIcon />Share</button></div><BoxScore rows={rows} /></div>
    <div className="sec" data-sec="trend"><h3>{g.season} game by game</h3>
      <div className="card" id="gtrend-card"><div className="ctrl"><StatChips id="gt-stat" main={GT_STATS} more={more} value={stat} onPick={k => set({ gtStat: k })} /></div>
        <Chart id="gtrend" draw={w => drawGameTrend(w, g, games, stat)} deps={[g, games, stat]} /></div></div>
  </>;
}
