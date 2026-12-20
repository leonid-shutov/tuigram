/** @type {['dialogs' | 'chat' | 'messagePrompt', string][]} */
const PANES = [
  ['dialogs', 'app.focusDialogs'],
  ['chat', 'app.focusChat'],
  ['messagePrompt', 'app.focusPrompt'],
];

const byCommand = keymap.engine.getCommandBindings({
  visibility: 'registered',
  commands: PANES.map(([, command]) => command),
});

for (const [section, command] of PANES) {
  const binding = Binding.plainest(byCommand.get(command) ?? []);
  if (binding === undefined) continue;
  ui[section].setLabel(` ${Keymap.extras.formatKeySequence(binding.sequence)} `);
}

ui.filePicker.setLabel(` ${Locale.t(keymap.commands.prompt['prompt.attach'].title)} `);
