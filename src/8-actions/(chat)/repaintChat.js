// The divider counts what Telegram counted when the chat came into view — the true total even when
// the oldest of them never loaded — or, once more have landed below it during the visit, those.
/** @type {Actions['repaintChat']} */
() => {
  const { place, openChatId, inboxUnread } = store.chat;
  const messages = place === null ? [] : store.chat.messagesOf(place);
  const dialog = openChatId === null ? null : store.dialogs.find(openChatId);
  const outboxUnreadFrom =
    dialog === null ? messages.length : Message.outboxUnreadFrom(messages, dialog.outboxReadUpTo);
  /** @type {ChatMarks} */
  const marks = { outboxUnreadFrom, inboxUnreadFrom: messages.length, inboxUnreadCount: 0 };
  if (inboxUnread !== null) {
    const { after, count } = inboxUnread;
    marks.inboxUnreadFrom = Message.inboxUnreadFrom(messages, after);
    marks.inboxUnreadCount = Math.max(count, Message.inboxUnreadCount(messages, after));
  }
  ui.chat.render(messages, marks, place);
};
