// SelectRenderable draws a whole row's name in one colour — nothing in its public API colours
// part of a row differently, not even per-row, let alone per-character. `paintMarker` works
// around that with a `renderAfter` hook: Select draws normally, then the hook repaints each
// visible row's `marker` — the start or end of its name, per `side` — in the colour `colorFor` picks.
// Nor does it handle the mouse, hence `onRowClick`.
//
// Both read private fields (`scrollOffset`, `maxVisibleItems`, `linesPerItem`) — checked against
// opentui 0.9.9. Both run `internals` on setup, so an upgrade that drops them crashes at startup
// instead of drawing markers or landing clicks on the wrong row.
/** @typedef {import('@opentui/core').SelectOption & { marker: string }} MarkerOption */

const REQUIRED = ['scrollOffset', 'maxVisibleItems', 'linesPerItem'];

/**
 * @param {import('@opentui/core').SelectRenderable} component
 * @param {string} caller
 * @returns {any}
 */
const internals = (component, caller) => {
  /** @type {any} */
  const select = component;
  const missing = REQUIRED.filter((key) => select[key] === undefined);
  if (missing.length > 0) {
    throw new Error(
      `Select.${caller}: opentui's SelectRenderable is missing ${missing.join(', ')} — ` +
        'check this against the installed opentui version.',
    );
  }
  return select;
};

Object.assign(Component(tui.SelectRenderable), {
  /**
   * @param {import('@opentui/core').SelectRenderable} component
   * @param {(option: MarkerOption) => import('@opentui/core').RGBA} colorFor
   * @param {'start' | 'end'} side
   */
  paintMarker: (component, colorFor, side) => {
    const select = internals(component, 'paintMarker');

    // An unbuffered hook draws in screen coordinates, which is where Select's own rows went.
    component.renderAfter = (buffer) => {
      const { scrollOffset, maxVisibleItems, linesPerItem } = select;
      /** @type {MarkerOption[]} */
      const visible = select.options.slice(scrollOffset, scrollOffset + maxVisibleItems);
      for (const [index, option] of visible.entries()) {
        const y = index * linesPerItem;
        if (option.marker === '' || y + linesPerItem - 1 >= component.height) continue;
        // Select starts text at x = 1, after the two-cell `▶ ` when it draws one.
        const indicator = component.showSelectionIndicator ? 2 : 0;
        const offset = side === 'start' ? 0 : Cells.width(option.name) - Cells.width(option.marker);
        const x = 1 + indicator + offset;
        buffer.drawText(option.marker, component.screenX + x, component.screenY + y, colorFor(option));
      }
    };
  },

  /**
   * @param {import('@opentui/core').SelectRenderable} component
   * @param {() => void} handler
   */
  onRowClick: (component, handler) => {
    const select = internals(component, 'onRowClick');
    component.onMouseDown = (event) => {
      if (event.button !== tui.MouseButton.LEFT) return;
      const { scrollOffset, maxVisibleItems, linesPerItem } = select;
      const row = Math.floor((event.y - component.screenY) / linesPerItem);
      // The rows under the last whole option are blank, with options below them not shown.
      if (row >= maxVisibleItems) return;
      const index = scrollOffset + row;
      if (index >= component.options.length) return;
      // Or opentui focuses the list after the click, taking focus from wherever `handler` moved it.
      event.preventDefault();
      component.setSelectedIndex(index);
      handler();
    };
  },
});
