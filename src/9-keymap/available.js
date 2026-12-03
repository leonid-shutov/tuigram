/** @type {Record<SectionName, (keyof KeymapModule['commands'])[]>} */
const GROUPS = {
  dialogs: ['dialogs', 'folders', 'openChat'],
  chat: ['chat', 'message', 'openChat'],
  messagePrompt: ['prompt'],
  picker: ['picker'],
  choice: ['choice'],
  filePicker: ['filePicker'],
};

/** @param {import('@opentui/keymap').KeySequencePart} part */
const isWheel = ({ tokenName }) => tokenName === 'wheelup' || tokenName === 'wheeldown';

/** @type {KeymapModule['available']} */
(section) => {
  /** @type {(keyof KeymapModule['commands'])[]} */
  const groups = [...GROUPS[section], 'app'];
  const entries = groups.flatMap((group) => Object.entries(keymap.commands[group]));

  // `active` — not the `registered` of 4-labels.js — is what makes this focus-aware: it drops what
  // the focused layers cannot reach, and orders the rest by precedence. So the panes advertise `/`
  // for search while the message box, where the unmodified bindings are deliberately not installed,
  // advertises `ctrl+p`.
  const byCommand = keymap.engine.getCommandBindings({
    visibility: 'active',
    commands: entries.map(([name]) => name),
  });

  /** @type {AvailableCommand[]} */
  const available = [];
  for (const [name, command] of entries) {
    // The wheel isn't a key anyone types: it stays off the bar and out of the help.
    const bindings = (byCommand.get(name) ?? []).filter(({ sequence }) => !sequence.some(isWheel));
    if (bindings.length > 0) available.push({ name, command, bindings: [...bindings] });
  }
  return available;
};
