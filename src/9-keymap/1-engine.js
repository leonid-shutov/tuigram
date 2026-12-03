const keys = Keymap.host.createDefaultOpenTuiKeymap(screen.renderer);

const CYRILLIC = 'йцукенгшщзхъфывапролджэячсмитьбюё';
// eslint-disable-next-line quotes -- the row it mirrors contains an apostrophe
const LATIN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";

const layout = new Map();
for (const [index, char] of [...CYRILLIC].entries()) {
  layout.set(char, { name: LATIN[index], shift: false });
  // Uppercase Cyrillic arrives as its own character with `shift: false`, so the stroke carries it.
  layout.set(char.toUpperCase(), { name: LATIN[index], shift: true });
}

keys.appendEventMatchResolver((event, ctx) => {
  const latin = layout.get(event.name);
  if (latin === undefined) return [];
  const stroke = {
    name: latin.name,
    ctrl: event.ctrl,
    shift: latin.shift || event.shift,
    meta: event.meta,
    super: event.super ?? false,
  };
  return [ctx.resolveKey(stroke)];
});

// The wheel, bound like a key (2-bindings.js). No terminal sends these: the wheel runs what they are
// bound to itself (10-subscriptions/mouse.js). Unregistered, each is skipped with a warning.
keys.registerToken({ name: 'wheelup', key: { name: 'wheelup' } });
keys.registerToken({ name: 'wheeldown', key: { name: 'wheeldown' } });

keys.on('warning', (event) => console.log(`keymap warning: ${event.code} ${event.message}`));
keys.on('error', (event) => ui.errors.report(Locale.t('Something went wrong.'), event.error));

keys;
