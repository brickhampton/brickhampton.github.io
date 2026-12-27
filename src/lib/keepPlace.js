// Going from one player to the next, or one game to the next, keeps the same section in the same spot on screen.
// Pages differ in height above any given point (an extra line of badges, a game with no season to compare with), so the
// scroll position alone isn't enough: the section being read is noted before the change and lined up again after it.
const secs = root => [...root.querySelectorAll('[data-sec]')];
const topOf = (el, root) => el.getBoundingClientRect().top - root.getBoundingClientRect().top;

let last = null;

// What's being read: the last section to start above a line 40% of the way down the screen. None yet means the header is.
export function notePlace(root) {
  // Paging on without scrolling in between aims for the same spot as before, so a short page that couldn't
  // scroll far enough doesn't shift the pages after it.
  if (last && last.root === root && Math.abs(root.scrollTop - last.at) < 2) return last.place;
  const y = root.scrollTop, list = secs(root);
  let i = -1;
  if (y > 4) list.forEach((el, j) => { if (topOf(el, root) <= root.clientHeight * .4) i = j; });
  // The sections before it are kept too, nearest first, in case the next page doesn't have this one.
  return { y, marks: list.slice(0, i + 1).reverse().map(el => ({ key: el.dataset.sec, top: topOf(el, root) })) };
}

export function holdPlace(root, place) {
  const list = secs(root);
  let y = place.y;
  for (const m of place.marks) {
    const el = list.find(x => x.dataset.sec === m.key);
    if (el) { y = root.scrollTop + topOf(el, root) - m.top; break; }
  }
  root.scrollTop = Math.max(0, y);
  last = { root, place, at: root.scrollTop };
}

// The new page dissolves in finished: its boxes, bars and badges don't play their entrances again.
const ENTRANCES = new Set(['tileIn', 'grow', 'sheen']);
export function settle(root) {
  root.getAnimations?.({ subtree: true }).forEach(a => { if (ENTRANCES.has(a.animationName) || a.transitionProperty) a.finish(); });
}
