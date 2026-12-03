'use strict';

const assert = require('node:assert');
const { describe, it, afterEach } = require('node:test');
const { setTimeout: sleep } = require('node:timers/promises');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

describe('mouse', () => {
  let telegram;
  let app;

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  const bootWithChats = async (config) => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    const bob = await telegram.user({ firstName: 'Bob' });
    const cat = await telegram.user({ firstName: 'Cat' });
    telegram.message(cat, 'got the tickets');
    telegram.message(bob, 'lunch tomorrow?');
    telegram.message(ann, 'hey!');
    telegram.message(ann, 'see you at 5');
    app = await boot({ telegram, config });
    await app.waitForText('lunch tomorrow?');
  };

  const bootWithFolder = async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.folder('Friends', [ann]);
    app = await boot({ telegram });
    await app.waitForText('All chats');
  };

  it('opens the chat whose row is clicked', async () => {
    await bootWithChats();

    await app.click('Bob');

    await app.waitForFocused('lunch tomorrow?');
  });

  it('moves the keys to the message box when it is clicked', async () => {
    await bootWithChats();
    await app.openFirstChat({ selected: 'hey!' });

    await app.click('Type a message...');
    await app.type('on my way');

    await app.waitForFocused('on my way');
  });

  it('moves the keys to the chat list when its empty space is clicked', async () => {
    await bootWithChats();
    await app.openFirstChat({ selected: 'hey!' });

    await app.clickAt(2, 20);
    app.press('j');

    await app.waitFor(async () => /\bBob\b/.test(await app.selectedChat()));
  });

  it('moves the keys to the chat list when the number on its border is clicked', async () => {
    await bootWithChats();
    await app.openFirstChat({ selected: 'hey!' });

    const top = (await app.frame()).split('\n')[0];
    await app.clickAt(top.indexOf(' 1 ') + 1, 0);
    app.press('j');

    await app.waitFor(async () => /\bBob\b/.test(await app.selectedChat()));
  });

  it('moves the keys to the chat when a message in it is clicked', async () => {
    await bootWithChats();
    await app.openFirstChat({ selected: 'hey!' });
    app.press('TAB', { shift: true });
    await app.waitForText('L/H Resize');

    await app.click('hey!');
    app.press('j');

    await app.waitForFocused('see you at 5');
  });

  it('does nothing on a click with "mouse": false', async () => {
    await bootWithChats({ mouse: false });

    await app.click('Bob');

    assert.match(await app.selectedChat(), /\bAnn\b/);
    assert.ok((await app.frame()).includes('No chat open'));
  });

  // Each chat takes two rows, and the list has 21: the last one is left blank, with more chats
  // below it that the list doesn't show.
  it('opens nothing when the blank row under the last chat shown is clicked', async () => {
    telegram = await createTelegram();
    for (let i = 1; i <= 15; i++) {
      const user = await telegram.user({ firstName: `User${i}` });
      telegram.message(user, `hello ${i}`);
    }
    app = await boot({ telegram });
    await app.waitForText('hello 15');

    const lines = (await app.frame()).split('\n');
    const bottom = lines.findIndex((line) => line.startsWith('╰'));
    assert.match(lines[bottom - 1], /^│ +│/, 'the row above the list border is not blank');
    await app.clickAt(5, bottom - 1);

    assert.match(await app.selectedChat(), /User15/);
    assert.ok((await app.frame()).includes('No chat open'));
  });

  it('opens the folder picker when the folder name is clicked', async () => {
    await bootWithFolder();

    await app.click('All chats');

    await app.waitForText('Search folders…');
  });

  it('switches to the folder clicked in the picker', async () => {
    await bootWithFolder();

    app.press('f');
    await app.waitForText('Search folders…');
    await app.click('Friends');

    const after = await app.waitForFrame((current) => !current.includes('Search folders…'));
    assert.match(after.split('\n')[0], /Friends/);
  });
  describe('wheel', () => {
    it('is bound with no keymap warnings', async () => {
      await bootWithChats();

      assert.deepStrictEqual(
        app.logs.filter((line) => line.startsWith('keymap warning')),
        [],
      );
    });

    it('moves the chat list cursor', async () => {
      await bootWithChats();

      await app.scroll('Ann', 'down');

      await app.waitFor(async () => /\bBob\b/.test(await app.selectedChat()));
    });

    it('moves the chat list cursor while the keys stay in the chat', async () => {
      await bootWithChats();
      await app.openFirstChat({ selected: 'hey!' });

      await app.scroll('Bob', 'down');

      await app.waitFor(async () => /\bBob\b/.test(await app.selectedChat()));
      assert.strictEqual(await app.focused(), 'hey!');
    });

    it('moves the selected message', async () => {
      await bootWithChats();
      await app.openFirstChat({ selected: 'hey!' });

      await app.scroll('hey!', 'down');

      await app.waitForFocused('see you at 5');
    });

    it('leaves the view where it is while the cursor stays in it', async () => {
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 20; i++) telegram.message(ann, `message ${i}`);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'message 20' });
      const before = await app.frame();

      await app.scroll('│ message 20 │', 'up');

      await app.waitForFocused('message 19');
      assert.strictEqual(await app.frame(), before);
    });

    it('moves the cursor in the chat search, for Enter to open', async () => {
      await bootWithChats();
      app.press('/');

      await app.scroll('Search chats…', 'down');
      app.press('RETURN');

      await app.waitForFocused('lunch tomorrow?');
    });

    it('moves the cursor in a menu, for Enter to pick', async () => {
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'hey!');
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'hey!' });
      app.press('d');

      await app.scroll('Delete for me and Ann', 'down');
      app.press('RETURN');

      await app.waitFor(() => telegram.deleted(ann).length > 0);
      assert.deepStrictEqual(telegram.deleted(ann), [{ text: 'hey!', forEveryone: false }]);
    });

    // The first page holds the newest 30, so message 50 is on the next.
    it('loads older messages going up past the oldest loaded one', async () => {
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 100; i++) telegram.message(ann, `message ${i}`);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'message 100' });

      let current = null;
      for (let steps = 0; steps < 200 && current !== 'message 50'; steps++) {
        await app.scrollAt(40, 10, 'up');
        current = await app.focused();
        await sleep(10);
      }

      assert.strictEqual(current, 'message 50');
    });

    it('reads through a message taller than the chat before moving on', async () => {
      const tall = ['post', ...Array.from({ length: 40 }, (_, line) => `line ${line}`)].join('\n');
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, tall);
      telegram.message(ann, 'after');
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'after' });
      await app.scrollAt(32, 10, 'up');
      await app.waitForFocused(tall);

      await app.scrollAt(32, 10, 'down');

      assert.strictEqual(await app.focused(), tall);
      await app.waitForFrame((frame) => !frame.includes('│ post '));
      let current = tall;
      let steps = 1;
      for (; steps < 60 && current !== 'after'; steps++) {
        await app.scrollAt(32, 10, 'down');
        current = await app.focused();
      }
      assert.strictEqual(current, 'after');
      assert.ok(steps > 20, `moved on after ${steps} steps, before the end of the message`);
    });
  });
});
