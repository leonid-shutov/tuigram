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

    // Comments open over the channel, as a visit of their own: the channel's marks wait under it.
    it('keeps the marks under the comments, for coming back to', async () => {
      app.press('m');
      app.press('k');
      await app.waitForFocused('new release out');
      app.press('t');
      await app.waitForFocused('finally!');

      const comments = await app.frame();
      assert.ok(!comments.includes('selected'), comments);
      assert.doesNotMatch(comments, MARKED);

      app.press('ESCAPE');

      await app.waitForFocused('new release out');
      const frame = await app.waitForText('1 selected');
      assert.match(frame, /┃ patch notes/);
    });
  });
});
