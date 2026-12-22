// A pending message's key changes once the server confirms it, and its mark would go nowhere.
/** @type {Actions['toggleMark']} */
() => {
  const message = ui.chat.selectedMessage;
  if (!Message.isConfirmed(message)) return;
  store.chat.toggleMark(message);
};
