// Each thread's newest message Telegram has been told about. Nothing here tracks a thread's unread,
// so a thread is told once per newest message, as it comes into view and as more arrive.
/** @type {Map<string, number>} */
const toldUpTo = new Map();

// What is open, in a focused window, is read: whatever in it is unread gets marked read, here and on
// Telegram. A chat with nothing unread has nothing to tell Telegram.
/** @type {Actions['readOpenChat']} */
() => {
  const place = store.chat.place;
  if (place === null || place.kind === 'stream' || !store.window.focused) return;
  if (place.kind === 'thread') {
    const newest = store.chat.newest(place);
    const key = Place.key(place);
    if (newest === null || (toldUpTo.get(key) ?? 0) >= newest.id) return;
    toldUpTo.set(key, newest.id);
    return void messenger.readThread(place.chatId, place.threadId, newest.id).catch((error) => Crash.soft(error));
  }
  const dialog = store.dialogs.find(place.chatId);
  if (dialog === null || (!dialog.isUnread && dialog.unreadCount === 0)) return;
  store.dialogs.markRead(place.chatId);
  void messenger.readHistory(place.chatId).catch((error) => Crash.soft(error));
};
