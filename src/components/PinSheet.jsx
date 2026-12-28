import { useEffect, useRef, useState } from 'react';
import { unlock, warmUp } from '../lib/admin.js';
import { openSheet, closeSheet } from './Sheet.jsx';
import { openRecord } from '../lib/record.js';
import { X } from './icons.jsx';
import { sfx } from '../lib/sfx.js';

const until = t => new Date(t).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });

// Four-digit keypad. The database checks the PIN and locks for 15 minutes after three wrong tries.
export function PinSheet({ onDone, why = 'Unlocks Admin mode on this device.' }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState(why);
  const [busy, setBusy] = useState(false);
  const dots = useRef(null), panel = useRef(null);
  // The digits and the busy flag also live in refs, so two very quick taps never work from an old copy.
  const typed = useRef(''), checking = useRef(false), touched = useRef(null);
  const show = c => { typed.current = c; setCode(c); };
  useEffect(() => { panel.current?.closest('.panel')?.focus(); warmUp(); }, []);
  const shake = () => { const d = dots.current; d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); };
  const press = async k => {
    if (checking.current) return;
    const now = typed.current, next = k === 'del' ? now.slice(0, -1) : now + k;
    show(next);
    if (next.length !== 4) return;
    checking.current = true; setBusy(true);
    const r = await unlock(next);
    checking.current = false; setBusy(false);
    if (r.ok) { sfx('pinOk'); closeSheet(true); onDone?.(); return; }
    sfx('pinBad'); show(''); shake();
    setMsg(r.reason === 'locked' ? `Too many wrong tries. Try again after ${until(r.until)}.`
      : r.reason === 'wrong' ? `Wrong PIN. ${r.left} ${r.left === 1 ? 'try' : 'tries'} left before it locks for 15 minutes.`
        : r.reason === 'no_pin' ? 'No PIN has been set yet. Set one in the Supabase SQL editor first.'
          : 'Couldn\'t reach the database. Check your connection and try again.');
  };
  // A digit counts as soon as the finger lands. Waiting for the click (finger up) feels slow, and a phone sends no
  // click at all when two thumbs overlap. Clicks without a touch (Enter, VoiceOver) still work.
  const down = (e, k) => { if (e.button) return; touched.current = k; press(k); };
  const click = k => { const done = touched.current === k; touched.current = null; if (!done) press(k); };
  useEffect(() => {
    const key = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  return <>
    <button className="xbtn" id="pin-x" type="button" aria-label="Close" onClick={closeSheet}><X /></button>
    <div className="pin" ref={panel}><h2>Enter PIN</h2><p className="sheet-sub" id="pin-msg" aria-live="polite">{msg}</p>
      <div className="dots" id="dots" ref={dots} data-busy={busy || undefined}>{[0, 1, 2, 3].map(i => <i key={i} className={i < code.length ? 'on' : undefined} />)}</div>
      <div className="pad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) => !k ? <span key={i} />
        : <button key={k} type="button" data-k={k} aria-label={k === 'del' ? 'Delete digit' : undefined} onPointerDown={e => down(e, k)} onClick={() => click(k)}>{k === 'del' ? '⌫' : k}</button>)}</div></div>
  </>;
}

// Recording a game needs Admin mode, so the PIN is asked for first if it's locked.
export const recordGame = () => openRecord(retry => openSheet(<PinSheet why="Recording a game needs Admin mode." onDone={retry} />));
