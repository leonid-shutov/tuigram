// Appended to every section's own keys. The 1/2/3 pane jumps stay off the bar — keymap's `labels` step
// already prints them on the pane borders.
const TAIL = ['app.search', 'app.cycleNext', 'app.help'];

/** @type {KeymapModule['hints']} */
(section) => {
  const available = keymap.available(section);
  const byName = Arr.keyBy('name', available);
  const own = available.filter(({ name }) => !name.startsWith('app.'));
  const tail = TAIL.flatMap((name) => byName.get(name) ?? []);

  // Collected up front: a partner can be declared before its lead (`l` before `h`).
  const folded = new Set(
    available.flatMap(({ command }) => (command.pair && byName.has(command.pair.with) ? [command.pair.with] : [])),
  );

  /** @type {Hint[]} */
  const hints = [];
  for (const entry of [...own, ...tail]) {
    const { command } = entry;
    if (folded.has(entry.name) || command.hint === false) continue;
    const priority = command.priority ?? 'normal';
    const partner = command.pair && byName.get(command.pair.with);
    if (command.pair && partner) {
      hints.push({
        keys: `${Binding.keys(entry.bindings)}/${Binding.keys(partner.bindings)}`,
        label: Locale.t(command.pair.hint),
        priority,
      });
    } else {
      hints.push({
        keys: Binding.keys(entry.bindings),
        label: Locale.t(command.hint ?? command.title),
        priority,
      });
    }
  }
  return hints;
};
