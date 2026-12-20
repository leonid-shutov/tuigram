// A frame draws only the cells that changed since the last one, so whatever else wrote to the
// terminal stays on screen until a full repaint. opentui has none to ask for but its own resume's,
// which goes through this private flag; suspending to get it would flash the shell, and a test
// renderer can't suspend at all.
/** @type {ScreenModule['repaint']} */
() => {
  // eslint-disable-next-line no-extra-parens -- JSDoc type-assertion cast, not redundant
  /** @type {any} */ (screen.renderer).forceFullRepaintRequested = true;
  screen.renderer.requestRender();
};
