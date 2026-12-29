// A child's offset from the top of the content, which is the space `scrollTop` lives in: padding,
// `gap` and `translateY` need no arithmetic on top. Read it only where layout is current — inside
// `afterLayout` — since a child added this tick has no box until the next frame lays it out.
/**
 * @param {import('@opentui/core').ScrollBoxRenderable} component
 * @param {import('@opentui/core').Renderable} child
 */
const topOf = (component, child) => child.screenY - component.content.screenY;

Object.assign(Component(tui.ScrollBoxRenderable), {
  // Whether any row of a child is in the viewport, as of the last layout.
  /**
   * @param {import('@opentui/core').ScrollBoxRenderable} component
   * @param {import('@opentui/core').Renderable} child
   */
  isInView: (component, child) => {
    const top = topOf(component, child);
    return top < component.scrollTop + component.viewport.height && top + child.height > component.scrollTop;
  },

  // Whether the view sits at the very end of the content, as of the last layout. With
  // `stickyScroll` that is the same as following it: a write to the end latches the view on, a
  // write anywhere else latches it off, and while latched on every layout puts it back at the end.
  /** @param {import('@opentui/core').ScrollBoxRenderable} component */
  isAtBottom: (component) => component.scrollTop >= component.scrollHeight - component.viewport.height,

  // Change the content without `anchor` appearing to move. `scrollTop` is absolute from the TOP of
  // the content, so content growing or shrinking above the viewport would shift the view; opentui's
  // `anchor` holds `anchor` at its place on screen instead, and is released once the frame that
  // lays out the change has run. Only `anchor`'s top is held: whatever `mutate` does to its own
  // height shows below it.
  /**
   * @param {import('@opentui/core').ScrollBoxRenderable} component
   * @param {import('@opentui/core').Renderable} anchor A descendant that `mutate` keeps.
   * @param {() => void} mutate
   */
  preserveScroll: (component, anchor, mutate) => {
    const release = component.anchor(anchor);
    mutate();
    component.afterLayout(release);
  },

  // Pin the view to the very bottom of the content, even right after an append: `scrollTo` applies
  // again after the next layout, so a just-added child is counted. Landing at the end also
  // re-engages `stickyScroll` after a manual scroll has latched it off.
  /** @param {import('@opentui/core').ScrollBoxRenderable} component */
  scrollToBottom: (component) => component.scrollTo(Infinity),

  // Bring a child fully into view. opentui's own `scrollChildIntoView` resolves to the NEAREST
  // edge, which has no answer for a child as tall as the viewport: the view freezes while the
  // cursor keeps moving. The rule here is three lines: a child that fills the viewport pins its
  // top — it owns the whole section and the rest is clipped — and anything smaller goes to
  // whichever edge it fell off. It runs after the next layout, so a child added this tick counts.
  /**
   * @param {import('@opentui/core').ScrollBoxRenderable} component
   * @param {import('@opentui/core').Renderable} child
   */
  reveal: (component, child) =>
    component.afterLayout(() => {
      if (child.isDestroyed) return;
      const top = topOf(component, child);
      const { height } = child;
      const viewport = component.viewport.height;
      if (height >= viewport || top < component.scrollTop) component.scrollTop = top;
      else if (top + height > component.scrollTop + viewport) component.scrollTop = top + height - viewport;
    }),

  // Where a message jumped to goes: with what came before and after it on screen. A write anywhere
  // but the end latches sticky scroll off, as `reveal` does.
  /**
   * @param {import('@opentui/core').ScrollBoxRenderable} component
   * @param {import('@opentui/core').Renderable} child
   */
  center: (component, child) =>
    component.afterLayout(() => {
      if (child.isDestroyed) return;
      const room = component.viewport.height - child.height;
      component.scrollTop = topOf(component, child) - Math.max(0, Math.floor(room / 2));
    }),
});
