/** @type {Actions['closeChat']} */
() => {
  if (store.chat.place === null) return;
  navigation.select('dialogs');
  ui.messagePrompt.swap(store.chat.openChatId, null);
  ui.chat.close();
  store.chat.close();
  actions.repaintHints();
};
