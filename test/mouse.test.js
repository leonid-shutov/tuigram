'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, afterEach } = require('node:test');
const { setTimeout: sleep } = require('node:timers/promises');
const { createTelegram } = require('./telegram.js');
const { boot, handed, shellCode } = require('./app.js');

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

  it('opens the second of two chats clicked quickly', async () => {
    await bootWithChats();

    await app.click('Bob');
    await app.click('Cat');

    await app.waitForFocused('got the tickets');
  });

  it('moves the keys to the message box when it is clicked', async () => {
    await bootWithChats();
    await app.openFirstChat({ selected: 'hey!' });

    await app.click('Type a message...');
    await app.type('on my way');

    await app.waitForFocused('on my way');
  });

  it('types where the message box is clicked, from another pane', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.read(ann);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'hey!' });
    app.press('3');
    await app.type('see you world');
    app.press('ESCAPE');
    await app.waitForFocused('hey!');

    await app.click('world');
    await app.type('at 5 ');
    app.press('RETURN');

    await app.waitFor(() => telegram.history(ann).at(-1)?.text === 'see you at 5 world');
  });

  it('types where the search query is clicked', async () => {
    await bootWithChats();
    app.press('/');
    await app.type('Bb');
    const lines = (await app.waitForFrame((frame) => frame.includes('Bb'))).split('\n');
    const y = lines.findIndex((line) => line.includes('Bb'));

    await app.clickAt(lines[y].indexOf('Bb') + 1, y);
    await app.type('o');

    await app.waitForFocused('Bob');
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
    await sleep(100);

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

  describe('messages', () => {
    // Read, so the newest message is the selected one.
    const bootWithMessages = async (...texts) => {
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      for (const text of texts) telegram.message(ann, text);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: texts.at(-1) });
      return ann;
    };

    it('selects the message clicked', async () => {
      await bootWithMessages('first one', 'second one');

      await app.click('first one');

      await app.waitForFocused('first one');
    });

    it('opens the message double-clicked', async () => {
      await bootWithMessages('https://example.com', 'after');

      await app.doubleClick('example.com');

      await app.waitFor(() => app.spawned.length > 0);
      assert.ok(handed(app.spawned[0]).includes('https://example.com/'));
    });

    it('opens a link with shell syntax in it as a link, without running any of it', async () => {
      await bootWithMessages('https://example.com/?a=1&calc', 'after');

      await app.doubleClick('example.com');

      await app.waitFor(() => app.spawned.length > 0);
      assert.ok(handed(app.spawned[0]).includes('https://example.com/?a=1&calc'));
      assert.ok(!shellCode(app.spawned[0]).includes('calc'), shellCode(app.spawned[0]));
    });

    it('opens it once on a third quick click', async () => {
      await bootWithMessages('https://example.com', 'after');

      await app.doubleClick('example.com');
      await app.click('example.com');

      await app.waitFor(() => app.spawned.length > 0);
      await sleep(100);
      assert.strictEqual(app.spawned.length, 1);
    });

    it('opens nothing on a single click', async () => {
      await bootWithMessages('https://example.com', 'after');

      await app.click('example.com');

      await app.waitForFocused('https://example.com');
      await sleep(500);
      assert.deepStrictEqual(app.spawned, []);
    });

    it('opens nothing on two slow clicks', async () => {
      await bootWithMessages('https://example.com', 'after');

      await app.click('example.com');
      await sleep(500);
      await app.click('example.com');

      await sleep(100);
      assert.deepStrictEqual(app.spawned, []);
    });

    it('shows the actions of the message right-clicked', async () => {
      await bootWithMessages('first one', 'second one');

      await app.rightClick('first one');
      await app.waitForText('Message actions');
      app.press('ESCAPE');

      await app.waitForFocused('first one');
    });

    it('picks the option clicked in a menu', async () => {
      const ann = await bootWithMessages('hey!');
      app.press('d');

      await app.click('Delete for me and Ann');

      await app.waitFor(() => telegram.deleted(ann).length > 0);
      assert.deepStrictEqual(telegram.deleted(ann), [{ text: 'hey!', forEveryone: true }]);
    });

    it('shows no mouse keys beside the actions', async () => {
      await bootWithMessages('https://example.com', 'after');

      await app.rightClick('example.com');

      const frame = await app.waitForFrame((current) => current.includes('Message actions'));
      assert.ok(!frame.includes('<'), frame);
    });

    // The option opens nothing itself: it's the message under it once the menu closes that the
    // second press lands on.
    it('opens nothing under a double-clicked option', async () => {
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 12; i++) telegram.message(ann, `https://m${i}.example`);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'https://m12.example' });
      await app.rightClick('m12.example');
      await app.waitForText('Message actions');

      await app.doubleClick('Reply to message');

      await app.waitForText('▎Ann');
      await sleep(100);
      assert.deepStrictEqual(app.spawned, []);
    });

    it('picks nothing in what a double-clicked option opens', async () => {
      telegram = await createTelegram();
      const users = [];
      for (const firstName of ['Bob', 'Cat', 'Dan', 'Eve']) {
        const user = await telegram.user({ firstName });
        telegram.message(user, `hi from ${firstName}`);
        users.push(user);
      }
      const ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'first one');
      telegram.message(ann, 'second one');
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'second one' });
      await app.rightClick('first one');
      await app.waitForText('Message actions');

      // The second press lands on a chat row of the picker that the first opens.
      await app.doubleClick('Forward message');

      await app.waitForText('Forward to…');
      await sleep(100);
      assert.ok((await app.frame()).includes('Forward to…'), 'the picker closed');
      for (const user of [ann, ...users]) assert.ok(!telegram.history(user).some(({ out }) => out), 'a message went');
    });
  });

  describe('pop-ups', () => {
    const bootInChat = async (...texts) => {
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      for (const text of texts) telegram.message(ann, text);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: texts.at(-1) });
    };

    // A home folder holding photos/cat.jpg; the message box holds "draft".
    const openFilePicker = async () => {
      await bootInChat('hey!');
      await fsp.mkdir(path.join(app.home, 'photos'));
      await fsp.writeFile(path.join(app.home, 'photos', 'cat.jpg'), '');
      app.press('3');
      await app.type('draft');
      app.press('o', { ctrl: true });
      await app.waitForText('photos/');
    };

    it('closes the chat search on a click outside it, and opens nothing behind it', async () => {
      await bootWithChats();
      app.press('/');
      const lines = (await app.waitForFrame((frame) => frame.includes('Search chats…'))).split('\n');
      const y = lines.findIndex((line) => line.slice(0, 15).includes('Bob'));

      await app.clickAt(lines[y].indexOf('Bob'), y);

      const after = await app.waitForFrame((frame) => !frame.includes('Search chats…'));
      assert.ok(after.includes('No chat open'));
      assert.match(await app.selectedChat(), /\bAnn\b/);
    });

    it('closes the actions menu on a click outside it, back to the message', async () => {
      await bootInChat('first one', 'second one');
      await app.rightClick('first one');
      await app.waitForText('Message actions');

      await app.clickAt(2, 20);

      await app.waitForFrame((frame) => !frame.includes('Message actions'));
      await app.waitForFocused('first one');
    });

    it('cancels the file picker on a click outside it, back to the message box', async () => {
      await openFilePicker();

      await app.clickAt(2, 20);

      await app.waitForFrame((frame) => !frame.includes('photos/'));
      await app.waitForFocused('draft');
    });

    it('opens a folder double-clicked in the file picker', async () => {
      await openFilePicker();

      await app.doubleClick('photos/');

      await app.waitForText('cat.jpg');
    });

    // A click doesn't re-centre the list, which would move another folder under the second press.
    it('opens a folder double-clicked low in a long file picker', async () => {
      await bootInChat('hey!');
      for (let i = 10; i < 40; i++) {
        await fsp.mkdir(path.join(app.home, `f${i}`));
        await fsp.writeFile(path.join(app.home, `f${i}`, `inside-f${i}`), '');
      }
      app.press('3');
      app.press('o', { ctrl: true });
      const lines = (await app.waitForFrame((frame) => frame.includes('f10/'))).split('\n');
      const lowest = lines.flatMap((line) => line.match(/│(f\d\d)\/ /)?.[1] ?? []).at(-1);

      await app.doubleClick(`${lowest}/`);

      await app.waitForText(`inside-${lowest}`);
    });

    it('selects an entry clicked in the file picker, for Enter to open', async () => {
      await openFilePicker();

      await app.click('photos/');
      await sleep(100);
      assert.ok(!(await app.frame()).includes('cat.jpg'), 'a single click opened it');
      app.press('RETURN');

      await app.waitForText('cat.jpg');
    });
  });

  describe('copy on select', () => {
    // The cell `text` starts at inside a message bubble, not in the chat list's preview of it.
    const inBubble = async (text) => {
      const lines = (await app.waitForFrame((frame) => frame.includes(`│ ${text}`))).split('\n');
      const y = lines.findIndex((line) => line.includes(`│ ${text}`));
      return { x: lines[y].indexOf(`│ ${text}`) + 2, y };
    };

    const bootWithTwo = async () => {
      telegram = await createTelegram();
      const ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'first one is here');
      telegram.message(ann, 'second one');
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'second one' });
    };

    it('copies the text dragged across messages', async () => {
      await bootWithTwo();
      const from = await inBubble('first one is here');
      const to = await inBubble('second one');

      await app.drag(from.x + 'first '.length, from.y, to.x + 'second one'.length, to.y);

      await app.waitFor(() => app.copied.length > 0);
      assert.deepStrictEqual(app.copied, ['one is here\nsecond one']);
    });

    it('copies nothing on a click or a double-click', async () => {
      await bootWithTwo();

      await app.click('first one is here');
      await app.doubleClick('first one is here');

      await app.waitForFocused('first one is here');
      await sleep(100);
      assert.deepStrictEqual(app.copied, []);
    });

    it('copies nothing when a drag selects nothing', async () => {
      await bootWithTwo();
      const { x, y } = await inBubble('first one is here');

      // From the first letter out onto the bubble's border.
      await app.drag(x, y, x - 2, y);

      await sleep(100);
      assert.deepStrictEqual(app.copied, []);
    });

    it('copies the text dragged across in the message box', async () => {
      await bootWithChats();
      await app.openFirstChat({ selected: 'hey!' });
      app.press('3');
      await app.type('meet you at the station');
      const { x, y } = await app
        .waitForFrame((frame) => frame.includes('meet you'))
        .then((frame) => {
          const lines = frame.split('\n');
          const row = lines.findIndex((line) => line.includes('meet you'));
          return { x: lines[row].indexOf('meet you'), y: row };
        });

      // The cell let go on is selected too: the drag ends on the "t".
      await app.drag(x + 'meet '.length, y, x + 'meet you a'.length, y);

      await app.waitFor(() => app.copied.length > 0);
      assert.deepStrictEqual(app.copied, ['you at']);
    });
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
