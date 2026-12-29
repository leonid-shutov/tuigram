// Only the message asked for last is shown: one picked while a page is in flight moves on.
let latest = 0;

/** @type {Actions['goToMessage']} */
async (place, messageId) => {
  const timeline = store.chat.opened;
  if (timeline === null || !store.chat.isOpen(place)) return;
  const asked = ++latest;
  if (!store.chat.findNearest(place, messageId)?.partIds.includes(messageId)) {
    const page = await actions.fetchPage(place, { around: messageId }, 'Could not load the message.');
    // Left meanwhile, or another message asked for since.
    if (page === null || asked !== latest || store.chat.opened !== timeline) return;
    actions.loadDetails(store.chat.show(timeline, page));
  }
  // A message deleted since it was found leaves the cursor where it would have been.
  const target = store.chat.findNearest(place, messageId);
  if (target !== null) ui.chat.showMessage(Message.key(target));
};
