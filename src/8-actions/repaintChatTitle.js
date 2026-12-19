/** @type {Actions['repaintChatTitle']} */
() => {
  const place = store.chat.place;
  if (place === null) return;
  if (place.kind === 'stream') return void ui.chat.paintName(place, Stream.title(place.stream));
  if (place.kind === 'thread') {
    // The post is held under the comments, in the place they opened from.
    const post = store.chat.findConfirmed(place.post.chatId, place.post.id);
    const comments = Locale.t('Comments');
    return void ui.chat.paintName(place, post === null ? comments : `${comments} · ${post.chatName}`);
  }
  const dialog = store.dialogs.find(place.chatId);
  if (dialog !== null) ui.chat.paintName(place, dialog.name);
};
