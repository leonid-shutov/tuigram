/** @type {Actions['showActions']} */
() => {
  const message = ui.chat.selectedMessage;
  if (message === null) return;
  const applicable = Object.entries(keymap.commands.message).filter(([, command]) => command.appliesTo(message));
  if (applicable.length === 0) return void ui.chat.flashStatus(Locale.t('nothing to do'));
  const keys = keymap.engine.getCommandBindings({
    visibility: 'active',
    focused: ui.choice.list,
    commands: applicable.map(([name]) => name),
  });
  ui.choice.open({
    title: ` ${Locale.t(keymap.commands.chat['chat.actions'].title)} `,
    message: Message.preview(message) ?? '',
    pickHint: Locale.t('Run'),
    options: applicable.map(([name, { title }]) => ({
      name: Locale.t(title),
      value: name,
      keys: Binding.keys(keys.get(name) ?? []),
    })),
    /** @param {string} name */
    onPick: (name) => {
      navigation.select('chat');
      const selected = ui.chat.selectedMessage;
      if (selected === null || Message.key(selected) !== Message.key(message)) {
        return void ui.chat.flashStatus(Locale.t('message is gone'));
      }
      keymap.commands.message[name].run();
    },
  });
  navigation.select('choice');
};
