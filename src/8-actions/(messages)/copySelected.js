/** @type {Actions['copySelected']} */
() => {
  const message = ui.chat.selectedMessage;
  if (message === null) return;
  if (message.text === '') return void ui.chat.flashStatus(Locale.t('no text'));
  actions.copy(message.text);
};
