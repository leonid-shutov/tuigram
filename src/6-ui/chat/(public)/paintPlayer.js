/** @type {ChatSection['paintPlayer']} */
(key, text) => {
  const view = self.views.get(key);
  if (view === null || view.player === text) return;
  view.player = text;
  Bubble.paint(view);
};
