/** @type {Actions['landPage']} */
(place, page) => {
  // the page is newest-first; the store takes it oldest-first
  const landed = store.chat.prepend(place, page.toReversed()) ?? [];
  for (const message of landed) actions.loadThumb(message);
  actions.loadReplies(landed);
};
