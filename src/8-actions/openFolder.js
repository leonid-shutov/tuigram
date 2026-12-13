/** @type {Actions['openFolder']} */
(folderId) => {
  store.folders.select(folderId);
  ui.dialogs.firstChat();
  if (store.chat.place !== null) ui.dialogs.select(store.chat.place);
  navigation.select('dialogs');
};
