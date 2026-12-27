import { useEffect, useRef, useState } from 'react';
import { S, set } from '../lib/store.js';
import { sfx } from '../lib/sfx.js';

// A sheet over the page. openSheet takes any element; tapping outside the panel closes it.
export const openSheet = (node, opts = {}) => (sfx(S.sheet ? 'tap' : 'open'), set({ sheet: { node, wide: !!opts.wide, cls: opts.cls || '', key: (S.sheet?.key || 0) + 1 } }));
// closeSheet(true) closes without its own sound, for when a bigger one (Save game, PIN accepted) is already playing.
export const closeSheet = quiet => S.sheet && (quiet !== true && sfx('close'), set({ sheet: null }));

export const errText = e => e.locked ? 'Admin mode locked itself. Unlock it again to make changes.' : e.message;

// A sheet's Save button: runs the change, closes on success, shows the problem otherwise.
export function useSave() {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const run = async (fn, after) => { setBusy(true); setErr(''); try { const r = await fn(); closeSheet(); after?.(r); } catch (e) { setErr(errText(e)); setBusy(false); } };
  return { err, setErr, busy, run };
}

const phone = () => typeof matchMedia === 'function' && matchMedia('(max-width:600px)').matches;

export function SheetRoot() {
  const live = S.sheet;
  // A closed sheet stays on screen for its exit animation, then goes.
  const [shown, setShown] = useState(live);
  const [closing, setClosing] = useState(false);
  const panel = useRef(null), drag = useRef(null);
  useEffect(() => {
    if (live) { setShown(live); setClosing(false); return; }
    if (!shown) return;
    setClosing(true);
    const t = setTimeout(() => { setShown(null); setClosing(false); }, 270);
    return () => clearTimeout(t);
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!live) return;
    const esc = e => { if (e.key === 'Escape') closeSheet(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [live]);
  // iPhone: the sheet sits on the bottom edge and follows a downward drag; let go past a third of its height
  // (or with a quick flick) and it closes.
  const down = e => {
    const el = panel.current;
    if (!phone() || !el || el.scrollTop > 0 || e.target.closest('input, select, textarea, button, a, .tbl-wrap, .chips')) return;
    drag.current = { y: e.clientY, t: performance.now(), dy: 0, id: e.pointerId };
  };
  const move = e => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    d.dy = Math.max(0, e.clientY - d.y);
    if (d.dy > 4) { panel.current.style.transition = 'none'; panel.current.style.transform = `translateY(${d.dy}px)`; }
  };
  const up = () => {
    const d = drag.current; drag.current = null; if (!d) return;
    const el = panel.current, v = d.dy / Math.max(1, performance.now() - d.t);
    // Closing carries on from where the finger let go; otherwise the sheet springs back up.
    if (d.dy > el.offsetHeight / 3 || (d.dy > 30 && v > .5)) { el.style.setProperty('--dy', `${d.dy}px`); closeSheet(); return; }
    el.style.transition = ''; el.style.transform = '';
  };
  const sh = shown;
  return (
    <div id="sheet-root">
      {sh && (
        <div className={`sheet${closing ? ' closing' : ''}`} onClick={e => { if (e.target === e.currentTarget) closeSheet(); }}>
          <div className={`panel${sh.wide ? ' wide' : ''}${sh.cls ? ' ' + sh.cls : ''}`} role="dialog" aria-modal="true" ref={panel} key={sh.key}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <span className="grab" aria-hidden="true" />{sh.node}</div>
        </div>
      )}
    </div>
  );
}
