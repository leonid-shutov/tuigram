// The forward goes out as soon as a chat is picked, and focus returns to the source chat, so
// several forwards can go in a row.
/** @type {Actions['forwardSelected']} */
() => {
  const messages = ui.chat.selection.filter(Message.isConfirmed);
  if (messages.length === 0) return;
  const dialogs = store.dialogs.all();
  ui.picker.open({
    title: ` ${Locale.t(keymap.commands.messages['messages.forward'].title)} `,
    placeholder: Locale.t('Forward to…'),
    pickHint: 'Forward',
    items: dialogs.map(Dialog.toPickerItem),
    /** @param {number} toChatId */
    onPick: async (toChatId) => {
      navigation.select('chat');
      const sent = await Result.fromPromise(messenger.forwardMessages(messages, toChatId));
      if (!sent.ok) {
        ui.errors.report(Locale.t('Could not forward the message.'), sent.error);
        return;
      }
      // The same path as a message from the stream: it dedupes against the update that follows,
      // and lands the bubble when the forward went into the chat that is open.
      for (const copy of sent.unwrap()) actions.receiveMessage(copy);
      store.chat.unmark(messages);
      const name = dialogs.find((dialog) => dialog.chatId === toChatId)?.name ?? 'chat';
      ui.chat.flashStatus(`forwarded to ${name}`);
    },
  });
  navigation.select('picker');
};
