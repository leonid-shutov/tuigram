'use strict';

const assert = require('node:assert');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

let telegram;
let app;

afterEach(async () => {
  await app.stop();
  assert.deepStrictEqual(telegram.unanswered, []);
});

describe('comments on a post', () => {
  let tech;
  let root;
  let lastComment;

  beforeEach(async () => {
    telegram = await createTelegram({ premium: true });
    const ann = await telegram.user({ firstName: 'Ann' });
    tech = await telegram.channel({ title: 'Tech News' });
    const group = await telegram.group({ title: 'Tech Chat' });
    telegram.post(tech, 'older post');
    telegram.post(tech, 'new release out');
    root = telegram.discuss(tech, group);
    const first = telegram.comment(group, root, ann, 'finally!');
    lastComment = telegram.comment(group, root, ann, 'me too', first);
    telegram.post(tech, 'patch notes');
    telegram.read(tech);
    app = await boot({ telegram, height: 40 });
    await app.openFirstChat({ selected: 'patch notes' });
  });

  const openComments = async () => {
    app.press('k');
    await app.waitForFocused('new release out');
    app.press('t');
    await app.waitForFocused('finally!');
  };

  it('opens them under the post, at the first unread one, and marks them read', async () => {
    await openComments();

    const frame = await app.frame();
    assert.match(frame, /💬 Comments · Tech News/);
    assert.match(frame, /new release out[\s\S]*2 new[\s\S]*finally![\s\S]*▎finally![\s\S]*me too/);
    // Every comment answers the post, so only an answer to another comment quotes what it answers.
    assert.doesNotMatch(frame, /▎new release out/);
    // The title names the channel the post is from, so the post itself doesn't.
    assert.doesNotMatch(frame, /Forwarded from|─ Tech News ─/);
    await app.waitFor(() => telegram.threadReads.length > 0);
    assert.deepStrictEqual(telegram.threadReads, [{ rootId: root, upTo: lastComment }]);
  });

  it('opens nothing on a post without comments', async () => {
    app.press('t');
    app.press('k');

    await app.waitForFocused('new release out');
    assert.doesNotMatch(await app.frame(), /Comments ·/);
    assert.ok(!telegram.calls.includes('messages.getDiscussionMessage'));
  });

  it('goes back to the post with Esc, then closes the channel', async () => {
    await openComments();

    app.press('ESCAPE');
    await app.waitForFocused('new release out');
    assert.match(await app.frame(), /older post/);
    assert.doesNotMatch(await app.frame(), /Comments ·/);

    app.press('ESCAPE');
    await app.waitForText('No chat open');
  });

  it('goes back to News when opened from there', async () => {
    app.press('n');
    await app.waitForFocused('patch notes');
    await openComments();

    app.press('ESCAPE');

    await app.waitForFocused('new release out');
    assert.match(await app.frame(), /📰 News/);
  });
});

describe('a post whose comments are gone', () => {
  it('says the comments could not be loaded, and stays on the post', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'orphaned post', { comments: 3 });
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'orphaned post' });

    app.press('t');

    await app.waitForText('Could not load the comments.');
    assert.strictEqual(await app.focused(), 'orphaned post');
  });
});
