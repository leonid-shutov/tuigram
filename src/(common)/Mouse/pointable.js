// A click moves `renderable`'s cursor to what's under the pointer before it runs what it's bound
// to: `point` moves it, and returns the item, or null for none (a blank row, say). Items are told
// apart by identity alone, so a list returns its option, not the option's index.
/** @type {typeof Mouse.pointable} */
(renderable, point) => {
  Mouse.pointables.set(renderable, point);
};
