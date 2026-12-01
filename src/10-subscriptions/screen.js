screen.renderer.on('focus', actions.windowFocus);
screen.renderer.on('blur', actions.windowBlur);
screen.renderer.on('resize', actions.repaintHints);
// A click's default: focus the section it landed in. Every click bubbles up here last, and a
// handler that acts on it instead, opening a chat say, calls `preventDefault`.
screen.renderer.root.onMouseDown = (event) => {
  if (event.button === tui.MouseButton.LEFT && !event.defaultPrevented) navigation.selectContaining(event.target);
};
// A throw in a mouse handler: opentui catches it, and only prints it to its own console otherwise.
screen.renderer.on('handler:error', ({ error }) => ui.errors.report(Locale.t('Something went wrong.'), error));
OS.onWake(actions.restart);
