/* ============================================================
   KEEP SCROLL — re-render in place without losing the user's spot.

   The app has one recurring annoyance: a screen rebuilds its whole
   innerHTML on every tap (pick a colour, flip a switch, change a
   number). The element that actually scrolls is thrown away and built
   fresh, so the view snaps back to the top mid-change.

   Wrap the rebuild in redraw(): it reads where things were scrolled
   just before, runs the rebuild, then puts the scroll back — the page
   window, and an inner scroller named by `scrollSel` when the thing
   that scrolls lives inside `root` (e.g. a settings sheet's card).

   A caller that genuinely WANTS the top after a real navigation still
   calls scrollTo(0, 0) right after its draw(); that runs last and wins.
   ============================================================ */

export function redraw(root, build, scrollSel) {
  const winX = window.scrollX, winY = window.scrollY;
  const before = scrollSel && root ? root.querySelector(scrollSel) : null;
  const top = before ? before.scrollTop : 0;
  const left = before ? before.scrollLeft : 0;

  build();

  if (scrollSel && root && (top || left)) {
    const after = root.querySelector(scrollSel);
    if (after) { after.scrollTop = top; after.scrollLeft = left; }
  }
  if (winX || winY) window.scrollTo(winX, winY);
}
