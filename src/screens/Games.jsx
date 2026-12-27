import { S, set } from '../lib/store.js';
import { allGames, emptyGames, seasonList, seasonName, teamPts, topPer, fmtDate, RES, P, numIn, f1, statPlayers, playerAgg, sumRows, pctTxt, perTxt } from '../lib/core.js';
import { go } from '../lib/nav.js';
import { Avatar } from '../components/Avatar.jsx';
import { ChevRight } from '../components/icons.jsx';
import { PerPill, SeasonPick, MoreBtn, EmptyState } from '../components/ui.jsx';

// Wins and losses count every game, including ones with no stats. Points a game only counts games with stats.
function SeasonRecord({ games, withStats }) {
  const w = games.filter(g => g.result === 'W').length, l = games.filter(g => g.result === 'L').length, d = games.filter(g => g.result === 'D').length;
  const avg = withStats.reduce((t, g) => t + teamPts(g), 0) / withStats.length;
  return <>
    {(w + l + d) ? <><span><b>{w}</b> win{w === 1 ? '' : 's'}</span><span><b>{l}</b> loss{l === 1 ? '' : 'es'}</span>{d ? <span><b>{d}</b> draw{d > 1 ? 's' : ''}</span> : null}</> : <span>Results not recorded</span>}
    {withStats.length ? <span><b>{f1(avg)}</b> points a game</span> : null}
  </>;
}

// Day and full month. On a phone the month drops under the day, so every row lines up the same way.
const DayMonth = ({ d }) => { const [day, month] = fmtDate(d, { day: 'numeric', month: 'long' }).split(' '); return <b><span className="dm">{day}</span> <span className="dm">{month}</span></b>; };

function GameRow({ g }) {
  if (!Object.keys(g.rows).length) return (
    <button className="grow-row nostats" disabled>
      <span className="d"><DayMonth d={g.date} /><span>Game {g.no}</span></span>
      <span className="o"><span className="opp">vs {g.opp}</span></span><span className="res"><span className={`badge ${g.result}`}>{g.result === 'U' ? 'Unknown' : RES[g.result]}</span></span>
      <span className="tp"><span className="ns">No stats recorded</span></span>
      <span className="pts num">–</span>
    </button>
  );
  const t = topPer(g);
  return (
    <button className="grow-row" data-g={g.id} onClick={() => go('game', { gameId: g.id })}>
      <span className="d"><DayMonth d={g.date} /><span>Game {g.no}</span></span>
      <span className="o"><span className="opp">vs {g.opp}</span>{g.live ? <span className="newtag">New</span> : null}</span>
      <span className="res"><span className={`badge ${g.result}`}>{g.result === 'U' ? 'Unknown' : RES[g.result]}</span></span>
      <span className="tp"><Avatar id={t.id} num={numIn(g, t.id)} /><span>{P(t.id).name}</span><PerPill v={t.s.per} /></span>
      <span className="pts num">{teamPts(g)}</span>
      <ChevRight />
    </button>
  );
}

// Desktop only: the empty right half of the list holds the season at a glance (record, form, points by game, leaders).
// All time shows every game's record, the last 16 results and the all-time leaders.
function SeasonPanel({ scope }) {
  const all = scope === 'ALL';
  const ordered = S.games.filter(g => all || g.season === scope).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.no - b.no);
  const stats = ordered.filter(g => Object.keys(g.rows).length);
  if (!ordered.length) return null;
  const w = ordered.filter(g => g.result === 'W').length, l = ordered.filter(g => g.result === 'L').length, d = ordered.filter(g => g.result === 'D').length;
  const recent = ordered.filter(g => g.result !== 'U').slice(-16);
  const team = stats.length ? sumRows(stats.flatMap(g => Object.values(g.rows))) : null;
  const pts = stats.map(g => ({ g, v: teamPts(g) })).slice(-16), top = Math.max(1, ...pts.map(x => x.v));
  const aggs = statPlayers().map(id => playerAgg(stats, id)).filter(Boolean);
  const minGP = Math.min(3, Math.max(0, ...aggs.map(a => a.gp))), qual = aggs.filter(a => a.gp >= minGP);
  const lead = [['per', 'PER', v => perTxt(v, true)], ['pts', 'Points', f1], ['reb', 'Rebounds', f1], ['ast', 'Assists', f1]].map(([k, label, fmt]) => {
    if (!qual.length) return null;
    const b = qual.reduce((x, y) => y.pg(k) > x.pg(k) ? y : x);
    return <button key={k} className="sp-lead" data-op={b.id}><Avatar id={b.id} /><span><b>{P(b.id).name}</b><i>{label}</i></span><em className={`num${k === 'per' ? ' pos' : ''}`}>{fmt(b.pg(k))}</em></button>;
  });
  return (
    <aside className="sp" aria-label={all ? 'All time at a glance' : `${scope} at a glance`}>
      <div className="sp-card">
        <div className="sp-k">{all ? 'All-time record' : `${scope} record`}</div>
        <div className="sp-rec num">{w}–{l}{d ? `–${d}` : ''}</div>
        {recent.length ? <div className="sp-form">{recent.map(g => <i key={g.id} className={g.result} title={`${g.season} Game ${g.no}: ${RES[g.result]}`} />)}</div> : null}
        {team ? <div className="sp-nums"><span><b className="num">{f1(team.pts / stats.length)}</b>Points a game</span><span><b className="num">{pctTxt(team.ts)}</b>True shooting</span><span><b className="num">{ordered.length}</b>Games</span></div> : null}
      </div>
      {pts.length > 1 ? <div className="sp-card"><div className="sp-k">{all ? 'Points, last 16 games' : 'Points by game'}</div>
        <div className="sp-cols">{pts.map(({ g, v }) => <i key={g.id} className={g.result} style={{ height: `${Math.max(4, v / top * 100)}%` }} title={`${g.season} Game ${g.no}: ${v} points`} />)}</div></div> : null}
      {lead.some(Boolean) ? <div className="sp-card"><div className="sp-k">{all ? 'All-time leaders' : 'Season leaders'}<span>a game</span></div>{lead}</div> : null}
    </aside>
  );
}

export function Games() {
  const games = allGames();
  const codes = seasonList().map(s => s.code);
  const shown = codes.filter(c => S.gSeason === 'ALL' || c === S.gSeason);
  const toggle = c => {
    const open = !S.gOpen?.[c]; set({ gOpen: { ...S.gOpen, [c]: open } });
    if (!open) requestAnimationFrame(() => document.querySelector(`#games [data-more="${c}"]`)?.closest('.season-block')?.scrollIntoView({ block: 'nearest' }));
  };
  return <>
    <div className="ghead"><div><h1 className="page">Games</h1></div><span className="grow" />
      <SeasonPick id="g-chips" value={S.gSeason} seasons={codes} onPick={v => set({ gSeason: v })} /></div>
    <div className="glist"><div className="glist-main">
    {shown.map(code => {
      const list = games.filter(g => g.season === code).slice().reverse();
      const rowsOf = [...list, ...emptyGames().filter(g => g.season === code)].sort((a, b) => b.no - a.no);
      if (!rowsOf.length) return null;
      const open = !!S.gOpen?.[code];
      // On All time, each season shows its latest 3 games until expanded. A single season shows everything.
      const visible = S.gSeason !== 'ALL' || open ? rowsOf : rowsOf.slice(0, 3);
      return (
        <div className="season-block" key={code}>
          <div className="season-h"><span className="code">{code}</span><span className="nm">{seasonName(code)}</span><span className="srec num"><SeasonRecord games={rowsOf} withStats={list} /></span></div>
          {visible.map(g => <GameRow key={g.id} g={g} />)}
          {S.gSeason === 'ALL' && rowsOf.length > 3 ? <MoreBtn data-more={code} open={open} n={rowsOf.length} noun="games" onClick={() => toggle(code)} /> : null}
        </div>
      );
    })}
    {shown.some(c => S.games.some(g => g.season === c)) ? null : <EmptyState title={`No ${S.gSeason} games yet`} text="Games show up here as soon as they are recorded." />}
    </div><SeasonPanel scope={S.gSeason} /></div>
  </>;
}
