// A comment in a group the account isn't in lands in its thread, on screen: the group has no row in
// the chat list, and what is read as it comes is no news.
/** @type {Actions['receiveComment']} */
(message) => {
  if (store.chat.isHeld(message)) return;
  store.chat.land(message);
  actions.loadThumb(message);
  actions.loadReplies([message]);
  actions.readOpenChat();
};
