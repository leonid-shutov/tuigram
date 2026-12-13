/** @type {Actions['repaintChatTitle']} */
() => {
  const { place } = store.chat;
  if (place === null) return;
  if (place.kind === 'stream') return void ui.chat.paintName(place, Stream.title(place.stream));
  const dialog = store.dialogs.find(place.chatId);
  if (dialog !== null) ui.chat.paintName(place, dialog.name);
};
