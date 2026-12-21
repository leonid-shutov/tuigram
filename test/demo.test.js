'use strict';

// The README GIF's scene (demo/scene.js), played here with the keys demo/record.js presses in
// kitty: so the demo keeps working as the app and the fake change.

const assert = require('node:assert');
const { describe, it, afterEach } = require('node:test');
const { createAccount } = require('../demo/account.js');
const scene = require('../demo/scene.js');
const { boot } = require('./app.js');

const NOTIFIER = { darwin: 'osascript', win32: 'powershell' }[process.platform] ?? 'notify-send';

// kitty's key names, as the recorder sends them, to the test terminal's.
const press = (app, name) => {
  const [key, ...modifiers] = name.split('+').toReversed();
  app.press(key === 'enter' ? 'RETURN' : key, Object.fromEntries(modifiers.map((modifier) => [modifier, true])));
};

describe('the demo', () => {
  let app;

  afterEach(async () => {
    await app?.stop();
  });

  it('plays its scene', async () => {
    const account = await createAccount({ withhold: scene.withhold });
    const next = scene.play({ ...account, pace: 0.1 });
    app = await boot({ telegram: account.telegram, width: 160, height: 48, config: { receipt: 'tick' } });
    await app.waitForText('Dev Team');

    for (const step of [...scene.SETUP, ...scene.SCENE]) {
      if (step.key !== undefined) press(app, step.key);
      if (step.type !== undefined) app.type(step.type);
      if (step.cue) next();
      if (step.shows !== undefined) await app.waitForText(step.shows);
    }

    // The account's line went to Family, and Dad answered it.
    const family = account.telegram.history(account.chats.get(scene.CHAT));
    assert.deepStrictEqual(
      family.slice(-2).map(({ out }) => out),
      [true, false],
    );
    assert.ok(app.spawned.filter(({ cmd }) => cmd === NOTIFIER).length >= 3);
    assert.deepStrictEqual(account.telegram.unanswered, []);
  });
});
