/** @type {Actions['dropMessages']} */
(chatId, ids) => {
  store.chat.remove(chatId, ids);

  const previewGone = ids.some((id) => store.dialogs.previews(chatId, id));
  if (previewGone) {
    // A cached chat is whole at its newest end, so its newest cached message is the chat's.
    const cached = store.chat.newest({ kind: 'chat', chatId });
    if (cached !== null) {
      store.dialogs.setLast(chatId, cached);
    } else {
      messenger
        .getLastMessage(chatId)
        .then((last) => store.dialogs.setLast(chatId, last))
        .catch((error) => Crash.soft(error));
    }
  }
};
