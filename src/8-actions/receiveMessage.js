// A message lands in its chat's timeline when that is cached, open or not; one held nowhere is only
// the chat list's, and the loads below pass over it.
/** @type {Actions['receiveMessage']} */
(message) => {
  // The stream re-delivers messages we already have cached: our own, racing `send`, or a gap replay.
  if (store.chat.isHeld(message)) return;
  store.dialogs.receive(message);
  // The message is what they were typing, as Telegram's own clients take it.
  if (message.sender.id !== null) store.peers.setTyping(message.chatId, message.sender.id, null);
  store.chat.land(message);
  actions.loadThumb(message);
  actions.loadReplies([message]);

  actions.readOpenChat();
  const isSeen = store.chat.isInOpened(message) && store.window.focused;
  if (
    !isSeen &&
    !message.sender.isSelf &&
    !store.dialogs.isMuted(message.chatId) &&
    !store.dialogs.isArchived(message.chatId)
  ) {
    actions.notify(message);
  }
};
