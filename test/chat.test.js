'use strict';

const assert = require('node:assert');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { setTimeout: sleep } = require('node:timers/promises');
const { createTelegram } = require('./telegram.js');
const { boot, handed, shellCode } = require('./app.js');

const NOTIFIER = { darwin: 'osascript', win32: 'powershell' }[process.platform] ?? 'notify-send';

describe('chat', () => {
  let telegram;
  let ann;
  let app;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  describe('with unread messages', () => {
    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'from last week');
      telegram.read(ann);
      telegram.message(ann, 'hey!');
      telegram.message(ann, 'see you at 5');
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'hey!' });
    });

    it('shows its history, read and unread', async () => {
      const frame = await app.waitForText('see you at 5');

      assert.ok(frame.includes('from last week'));
      assert.ok(frame.includes('hey!'));
    });

    it('opens at the first unread message, under a divider counting them', async () => {
      await app.waitForText('2 new');

      assert.strictEqual(await app.focused(), 'hey!');
    });

    it('marks the chat read, in the chat list and on Telegram', async () => {
      await app.waitFor(() => telegram.unreadCount(ann) === 0);

      assert.doesNotMatch(await app.frame(), /Ann +\d+ │/);
    });
  });

  describe('longer than a page, read to the end', () => {
    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 100; i++) telegram.message(ann, `message ${i}`);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'message 100' });
    });

    it('opens at the newest message', async () => {
      assert.strictEqual(await app.focused(), 'message 100');
    });

    it('moves to older and newer messages with k and j', async () => {
      app.press('k');
      app.press('k');
      app.press('j');

      assert.strictEqual(await app.focused(), 'message 99');
    });

    it('loads older messages with gg, page by page, back to the first one', async () => {
      let current = null;
      for (let presses = 0; presses < 100 && current !== 'message 1'; presses++) {
        app.press('g');
        app.press('g');
        current = await app.focused();
        await sleep(10);
      }

      assert.strictEqual(current, 'message 1');
    });

    // Its last line, in its bubble: the chat list's preview may show the same text.
    it('brings a message arriving into view, all of it', async () => {
      telegram.receive(ann, 'a longer one\nover\nfour\nlines');

      await app.waitForFrame((frame) => frame.includes('│ │ lines '));
    });

    it('jumps back to the newest message with G', async () => {
      app.press('k');
      app.press('k');
      app.press('k');
      assert.strictEqual(await app.focused(), 'message 97');

      app.press('G');

      assert.strictEqual(await app.focused(), 'message 100');
    });
  });

  // Leaving a chat keeps only its newest first page, which here ends with the album. Back in it,
  // the next older page goes from below the album's oldest picture, not the captioned newest one.
  it('loads the page under an album the chat was trimmed to, once each', async () => {
    telegram = await createTelegram();
    const bob = await telegram.user({ firstName: 'Bob' });
    ann = await telegram.user({ firstName: 'Ann' });
    const bytes = Buffer.from('not decoded: images are off');
    telegram.message(bob, 'lunch?');
    for (let i = 1; i <= 5; i++) telegram.message(ann, `older ${i}`);
    for (const caption of ['', '', 'our trip']) {
      telegram.photo(ann, { bytes, thumb: bytes, width: 160, height: 120, caption, groupedId: 1 });
    }
    for (let i = 1; i <= 29; i++) telegram.message(ann, `message ${i}`);
    telegram.read(bob);
    telegram.read(ann);
    app = await boot({ telegram, config: { imageProtocol: 'off' } });
    await app.openFirstChat({ selected: 'message 29' });
    const messages = () => app.sandbox.store.chat.messagesOf({ kind: 'chat', chatId: ann });
    const toTheTop = async () => {
      for (let presses = 0; presses < 20; presses++) {
        const focused = await app.focused();
        if (focused === 'older 1') return;
        app.press('g');
        app.press('g');
        await sleep(10);
      }
    };

    await toTheTop();
    app.press('1', { meta: true });
    app.press('j');
    app.press('RETURN');
    await app.waitForFocused('lunch?');
    await app.waitFor(() => messages().length === 30);
    app.press('1', { meta: true });
    app.press('k');
    app.press('RETURN');
    await app.waitForFocused('message 29');
    await toTheTop();

    assert.strictEqual(await app.focused(), 'older 1');
    const albums = messages().filter(({ media }) => media.length > 0);
    assert.deepStrictEqual(
      Array.from(albums, ({ text, media }) => [text, media.length]),
      [['our trip', 3]],
    );
  });

  // More arrives than a chat out of view keeps, so its oldest are cut before the page is in: the page
  // ends where they began, and what is held no longer does.
  it('has every message when many arrive while the chat is preloaded', async () => {
    telegram = await createTelegram();
    ann = await telegram.user({ firstName: 'Ann' });
    const sent = Array.from({ length: 80 }, (_, i) => `message ${i + 1}`);
    for (const text of sent.slice(0, 40)) telegram.message(ann, text);
    telegram.read(ann);
    const release = telegram.holdAnswers('messages.getHistory');
    app = await boot({ telegram });
    await app.waitFor(() => telegram.calls.includes('messages.getHistory'));
    for (const text of sent.slice(40)) telegram.receive(ann, text);
    await app.waitFor(() => app.sandbox.store.dialogs.find(ann).lastMessage.text === 'message 80');
    release();
    await sleep(50);
    app.press('RETURN');
    await app.waitFor(() => app.sandbox.store.chat.openChatId === ann);

    const messages = () => app.sandbox.store.chat.messagesOf({ kind: 'chat', chatId: ann });
    // Copied: an array of the app's own realm never equals one of the test's.
    const held = () => Array.from(messages(), ({ text }) => text);
    await app.waitFor(() => {
      app.press('g');
      app.press('g');
      // To the very start, so no page is left on its way when the test ends.
      return !app.sandbox.store.chat.opened.window.hasOlder;
    });

    assert.deepStrictEqual(held(), sent);
  });

  // The page that reaches the chat's start ends on the album, with nothing older to complete it.
  it('shows the album a chat starts with', async () => {
    telegram = await createTelegram();
    ann = await telegram.user({ firstName: 'Ann' });
    const bytes = Buffer.from('not decoded: images are off');
    for (const caption of ['', 'where it began']) {
      telegram.photo(ann, { bytes, thumb: bytes, width: 160, height: 120, caption, groupedId: 1 });
    }
    for (let i = 1; i <= 40; i++) telegram.message(ann, `message ${i}`);
    telegram.read(ann);
    app = await boot({ telegram, config: { imageProtocol: 'off' } });
    await app.openFirstChat({ selected: 'message 40' });

    const isAtTheTop = async () => {
      const focused = await app.focused();
      return focused !== null && focused.includes('where it began');
    };
    for (let presses = 0; presses < 10; presses++) {
      if (await isAtTheTop()) break;
      app.press('g');
      app.press('g');
      await sleep(10);
    }

    assert.ok(await isAtTheTop());
  });

  describe('with messages taller than the chat, longer than a page', () => {
    const tall = (i) => [`post ${i}`, ...Array.from({ length: 40 }, (_, line) => `line ${line}`)].join('\n');

    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 60; i++) telegram.message(ann, tall(i));
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: tall(60) });
    });

    // Each bubble is capped at the chat's height, and the oldest loaded one shares its cap with the
    // day's separator. When the older page lands the separator moves up to it, that bubble grows
    // by the rows it gave up, and nothing under it may move.
    it('keeps the selected message at the top as an older page lands', async () => {
      // Far enough up that the next page is fetched.
      for (let presses = 0; presses < 15; presses++) app.press('k');
      await app.waitForFocused(tall(45));
      await app.waitFor(() => app.sandbox.store.chat.messagesOf({ kind: 'chat', chatId: ann }).length === 60);

      const rows = (await app.frame()).split('\n');
      assert.match(rows[1], /│ ╭─+╮/, rows.join('\n'));
      assert.match(rows[2], /│ │ post 45 /, rows.join('\n'));
    });
  });

  describe('scrolled up a long chat', () => {
    const text = (i) => `message ${i}\nsecond line\nthird line`;
    // The row the message starting with this line is drawn from, in a frame.
    const rowOf = (frame, line) => frame.split('\n').findIndex((row) => row.includes(`│ ${line} `));

    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 40; i++) telegram.message(ann, text(i));
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: text(40) });
      for (let presses = 0; presses < 6; presses++) app.press('k');
      await app.waitForFocused(text(34));
    });

    // Older history landing is not the only change above the view: an edit, or a reaction, which
    // in a private chat arrives as an edit, makes a message there taller too.
    it('keeps the selected message in place when one above it grows', async () => {
      const before = rowOf(await app.frame(), 'message 34');

      telegram.editRemotely(ann, text(33), `${text(33)}\nfourth line\nfifth line\nsixth line`);
      const messages = () => app.sandbox.store.chat.messagesOf({ kind: 'chat', chatId: ann });
      await app.waitFor(() => messages().some((message) => message.text.endsWith('sixth line')));

      assert.strictEqual(rowOf(await app.frame(), 'message 34'), before);
    });
  });

  describe('with the chat with Ann open', () => {
    let bob;

    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      bob = await telegram.user({ firstName: 'Bob' });
      telegram.message(bob, 'lunch tomorrow?');
      telegram.message(ann, 'hey!');
      telegram.message(ann, 'see you at 5');
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'hey!' });
    });

    it('shows a message arriving in it, without a notification', async () => {
      telegram.receive(ann, 'running late');
      await app.waitForText('running late');

      assert.deepStrictEqual(app.spawned, []);
    });

    it('notifies about a message arriving in another chat', async () => {
      telegram.receive(bob, 'still on?');
      await app.waitForText('still on?');

      assert.deepStrictEqual(
        app.spawned.map(({ cmd }) => cmd),
        [NOTIFIER],
      );
      const handedOver = handed(app.spawned[0]).join(' ');
      assert.ok(handedOver.includes('Bob') && handedOver.includes('still on?'), handedOver);
    });

    it('notifies about a message with shell syntax in it, without running any of it', async () => {
      telegram.receive(bob, 'see $(calc) & `calc`');
      await app.waitFor(() => app.spawned.length > 0);

      assert.ok(handed(app.spawned[0]).join(' ').includes('see $(calc) & `calc`'));
      assert.ok(!shellCode(app.spawned[0]).includes('calc'), shellCode(app.spawned[0]));
    });
  });

  // Telegram's way of saying "online, with no end": bots and hidden presence get it.
  describe('with Ann online until 2038', () => {
    const ONLINE_UNTIL_2038 = { _: 'userStatusOnline', expires: 2 ** 31 - 1 };
    const warnings = [];
    const onWarning = (warning) => warnings.push(warning.name);

    beforeEach(async () => {
      warnings.length = 0;
      process.on('warning', onWarning);
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann', status: ONLINE_UNTIL_2038 });
      telegram.message(ann, 'hey!');
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'hey!' });
    });

    afterEach(() => process.off('warning', onWarning));

    it('keeps her online, without a timer warning over the screen', async () => {
      await app.waitForText('online');
      await sleep(100);

      const frame = await app.frame();
      assert.ok(frame.includes('online') && !frame.includes('last seen'), frame);
      assert.ok(!warnings.includes('TimeoutOverflowWarning'), warnings.join(', '));
    });
  });
});
