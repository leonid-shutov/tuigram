/** @type {Actions['stepFolder']} */
(step) => {
  store.folders.step(step);
  // Back to the first chat of the new folder, unless what is open is listed in it.
  ui.dialogs.firstChat();
  if (store.chat.place !== null) ui.dialogs.select(store.chat.place);
};
