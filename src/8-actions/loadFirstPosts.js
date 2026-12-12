/** @type {Actions['loadFirstPosts']} */
async (stream) => {
  const page = await messenger.getFeedPage();
  // the page is newest-first; the store takes it oldest-first
  const landed = store.chat.prependPosts(stream, page.toReversed());
  for (const post of landed) actions.loadThumb(post);
  actions.loadReplies(landed);
};
