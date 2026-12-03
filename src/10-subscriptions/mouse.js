// What a click or a wheel step does by default, to the section it lands in. Every mouse event
// bubbles up to the root last, and a handler that acts on one instead, opening a chat say, calls
// `preventDefault`.
const { root } = screen.renderer;

// A click focuses the section.
root.onMouseDown = (event) => {
  if (event.button === tui.MouseButton.LEFT && !event.defaultPrevented) navigation.selectContaining(event.target);
};

// The commands the wheel is bound to (2-bindings.js), in binding order. A step runs the first that
// is active in the section under the pointer, focused or not, and doesn't reject, as a key runs its
// bindings. A key would also rank them by layer, but a section's wheel bindings all share one group.
/** @param {string} key */
const boundTo = (key) =>
  Object.values(keymap.bindings)
    .flat()
    .flatMap(({ key: bound, cmd }) => (bound === key && typeof cmd === 'string' ? [cmd] : []));
const wheel = { up: boundTo('<wheelup>'), down: boundTo('<wheeldown>') };

root.onMouseScroll = (event) => {
  const direction = event.scroll?.direction;
  if (direction !== 'up' && direction !== 'down') return;
  for (const command of wheel[direction]) {
    if (keymap.engine.dispatchCommand(command, { focused: event.target }).ok) return;
  }
};

// A throw in a mouse handler: opentui catches it, and only prints it to its own console otherwise.
screen.renderer.on('handler:error', ({ error }) => ui.errors.report(Locale.t('Something went wrong.'), error));
