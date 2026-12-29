// Telegram finds them a page at a time, newest first; the one picked is shown in the chat, among
// the messages around it.
/** @type {Actions['searchMessages']} */
() => {
  const place = store.chat.place;
  if (place === null || place.kind === 'stream') return false;
  const limit = config.history.pageSize;
  ui.picker.open({
    title: ` ${Locale.t(keymap.commands.chat['chat.search'].title)} `,
    placeholder: Locale.t('Search messages…'),
    pickHint: 'Show',
    find: {
      key: Place.key(place),
      /** @param {string} query @param {number | null} below */
      fetch: async (query, below) => {
        const searched = await Result.fromPromise(messenger.searchMessages(place, query, { limit, below }));
        if (!searched.ok) {
          ui.errors.report(Locale.t('Could not search the messages.'), searched.error);
          return null;
        }
        const { messages, count } = searched.unwrap();
        const last = messages.at(-1);
        return {
          items: messages.map((message) => Message.toPickerItem(message, query)),
          count,
          next: last === undefined || messages.length < limit ? null : last.id,
        };
      },
    },
    /** @param {number} id */
    onPick: (id) => {
      navigation.select('chat');
      void actions.goToMessage(place, id);
    },
  });
  navigation.select('picker');
  return true;
};
