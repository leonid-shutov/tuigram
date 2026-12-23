'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

// A marked message's border is heavy all round, whatever the theme's own style.
const MARKED = /┏━+┓/;

describe('marking messages', () => {
  let telegram;
  let ann;
  let app;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  describe('in a chat', () => {
    let bob;

    beforeEach(async () => {
      telegram = await createTelegram();
      bob = await telegram.user({ firstName: 'Bob' });
      ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(bob, 'lunch?');
      telegram.message(ann, 'hey!');
      telegram.message(ann, 'see you at 5', { out: true });
      telegram.message(ann, 'last one');
      telegram.read(bob);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'last one' });
    });

    it('marks the selected message with m, and unmarks it with m again', async () => {
      app.press('m');

      const frame = await app.waitForText('1 selected');
      assert.match(frame, MARKED);
      assert.match(frame, /┃ last one ┃/);

      app.press('m');

      await app.waitForFrame((current) => !current.includes('selected') && !MARKED.test(current));
    });

    it('counts every message marked', async () => {
      app.press('m');
      app.press('k');
      app.press('m');

      const frame = await app.waitForText('2 selected');
      assert.match(frame, /┃ see you at 5 ┃/);
      assert.match(frame, /┃ last one ┃/);
      assert.doesNotMatch(frame, /┃ hey! ┃/);
    });

    // The marks belong to the visit: Esc leaves the chat, and they go with it.
    it('closes the chat with Esc, marks and all', async () => {
      app.press('m');
      app.press('k');
      app.press('m');
      await app.waitForText('2 selected');

      app.press('ESCAPE');
      await app.waitFor(() => app.sandbox.store.chat.place === null);
      app.press('RETURN');
      await app.waitForFocused('last one');

      const frame = await app.frame();
      assert.ok(!frame.includes('selected'), frame);
      assert.doesNotMatch(frame, MARKED);
    });

    // Its key changes once the server confirms it, so a mark taken while it is pending would go
    // nowhere.
    it('leaves a message still sending unmarked, and marks it once sent', async () => {
      const release = telegram.holdSends();
      app.press('3');
      await app.type('on my way');
      app.press('RETURN');
      app.press('2', { meta: true });
      app.press('G');
      await app.waitForFocused('on my way');

      app.press('m');

      const pending = await app.frame();
      assert.ok(!pending.includes('selected'), pending);
      assert.doesNotMatch(pending, MARKED);

      release();
      const { ui, Message } = app.sandbox;
      await app.waitFor(() => Message.isConfirmed(ui.chat.selectedMessage));
      app.press('m');

      assert.match(await app.waitForText('1 selected'), /┃ on my way ┃/);
    });

    // The hint bar: the frame's last line.
    const bar = async () => (await app.frame()).trimEnd().split('\n').at(-1);

    it('binds only forward and delete while anything is marked', async () => {
      assert.match(await bar(), /r Reply/);

      app.press('m');
      await app.waitForText('1 selected');

      const marking = await bar();
      assert.match(marking, /f Forward .*d Delete/);
      assert.doesNotMatch(marking, /Reply|Copy/);
      app.press('m');
      await app.waitForFrame((frame) => !frame.includes('selected'));
      assert.match(await bar(), /r Reply/);
    });

    it('offers in the actions menu what every marked message takes', async () => {
      app.press('m');
      app.press('k');
      app.press('m');
      await app.waitForText('2 selected');

      app.press(' ');

      const menu = await app.waitForText('2 messages');
      assert.match(menu, /Forward message/);
      assert.match(menu, /Delete message/);
      assert.doesNotMatch(menu, /Reply to message|Copy message text/);
    });

    it('forwards the marked messages in their order, then unmarks them', async () => {
      app.press('m');
      app.press('k');
      app.press('k');
      app.press('m');
      await app.waitForText('2 selected');

      app.press('f');
      await app.waitForText('Forward to…');
      await app.type('bob');
      app.press('RETURN');

      await app.waitForText('forwarded to Bob');
      const texts = telegram.history(bob).map(({ text }) => text);
      assert.deepStrictEqual(texts, ['lunch?', 'hey!', 'last one']);
      const frame = await app.waitForFrame((frame) => !frame.includes('selected'));
      assert.doesNotMatch(frame, MARKED);
    });

    it('deletes the marked messages, and their marks with them', async () => {
      app.press('m');
      app.press('k');
      app.press('m');
      await app.waitForText('2 selected');

      app.press('d');
      await app.waitForText('2 messages');
      await app.waitForText('Delete for me and Ann');
      app.press('RETURN');

      await app.waitFor(() => telegram.deleted(ann).length === 2);
      const frame = await app.waitForFrame((frame) => !frame.includes('see you at 5'));
      assert.ok(!frame.includes('last one') && !frame.includes('selected'), frame);
      assert.match(await bar(), /r Reply/);
    });

    it('forgets the marks when another chat is opened', async () => {
      app.press('m');
      await app.waitForText('1 selected');

      app.press('1', { meta: true });
      app.press('j');
      app.press('RETURN');
      await app.waitForFocused('lunch?');
      app.press('1', { meta: true });
      app.press('k');
      app.press('RETURN');
      await app.waitForFocused('last one');

      const frame = await app.frame();
      assert.ok(!frame.includes('selected'), frame);
      assert.doesNotMatch(frame, MARKED);
    });
  });

  it('keeps the mark on an album whose caption moved to another picture', async () => {
    telegram = await createTelegram();
    ann = await telegram.user({ firstName: 'Ann' });
    const bytes = await fsp.readFile(path.join(__dirname, 'fixtures', 'photo.jpg'));
    telegram.message(ann, 'look at this');
    for (const caption of ['', 'the beach', '']) {
      telegram.photo(ann, { bytes, thumb: bytes, width: 160, height: 120, caption, groupedId: 1 });
    }
    telegram.read(ann);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: '‹ 1/3 ›\nthe beach' });
    app.press('m');
    await app.waitForText('1 selected');

    // The first picture gets a caption: it is the album's captioned part, and its id, from now on.
    telegram.editRemotely(ann, '', 'our trip');

    await app.waitForFocused('‹ 1/3 ›\nour trip');
    const frame = await app.waitForText('1 selected');
    assert.match(frame, MARKED);
  });

  describe('in a channel with comments', () => {
    let tech;

    beforeEach(async () => {
      telegram = await createTelegram({ premium: true });
      ann = await telegram.user({ firstName: 'Ann' });
      tech = await telegram.channel({ title: 'Tech News' });
      const group = await telegram.group({ title: 'Tech Chat' });
      telegram.post(tech, 'new release out');
      const root = telegram.discuss(tech, group);
      telegram.comment(group, root, ann, 'finally!');
      telegram.post(tech, 'patch notes');
      telegram.read(tech);
      app = await boot({ telegram, height: 40 });
      await app.openFirstChat({ selected: 'patch notes' });
    });

    it('drops the mark of a post deleted elsewhere', async () => {
      app.press('m');
      app.press('k');
      app.press('m');
      await app.waitForText('2 selected');

      telegram.deletePostRemotely(tech, 'patch notes');

      await app.waitForText('1 selected');
    });
  });
});

describe('marking posts in News', () => {
  let telegram;
  let app;

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  // News lists every channel's posts: marked ones go out a channel at a time, still in order.
  it('forwards posts of several channels in one go', async () => {
    telegram = await createTelegram({ premium: true });
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hi');
    const tech = await telegram.channel({ title: 'Tech News' });
    const city = await telegram.channel({ title: 'City Life', news: true });
    telegram.post(city, 'bridge closed tonight');
    telegram.post(tech, 'new release out');
    app = await boot({ telegram });
    await app.waitForText('n News');
    app.press('n');
    await app.waitForFocused('new release out');

    app.press('m');
    app.press('k');
    app.press('m');
    await app.waitForText('2 selected');
    app.press('f');
    await app.waitForText('Forward to…');
    await app.type('ann');
    app.press('RETURN');

    await app.waitForText('forwarded to Ann');
    const forwarded = telegram.history(ann).slice(1);
    assert.deepStrictEqual(
      Array.from(forwarded, ({ text, forwardedFrom }) => [text, forwardedFrom]),
      [
        ['bridge closed tonight', 'City Life'],
        ['new release out', 'Tech News'],
      ],
    );
  });
});
