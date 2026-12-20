/** @type {ChatSection['paintVoice']} */
(key, text) => {
  const view = self.views.get(key);
  if (view === null || view.voice === text) return;
  view.voice = text;
  Bubble.paint(view);
};
