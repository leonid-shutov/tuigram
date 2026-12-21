/** @type {Actions['openFolder']} */
(folderId) => {
  store.folders.select(folderId);
  ui.dialogs.firstChat();
  if (store.chat.base !== null) ui.dialogs.select(store.chat.base);
  navigation.select('dialogs');
};
