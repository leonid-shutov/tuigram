const { commands, bindings } = keymap;

/** @param {Commands} group */
const named = (group) =>
  Object.entries(group).map(([name, command]) => ({
    ...command,
    name,
    // Only `false` gets through, to reject the command. A promise is dropped, so an async throw
    // stays an unhandled rejection and crashes loudly.
    run: () => (command.run() === false ? false : undefined),
  }));

void keymap.engine.registerLayer({ commands: named(commands.app), bindings: bindings.global });

const hasNews = () => store.streams.available.includes('news');
void keymap.engine.registerLayer({ enabled: hasNews, commands: named(commands.news), bindings: bindings.news });
for (const target of [ui.dialogs.component, ui.chat.component]) {
  void keymap.engine.registerLayer({
    target,
    targetMode: 'focus-within',
    enabled: hasNews,
    commands: named(commands.news),
    bindings: bindings.newsPanes,
  });
}

void keymap.engine.registerLayer({
  target: ui.dialogs.component,
  targetMode: 'focus-within',
  commands: named(commands.dialogs),
  bindings: [...bindings.dialogs, ...bindings.panes],
});

void keymap.engine.registerLayer({
  target: ui.dialogs.component,
  targetMode: 'focus-within',
  enabled: () => store.folders.hasOthers,
  commands: named(commands.folders),
  bindings: bindings.folders,
});

void keymap.engine.registerLayer({
  target: ui.chat.component,
  targetMode: 'focus-within',
  commands: [...named(commands.chat), ...named(commands.messages)],
  bindings: [...bindings.chat, ...bindings.messages, ...bindings.panes],
});

// The commands on one message, while none is marked.
void keymap.engine.registerLayer({
  target: ui.chat.component,
  targetMode: 'focus-within',
  enabled: () => store.chat.marked.size === 0,
  commands: named(commands.message),
  bindings: bindings.message,
});

for (const target of [ui.dialogs.component, ui.chat.component]) {
  void keymap.engine.registerLayer({
    target,
    targetMode: 'focus-within',
    enabled: () => store.chat.place !== null,
    commands: named(commands.openChat),
    bindings: bindings.openChat,
  });
}

void keymap.engine.registerLayer({
  target: ui.messagePrompt.component,
  targetMode: 'focus-within',
  commands: named(commands.prompt),
  bindings: bindings.prompt,
});

void keymap.engine.registerLayer({
  target: ui.messagePrompt.component,
  targetMode: 'focus-within',
  enabled: () => config.promptJumps,
  bindings: bindings.promptJumps,
});

void keymap.engine.registerLayer({
  target: ui.picker.component,
  targetMode: 'focus-within',
  commands: named(commands.picker),
  bindings: bindings.picker,
});

void keymap.engine.registerLayer({
  target: ui.choice.component,
  targetMode: 'focus-within',
  commands: named(commands.choice),
  bindings: bindings.choice,
});

// A message's keys pick its action in the actions menu, and show beside it there, but its mouse
// keys don't: "Open" would list `<doubleclick>`.
const claimed = new Set([...bindings.choice.map(({ key }) => key), ...Mouse.TOKENS.map((token) => `<${token}>`)]);
void keymap.engine.registerLayer({
  target: ui.choice.component,
  targetMode: 'focus-within',
  commands: Object.keys({ ...commands.message, ...commands.messages }).map((name) => ({
    name,
    run: () => ui.choice.pickValue(name),
  })),
  bindings: [...bindings.message, ...bindings.messages].filter(({ key }) => !claimed.has(key)),
});

void keymap.engine.registerLayer({
  target: ui.viewer.component,
  targetMode: 'focus-within',
  commands: named(commands.viewer),
  bindings: bindings.viewer,
});

void keymap.engine.registerLayer({
  target: ui.filePicker.component,
  targetMode: 'focus-within',
  enabled: () => !ui.filePicker.filtering,
  commands: named(commands.filePicker),
  bindings: bindings.filePickerBrowse,
});

void keymap.engine.registerLayer({
  target: ui.filePicker.component,
  targetMode: 'focus-within',
  enabled: () => ui.filePicker.filtering,
  commands: named(commands.filePicker),
  bindings: bindings.filePickerFilter,
});
