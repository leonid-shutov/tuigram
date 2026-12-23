'use strict';

const assert = require('node:assert');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

describe('jumping out of the message box', () => {
  let telegram;
  let ann;
  let app;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  const openWith = async (config) => {
    telegram = await createTelegram();
    ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'see you at 5');
    telegram.read(ann);
    app = await boot({ telegram, config });
    await app.openFirstChat({ selected: 'see you at 5' });
    app.press('3');
    await app.type('half');
    await app.waitForText('half');
  };

  const section = () => app.sandbox.navigation.selected;

  it('types 1 and 2 into the box by default', async () => {
    await openWith(null);

    app.press('1');
    app.press('2');

    await app.waitForText('half12');
    assert.strictEqual(section(), 'messagePrompt');
  });

  describe('with promptJumps', () => {
    it('jumps to the messages with 2, keeping the draft', async () => {
      await openWith({ promptJumps: true });

      app.press('2');

      await app.waitForFocused('see you at 5');
      assert.strictEqual(section(), 'chat');
      assert.ok((await app.frame()).includes('half'));
    });

    it('jumps to the chat list with 1', async () => {
      await openWith({ promptJumps: true });

      app.press('1');

      await app.waitFor(() => section() === 'dialogs');
    });

    it('types 1 and 2 with alt, and 3 as it is', async () => {
      await openWith({ promptJumps: true });

      app.press('1', { meta: true });
      app.press('2', { meta: true });
      app.press('3');
      app.press('RETURN');

      await app.waitFor(() => telegram.history(ann).at(-1)?.text === 'half123');
      assert.strictEqual(section(), 'messagePrompt');
    });
  });
});
