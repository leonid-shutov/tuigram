/** @param {readonly ChatMessage[]} messages */
const keysOf = (messages) => messages.map(Message.key).join(' ');

// What applies to every message selected, of the commands bound: while any is marked, only those on
// the selection.
/** @type {Actions['showActions']} */
() => {
  const selection = ui.chat.selection;
  if (selection.length === 0) return;
  const { message, messages } = keymap.commands;
  const isMarking = store.chat.marked.size > 0;
  const applicable = Object.entries(isMarking ? messages : { ...message, ...messages }).filter(([, command]) =>
    selection.every((selected) => command.appliesTo(selected)),
  );
  if (applicable.length === 0) return void ui.chat.flashStatus(Locale.t('nothing to do'));
  const keys = keymap.engine.getCommandBindings({
    visibility: 'active',
    focused: ui.choice.list,
    commands: applicable.map(([name]) => name),
  });
  const picked = keysOf(selection);
  const preview = Message.preview(selection[0]) ?? '';
  ui.choice.open({
    title: ` ${Locale.t(keymap.commands.chat['chat.actions'].title)} `,
    message: isMarking ? Locale.plural('%d messages', selection.length) : preview,
    pickHint: 'Run',
    options: applicable.map(([name, { title }]) => ({
      name: Locale.t(title),
      value: name,
      keys: Binding.keys(keys.get(name) ?? []),
    })),
    /** @param {string} name */
    onPick: (name) => {
      navigation.select('chat');
      if (keysOf(ui.chat.selection) !== picked) return void ui.chat.flashStatus(Locale.t('message is gone'));
      Object.fromEntries(applicable)[name].run();
    },
  });
  navigation.select('choice');
};
