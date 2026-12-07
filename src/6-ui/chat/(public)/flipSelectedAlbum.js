/** @type {ChatSection['flipSelectedAlbum']} */
(step) => {
  if (self.selectedMessageKey === null) return;
  const view = self.views.get(self.selectedMessageKey);
  if (view !== null) Bubble.flipAlbum(view, step);
};
