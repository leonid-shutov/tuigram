/** @type {Actions['closeChat']} */
() => {
  if (store.chat.place === null) return;
  navigation.select('dialogs');
  ui.messagePrompt.swap(null);
  ui.chat.close();
  store.chat.close();
  actions.repaintHints();
};
