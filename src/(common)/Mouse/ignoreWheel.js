// opentui scrolls a scroll box, or a text taller than its box, under the wheel itself, and no
// `preventDefault` stops it. This drops the wheel from `renderable`'s own handling, so it reaches
// the section's commands alone (10-subscriptions/mouse.js); other mouse events are handled as before.
/** @param {import('@opentui/core').Renderable} renderable */
(renderable) => {
  /** @type {any} */
  const target = renderable;
  const onMouseEvent = target.onMouseEvent.bind(target);
  target.onMouseEvent = (/** @type {import('@opentui/core').MouseEvent} */ event) => {
    if (event.type !== 'scroll') onMouseEvent(event);
  };
};
