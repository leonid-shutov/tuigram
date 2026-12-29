'use strict';

const assert = require('node:assert');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { setTimeout: sleep } = require('node:timers/promises');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

describe('searching a chat', () => {
  let telegram;
  let ann;
  let app;

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  // One key at a time, as a reader goes, so pages land between them; up to `presses` of them.
  const moveTo = async (key, text, presses = 300) => {
    for (let pressed = 0; pressed < presses; pressed++) {
      const focused = await app.focused();
      if (focused === text) break;
      app.press(key);
      await sleep(1);
    }
    await app.waitForFocused(text);
  };
  const held = (text) =>
    app.sandbox.store.chat.messagesOf({ kind: 'chat', chatId: ann }).some((message) => message.text === text);

  const searches = () => telegram.calls.filter((call) => call === 'messages.search').length;

  // Types `query` into the picker and waits for what Telegram found.
  const find = async (query) => {
    app.press('/');
    await app.waitForText('Search messages…');
    await app.type(query);
    await app.waitFor(async () => /Found: \d+|Nothing found/u.test(await app.frame()));
  };

  // Shows the match `down` rows below the newest one.
  const search = async (query, down = 0) => {
    await find(query);
    for (let i = 0; i < down; i++) app.press('n', { ctrl: true });
    app.press('RETURN');
  };

  // Far more than a page and a half, so a match deep in it is far from what the chat opens with.
  describe('with three matches far back', () => {
    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 300; i++) {
        const plan = { 40: 'plan C', 120: 'plan B', 200: 'plan A' }[i];
        telegram.message(ann, plan ?? `message ${i}`);
      }
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'message 300' });
    });

    it('lists the matches newest first, and how many there are', async () => {
      await find('plan');

      const frame = await app.frame();
      assert.match(frame, /Ann · [^\n]*\n[^\n]*plan A[\s\S]*plan B[\s\S]*plan C/u);
      assert.ok(frame.includes('Found: 3'));
    });

    it('shows the match picked among the messages around it', async () => {
      await search('plan', 1);

      await app.waitForFocused('plan B');
      const frame = await app.frame();
      assert.ok(frame.includes('message 119'));
      assert.ok(frame.includes('message 121'));
    });

    it('asks Telegram once typing pauses, not at every key', async () => {
      await find('plan');

      assert.strictEqual(searches(), 1);
    });

    it('opens again on the matches it found, at the one picked', async () => {
      await search('plan', 1);
      await app.waitForFocused('plan B');

      app.press('/');
      await app.waitForText('Found: 3');
      app.press('n', { ctrl: true });
      app.press('RETURN');

      await app.waitForFocused('plan C');
      assert.strictEqual(searches(), 1);
    });

    it('loads older and newer messages around the match as the cursor moves', async () => {
      await search('plan', 1);
      await app.waitForFocused('plan B');

      await moveTo('j', 'message 180');

      await moveTo('k', 'message 60');
    });

    it('goes back to the newest message with G', async () => {
      await search('plan');
      await app.waitForFocused('plan A');

      app.press('G');

      await app.waitForFocused('message 300');
    });

    it('scrolls from a match down to the newest, which then shows what arrives', async () => {
      await search('plan');
      await app.waitForFocused('plan A');

      await moveTo('j', 'message 300');
      telegram.receive(ann, 'still there?');

      await app.waitForText('still there?');
    });

    it('shows what arrived while it was far back once G brings it to the newest', async () => {
      await search('plan');
      await app.waitForFocused('plan A');
      telegram.receive(ann, 'still there?');
      await app.waitFor(() => app.sandbox.store.dialogs.find(ann).lastMessage.text === 'still there?');
      assert.ok(!held('still there?'));

      app.press('G');

      await app.waitForFocused('still there?');
    });

    it('reads down to a message that arrived while it was far back', async () => {
      await search('plan', 1);
      await app.waitForFocused('plan B');
      telegram.receive(ann, 'still there?');
      await app.waitFor(() => app.sandbox.store.dialogs.find(ann).lastMessage.text === 'still there?');
      assert.ok(!held('still there?'));

      await moveTo('j', 'still there?');
    });

    // The page is answered before the message arrives, so the message isn't in it.
    it('shows a message that arrives as it jumps from far back to near the newest', async () => {
      await search('plan');
      await app.waitForFocused('plan A');
      const release = telegram.holdAnswers('messages.getHistory');
      app.press('/');
      await app.waitForText('Found: 3');
      for (let i = 0; i < 'plan'.length; i++) app.press('BACKSPACE');
      await app.type('message 290');
      await app.waitForText('Found: 1');
      app.press('RETURN');
      await app.waitFor(() => telegram.calls.at(-1) === 'messages.getHistory');
      telegram.receive(ann, 'still there?');
      await app.waitFor(() => app.sandbox.store.dialogs.find(ann).lastMessage.text === 'still there?');
      release();
      await app.waitForFocused('message 290');

      assert.ok(held('still there?'));
    });

    it('goes back to the newest with G without asking Telegram again', async () => {
      await search('plan');
      await app.waitForFocused('plan A');
      const asked = telegram.calls.filter((call) => call === 'messages.getHistory').length;

      app.press('G');

      await app.waitForFocused('message 300');
      assert.strictEqual(telegram.calls.filter((call) => call === 'messages.getHistory').length, asked);
    });

    it('goes back to the newest with G while Telegram does not answer', async () => {
      await search('plan');
      await app.waitForFocused('plan A');
      const release = telegram.holdAnswers('messages.getHistory');

      app.press('G');

      await app.waitForFocused('message 300');
      release();
    });

    it('passes over the answer to a query typed on since', async () => {
      app.press('/');
      await app.waitForText('Search messages…');
      const release = telegram.holdAnswers('messages.search');
      await app.type('plan');
      await app.waitFor(() => searches() === 1);

      await app.type(' B');
      release();
      // Within the pause: the query as it is now hasn't been asked for yet.
      await sleep(50);
      assert.ok(!(await app.frame()).includes('plan A'));

      await app.waitForText('Found: 1');
      assert.ok((await app.frame()).includes('plan B'));
    });

    it('keeps an answer that comes late out of the picker opened since for something else', async () => {
      app.press('/');
      await app.waitForText('Search messages…');
      const release = telegram.holdAnswers('messages.search');
      await app.type('plan');
      await app.waitFor(() => searches() === 1);
      app.press('ESCAPE');
      await app.waitFor(() => app.sandbox.navigation.selected === 'chat');

      app.press('f');
      await app.waitForText('Forward to…');
      release();
      await sleep(50);

      const frame = await app.frame();
      assert.ok(frame.includes('Forward to…'), frame);
      assert.ok(!/Found:|plan [ABC]/u.test(frame), frame);
    });

    it('goes back to the newest message to send one', async () => {
      await search('plan');
      await app.waitForFocused('plan A');

      app.press('3');
      app.type('found it');
      app.press('RETURN');

      await app.waitForText('found it');
      const frame = await app.frame();
      assert.ok(frame.includes('message 300'));
      assert.ok(!frame.includes('plan A'));
    });

    it('takes the cursor to a match already in the chat without loading anything', async () => {
      await moveTo('k', 'plan A');
      await moveTo('j', 'message 300');
      const before = telegram.calls.filter((call) => call === 'messages.getHistory').length;

      await search('plan');

      await app.waitForFocused('plan A');
      assert.strictEqual(telegram.calls.filter((call) => call === 'messages.getHistory').length, before);
    });
  });

  it('stays on the message picked when what the chat opens with comes after it', async () => {
    telegram = await createTelegram();
    ann = await telegram.user({ firstName: 'Ann' });
    for (let i = 1; i <= 300; i++) telegram.message(ann, i === 120 ? 'plan' : `message ${i}`);
    telegram.read(ann);
    const histories = () => telegram.calls.filter((call) => call === 'messages.getHistory').length;
    const release = telegram.holdAnswers('messages.getHistory');
    app = await boot({ telegram });
    await app.waitForText('Ann');
    app.press('RETURN');
    // Asked for twice: as the chat is preloaded, and as it opens.
    await app.waitFor(() => histories() === 2);
    // Those two stay held, and what is asked for from here on is answered at once.
    telegram.holdAnswers('messages.getHistory')();
    await search('plan');
    await app.waitForFocused('plan');

    release();
    await sleep(100);

    assert.strictEqual(await app.focused(), 'plan');
    app.press('G');
    await app.waitForFocused('message 300');
  });

  // Each bubble fills the chat. The cursor on the last one of a window far back holds the view at
  // its bottom, where sticky scroll would follow a page landing under it down past the cursor.
  describe('with messages taller than the chat', () => {
    const tall = (i) =>
      [`post ${i}${i === 60 ? ' needle' : ''}`, ...Array.from({ length: 40 }, (_, line) => `line ${line}`)].join('\n');

    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 120; i++) telegram.message(ann, tall(i));
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: tall(120) });
    });

    it('keeps the cursor on screen as a newer page lands under it', async () => {
      await search('needle');
      await app.waitForFocused(tall(60));
      const release = telegram.holdAnswers('messages.getHistory');
      await moveTo('j', tall(84));
      release();
      await app.waitFor(() => held(tall(120)));

      const frame = await app.frame();
      assert.ok(frame.includes('post 84 '), frame);
      assert.strictEqual(await app.focused(), tall(84));
    });
  });

  describe('a short chat', () => {
    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'lunch?');
      telegram.message(ann, 'at noon');
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'at noon' });
    });

    it('says when nothing matches', async () => {
      await find('dinner');

      assert.ok((await app.frame()).includes('Nothing found'));
      app.press('ESCAPE');
      await app.waitFor(async () => !(await app.frame()).includes('Nothing found'));
      assert.strictEqual(await app.focused(), 'at noon');
    });

    it('asks Telegram nothing when closed before typing pauses', async () => {
      app.press('/');
      await app.waitForText('Search messages…');
      await app.type('lunch');
      app.press('ESCAPE');

      await app.waitFor(async () => !(await app.frame()).includes('Search messages…'));
      await sleep(400);
      assert.strictEqual(await app.focused(), 'at noon');
      assert.strictEqual(searches(), 0);
    });

    it('shows each match from a little before it, deep in a long message', async () => {
      const words = Array.from({ length: 30 }, (_, i) => `word${i}`).join(' ');
      telegram.receive(ann, `${words} needle and then some`);
      await app.waitForText('word0');

      await find('needle');

      const frame = await app.frame();
      assert.ok(frame.includes('…word'), frame);
      assert.ok(frame.includes('needle and'), frame);
    });
  });

  describe('with more matches than a page', () => {
    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      for (let i = 1; i <= 120; i++) telegram.message(ann, `hit ${i}`);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'hit 120' });
    });

    it('lists more of them as the cursor nears the end', async () => {
      await find('hit');
      assert.ok((await app.frame()).includes('Found: 120'));

      for (let i = 0; i < 119; i++) {
        app.press('n', { ctrl: true });
        await sleep(1);
      }
      await app.waitFor(async () => /hit 1 /u.test(await app.frame()));
      app.press('RETURN');

      await app.waitForFocused('hit 1');
      assert.strictEqual(searches(), 3);
    });

    it('lists the page that came in while the picker was closed and opened again', async () => {
      await find('hit');
      const release = telegram.holdAnswers('messages.search');
      // Near enough the end of the first page to ask for the next.
      for (let i = 0; i < 46; i++) app.press('n', { ctrl: true });
      await app.waitFor(() => searches() === 2);
      app.press('ESCAPE');
      // Apart, or the terminal reads them as one alt+/.
      await app.waitFor(() => app.sandbox.navigation.selected === 'chat');
      app.press('/');
      await app.waitForText('Found: 120');
      release();
      await sleep(20);

      for (let i = 0; i < 10; i++) {
        app.press('n', { ctrl: true });
        await sleep(1);
      }
      app.press('RETURN');

      await app.waitForFocused('hit 64');
    });
  });
});
