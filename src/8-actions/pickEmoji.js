/** @type {Actions['pickEmoji']} */
() => {
  const place = ui.dialogs.selectedPlace;
  // A stream's glyph is its own.
  if (place === null || place.kind !== 'chat') return;
  const { chatId } = place;
  const current = config.emojis.get(chatId) ?? '';
  /** @param {string} glyph @param {string} name @param {string} value */
  const item = (glyph, name, value) => {
    const suffix = value === current ? ' · current' : '';
    return { name: `${glyph} ${name}${suffix}`, description: '', value };
  };
  ui.picker.open({
    title: ` ${Locale.t(keymap.commands.dialogs['dialogs.emoji'].title)} `,
    placeholder: Locale.t('Search emoji…'),
    pickHint: Locale.t('Set'),
    items: [
      item(Emoji.fromHash(chatId), 'default', ''),
      ...Emoji.catalog.map(({ glyph, name }) => item(glyph, name, glyph)),
    ],
    /** @param {string} value */
    onPick: (value) => {
      const saved = config.setEmoji(chatId, value === '' ? null : value);
      actions.repaintDialogs();
      actions.repaintChatTitle();
      navigation.select('dialogs');
      void saved.catch((error) => ui.errors.report(Locale.t('Could not save the chat emoji.'), error));
    },
  });
  navigation.select('picker');
};
