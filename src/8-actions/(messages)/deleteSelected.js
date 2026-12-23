// The choice dialog doubles as the confirmation: nothing goes until a choice is picked, and esc cancels.
// Many messages go in the scopes every one of them allows.
/** @type {Actions['deleteSelected']} */
() => {
  const messages = ui.chat.selection.filter(Message.isConfirmed);
  if (messages.length === 0) return;
  const [first] = messages;
  const deleteScopes = first.deleteScopes.filter((scope) =>
    messages.every((message) => message.deleteScopes.includes(scope)),
  );
  if (deleteScopes.length === 0) return void ui.chat.flashStatus(Locale.t('cannot delete this'));
  const preview = Message.preview(first) ?? '';
  const description = messages.length === 1 ? preview : Locale.plural('%d messages', messages.length);
  const isOneChat = messages.every((message) => message.chatId === first.chatId);
  const isPrivate = isOneChat && !first.isGroup && store.dialogs.find(first.chatId)?.isUser === true;
  /** @type {Record<DeleteScope, string>} */
  const names = {
    everyone: isPrivate ? Locale.t('Delete for me and %s', first.chatName) : Locale.t('Delete for everyone'),
    me: deleteScopes.length === 1 ? Locale.t('Delete') : Locale.t('Delete for me'),
  };
  ui.choice.open({
    title: ` ${Locale.t(keymap.commands.messages['messages.delete'].title)} `,
    message: description,
    pickHint: 'Delete',
    options: deleteScopes.map((scope) => ({ name: names[scope], value: scope })),
    /** @param {DeleteScope} scope */
    onPick: async (scope) => {
      navigation.select('chat');
      const deleted = await Result.fromPromise(messenger.deleteMessages(messages, scope));
      if (!deleted.ok) return void ui.errors.report(Locale.t('Could not delete the message.'), deleted.error);
      // mtcute does not dispatch the updates of our own delete, so the drop happens here: every part,
      // so a chat whose preview is an album's other picture refreshes it too.
      const byChat = Map.groupBy(messages, (message) => message.chatId);
      for (const [chatId, gone] of byChat) {
        const ids = gone.flatMap((message) => message.partIds);
        actions.dropMessages(chatId, ids);
      }
      ui.chat.flashStatus(Locale.t('deleted'));
    },
  });
  navigation.select('choice');
};
