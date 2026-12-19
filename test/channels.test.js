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

describe('channels', () => {
  let tech;
  let city;

  // Each channel numbers its posts from 1, so City Life's only post and Tech News' first one
  // share an id.
  beforeEach(async () => {
    telegram = await createTelegram();
    tech = await telegram.channel({ title: 'Tech News' });
    city = await telegram.channel({ title: 'City Life' });
    telegram.post(city, 'bridge closed tonight');
    telegram.post(tech, 'new release out');
    telegram.post(tech, 'patch notes'); // the newest post: Tech News is first in the list
    app = await boot({ telegram });
  });

  it('opens a channel at its first unread post and marks it read', async () => {
    await app.openFirstChat({ selected: 'new release out' });

    assert.match(await app.frame(), /Tech News/);
    await app.waitFor(() => telegram.unreadCount(tech) === 0);
  });

  it('shows the posts of each channel, though their ids are the same', async () => {
    await app.openFirstChat({ selected: 'new release out' });
    app.press('1');
    app.press('j');
    app.press('RETURN');

    await app.waitForFocused('bridge closed tonight');
    await app.waitFor(() => telegram.unreadCount(city) === 0);
  });

  it('shows a post as it arrives', async () => {
    await app.openFirstChat({ selected: 'new release out' });

    telegram.receive(tech, 'hotfix shipped');

    await app.waitForFocused('new release out');
    await app.waitForFrame((frame) => frame.split('hotfix shipped').length === 3); // preview and bubble
  });
});

describe('comments under a post', () => {
  let tech;

  beforeEach(async () => {
    telegram = await createTelegram();
    tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'busy thread', { comments: 12 });
    telegram.post(tech, 'very busy thread', { comments: 1234 });
    telegram.post(tech, 'nobody wrote yet', { comments: 0 });
    telegram.post(tech, 'comments off');
    telegram.post(tech, 'ok', { comments: 5 });
    app = await boot({ telegram, height: 40 });
    await app.openFirstChat({ selected: 'busy thread' });
  });

  // The row of the bubble's bottom border under the post with this text.
  const bottomOf = (frame, text) => {
    const rows = frame.split('\n');
    const top = rows.findIndex((row) => row.includes(`│ ${text} `));
    return rows.find((row, i) => i > top && row.includes('╰')) ?? '';
  };

  it('counts them on the bottom border, shortened past three digits', async () => {
    const frame = await app.frame();
    assert.match(bottomOf(frame, 'busy thread'), /╰─ 💬 12 ─/);
    assert.match(bottomOf(frame, 'very busy thread'), /╰─ 💬 1\.2K ─/);
  });

  it('widens a short post to fit its count', async () => {
    assert.match(bottomOf(await app.frame(), 'ok'), /╰─ 💬 5 ─/);
  });

  it('shows a bare 💬 under a post with none yet, and nothing under one that takes no comments', async () => {
    const frame = await app.frame();
    assert.match(bottomOf(frame, 'nobody wrote yet'), /╰─ 💬 ─/);
    assert.doesNotMatch(bottomOf(frame, 'comments off'), /💬/);
  });

  it('follows the count when Telegram reports a new one', async () => {
    telegram.countCommentsRemotely(tech, 'nobody wrote yet', 1);

    await app.waitForFrame((frame) => /╰─ 💬 1 ─/.test(bottomOf(frame, 'nobody wrote yet')));
  });
});

describe('a channel moved to News', () => {
  it('stays out of the chat list when it posts', async () => {
    telegram = await createTelegram({ premium: true });
    const ann = await telegram.user({ firstName: 'Ann' });
    const digest = await telegram.channel({ title: 'Daily Digest', news: true });
    telegram.post(digest, 'yesterday in brief');
    telegram.message(ann, 'hey!');
    app = await boot({ telegram });
    await app.waitForText('hey!');

    telegram.receive(digest, 'breaking story');
    // Updates are handled in the order they come, so once Ann's message shows, the post was too.
    telegram.receive(ann, 'see you at 5');
    await app.waitForText('see you at 5');

    assert.doesNotMatch(await app.frame(), /Daily Digest|breaking story/);
  });
});
