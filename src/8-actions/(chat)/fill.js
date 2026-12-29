/** @type {Record<Place['kind'], Locale.TextLabel>} */
const FAILURES = {
  chat: 'Could not load the chat.',
  stream: 'Could not load the news.',
  thread: 'Could not load the comments.',
};

/** @type {Actions['fill']} */
async (place, unread) => {
  if (!store.chat.needsFirstPage(place)) {
    for (const message of store.chat.messagesOf(place)) if (Message.isConfirmed(message)) actions.loadThumb(message);
    return true;
  }
  const spinner = ui.chat.spin();
  const loaded = await Result.fromPromise(actions.loadFirstPage(place, unread));
  spinner.stop();
  if (!loaded.ok) ui.errors.report(Locale.t(FAILURES[place.kind]), loaded.error);
  return loaded.ok;
};
