// The nearest pointable above the event's target points; one that finds nothing under the pointer
// isn't passed over for one further up.
/** @type {typeof Mouse.point} */
(event) => {
  for (let node = event.target; node !== null; node = node.parent) {
    const point = Mouse.pointables.get(node);
    if (point !== undefined) return point(event);
  }
  return null;
};
