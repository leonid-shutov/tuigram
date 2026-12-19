// Whether a chat is a user's never changes, so the dialog is read here but never waited on. There
// the typist is the partner and goes unnamed; in a group a typist is named from the open chat's
// messages, and stays nameless until one of theirs is cached.
/** @type {Actions['repaintPresence']} */
() => {
  const place = store.chat.place;
  if (place === null || place.kind !== 'chat') return void ui.chat.paintPresence(null, []);
  const chatId = place.chatId;
  const dialog = store.dialogs.find(chatId);
  const isUser = dialog !== null && dialog.isUser;
  const messages = store.chat.messagesOf(place);
  /** @param {number} userId */
  const nameOf = (userId) => {
    if (isUser) return null;
    const last = messages.findLast(({ sender }) => sender.id === userId);
    return last === undefined ? null : last.sender.displayName;
  };
  const typists = store.peers.typingIn(chatId).map(({ userId, status }) => ({ name: nameOf(userId), status }));
  return void ui.chat.paintPresence(isUser ? store.peers.presenceOf(chatId) : null, typists);
};
