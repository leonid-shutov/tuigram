/** @type {Record<Place['kind'], Locale.TextLabel>} */
const FAILURES = {
  chat: 'Could not load the chat.',
  stream: 'Could not load the news.',
  thread: 'Could not load the comments.',
};

/** @type {Actions['enter']} */
async (place, inboxUnread) => {
  ui.messagePrompt.swap(place);
  // A sound or video message plays only in the place it was started in.
  actions.stopPlaying();
  // Ahead of the store, so a cached place renders against a cleared selection.
  ui.chat.open();
  store.chat.open(place, inboxUnread);
  // Focus moved before the place was open, and Esc closes only an open one.
  actions.repaintHints();

  if (store.chat.needsFirstPage(place)) {
    const spinner = ui.chat.spin();
    const unread = inboxUnread === null ? 0 : inboxUnread.count;
    const loaded = await Result.fromPromise(actions.loadFirstPage(place, unread));
    spinner.stop();
    if (!loaded.ok) return void ui.errors.report(Locale.t(FAILURES[place.kind]), loaded.error);
  } else {
    for (const message of store.chat.messagesOf(place)) {
      if (Message.isConfirmed(message)) actions.loadThumb(message);
    }
  }
  // Left while its page was in flight: the page is cached, but the pane shows another place.
  if (!store.chat.isOpen(place)) return;
  ui.chat.resume();
  actions.readOpenChat();
};
