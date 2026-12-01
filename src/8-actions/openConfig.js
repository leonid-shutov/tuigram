/** @type {(actual: unknown, expected: unknown) => void} */
const deepStrictEqual = (actual, expected) => node.assert.deepStrictEqual(actual, expected);

/** @type {Actions['openConfig']} */
async () => {
  const { settings, settingsSeed } = config.paths;
  const seeding = !node.fs.existsSync(settings);
  const target = seeding ? settingsSeed : settings;

  const seed = seeding ? config.schema.resolveDefaults() : null;
  if (seeding) Result.from(() => node.fs.writeFileSync(settingsSeed, `${JSON.stringify(seed, null, 2)}\n`));

  await screen.renderer.suspend();
  const ran = await Result.fromPromise(OS.edit(target));

  // Only promote the seed to the real file if the editor actually changed it — quitting
  // without saving (or resaving it untouched) leaves it discarded instead of silently
  // materializing that boot's defaults into config.json.
  if (ran.ok && seeding) {
    const read = Result.from(() => node.fs.readFileSync(settingsSeed, 'utf8'));
    let edited = false;
    if (read.ok) {
      const parsed = Result.from(() => JSON.parse(read.unwrap()));
      if (!parsed.ok) edited = true;
      else edited = !Result.from(() => deepStrictEqual(parsed.unwrap(), seed)).ok;
    }
    if (edited) Result.from(() => node.fs.renameSync(settingsSeed, settings));
    else Result.from(() => node.fs.unlinkSync(settingsSeed));
  }

  config.reload();
  actions.repaintDialogs();
  actions.repaintChatTitle();
  actions.repaintHints();
  await screen.renderer.resume();
  // Only now: the setter throws while suspended, and `resume` puts back the state from before.
  screen.renderer.useMouse = config.mouse;
  if (!ran.ok) ui.errors.report(Locale.t('Could not open the editor.'), ran.error);
};
