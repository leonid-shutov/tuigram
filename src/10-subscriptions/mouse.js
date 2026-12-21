// The mouse is bound like keys (keymap.bindings): `<click>` next to `return`, `<wheeldown>` next to
// `j`. Every mouse event bubbles up to the root last, where it runs what it's bound to in the
// section under the pointer, focused or not; a handler that acts on one itself calls `preventDefault`.
const { root } = screen.renderer;

// A second click on the same item within this long is a double-click.
const DOUBLE_CLICK_MS = 400;

/** @type {Record<number, string>} */
const BUTTONS = { [tui.MouseButton.LEFT]: 'click', [tui.MouseButton.RIGHT]: 'rightclick' };

// Each mouse key's commands, in binding order.
const bound = new Map(
  Mouse.TOKENS.map((token) => [
    token,
    Object.values(keymap.bindings)
      .flat()
      .flatMap(({ key, cmd }) => (key === `<${token}>` && typeof cmd === 'string' ? [cmd] : [])),
  ]),
);

// Runs the first command bound to `token` that is active at `target` and doesn't reject, as a key
// runs its bindings, and says whether one ran. A key would also rank them by layer, but a section's
// mouse bindings all share one group.
/**
 * @param {string} token
 * @param {import('@opentui/core').Renderable | null} target
 */
const press = (token, target) =>
  (bound.get(token) ?? []).some((command) => keymap.engine.dispatchCommand(command, { focused: target }).ok);

/**
 * @param {import('@opentui/core').Renderable | null} node
 * @param {import('@opentui/core').Renderable} container
 */
const isWithin = (node, container) => {
  for (; node !== null; node = node.parent) if (node === container) return true;
  return false;
};

/** @type {{ x: number, y: number, at: number, item: unknown } | null} */
let lastClick = null;

// A click focuses the section, moves its cursor to what's under the pointer (Mouse.pointable) and
// runs what it's bound to there; a click on nothing in particular only focuses.
root.onMouseDown = (event) => {
  const button = BUTTONS[event.button];
  if (button === undefined || event.defaultPrevented) return;
  const { x, y } = event;
  const at = Date.now();
  const first = lastClick;
  lastClick = null;
  // A click outside the section with the keys runs what `<clickoutside>` is bound to there, a
  // pop-up's Escape, and goes no further: it closes the pop-up, and doesn't act behind it.
  const selected = ui[navigation.selected].component;
  if (!isWithin(event.target, selected) && press('clickoutside', selected)) return;
  navigation.selectContaining(event.target);
  // The second press of a double-click, told by place and time as a GUI does. The first may have
  // opened something under it since, the chat picker under "Forward message" say, and that isn't
  // clicked. It is a double-click only on the same item: the first may also have closed what it
  // hit, a menu say, and uncovered a message. It isn't kept, so a third click starts over.
  if (button === 'click' && first !== null && first.x === x && first.y === y && at - first.at < DOUBLE_CLICK_MS) {
    if (Mouse.point(event) === first.item) press('doubleclick', event.target);
    return;
  }
  const item = Mouse.point(event);
  if (item === null) return;
  if (button === 'click') lastClick = { x, y, at, item };
  press(button, event.target);
};

root.onMouseScroll = (event) => {
  const direction = event.scroll?.direction;
  if (direction === 'up' || direction === 'down') press(`wheel${direction}`, event.target);
};

// Text dragged across is copied as the drag ends, as a terminal copies its own selection. A click
// ends a selection too, and a double-click one of a word, but neither drags: neither copies.
screen.renderer.on('selection', (selection) => {
  const { anchor, focus } = selection;
  if (anchor.x === focus.x && anchor.y === focus.y) return;
  const text = selection.getSelectedText();
  if (text !== '') actions.copy(text);
});

// A throw in a mouse handler: opentui catches it, and only prints it to its own console otherwise.
screen.renderer.on('handler:error', ({ error }) => ui.errors.report(Locale.t('Something went wrong.'), error));
