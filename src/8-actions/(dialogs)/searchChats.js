/** @param {Dialog} dialog @returns {PickerItem<ListedPlace>} */
const toChatItem = (dialog) => ({ ...Dialog.toPickerItem(dialog), value: { kind: 'chat', chatId: dialog.chatId } });

/** @type {Actions['searchChats']} */
() => {
  ui.picker.open({
    title: ` ${Locale.t(keymap.commands.app['app.search'].title)} `,
    placeholder: Locale.t('Search chats…'),
    // The archive is a folder in the list, not a place apart: its chats are worth finding too.
    items: [
      ...store.streams.available.map(Stream.toPickerItem),
      ...[...store.dialogs.all(), ...store.dialogs.archived()].map(toChatItem),
    ],
    onPick: actions.openPlace,
  });
  navigation.select('picker');
};
