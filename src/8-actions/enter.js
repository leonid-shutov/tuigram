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

  const isFilled = await actions.fill(place, inboxUnread === null ? 0 : inboxUnread.count);
  if (!isFilled) return;
  // Left while its page was in flight: the page is cached, but the pane shows another place.
  if (!store.chat.isOpen(place)) return;
  // A message far back was asked for meanwhile: the cursor is on it.
  if (!store.chat.opened?.window.hasNewer) ui.chat.resume();
  actions.readOpenChat();
};
