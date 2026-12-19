'use strict';

const assert = require('node:assert');
const { describe, it, afterEach } = require('node:test');
const { setTimeout: sleep } = require('node:timers/promises');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

describe('the News feed', () => {
  let telegram;
  let app;

  afterEach(async () => {
    await app.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  // Each channel numbers its posts from 1, so City Life's first post and Tech News' share an id.
  const bootWithChannels = async (config = null) => {
    telegram = await createTelegram({ premium: true });
    const tech = await telegram.channel({ title: 'Tech News' });
    const city = await telegram.channel({ title: 'City Life', news: true });
    telegram.post(city, 'bridge closed tonight');
    telegram.post(tech, 'new release out');
    app = await boot({ telegram, config });
    await app.waitForText('Tech News');
    // Offered once Telegram has answered that the account has News.
    await app.waitForText(config === null ? 'n News' : 'n Aktualności');
    return { tech, city };
  };

  it('is not offered without Premium, and says nothing about it', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    app = await boot({ telegram });
    await app.waitForText('Tech News');
    await app.waitFor(() => telegram.calls.includes('feed.getFeed'));

    app.press('n');
    app.press('?');
    await app.waitForText('Search keys');
    app.type('news');

    await app.waitForText('│news ');
    const frame = await app.frame();
    assert.doesNotMatch(frame, /\bNews +alt\+n/);
    assert.doesNotMatch(frame, /📰|Could not load the news/);
  });

  it('opens with n at the newest post, each named by its channel', async () => {
    await bootWithChannels();

    app.press('n');

    await app.waitForFocused('new release out');
    const frame = await app.frame();
    assert.match(frame, /📰 News/);
    assert.match(frame, / City Life [\s\S]*bridge closed tonight/);
  });

  it('closes with Esc', async () => {
    await bootWithChannels();
    app.press('n');
    await app.waitForFocused('new release out');

    app.press('ESCAPE');

    await app.waitForFrame((frame) => !frame.includes('bridge closed tonight'));
  });

  it('is found by search as "news" in any language', async () => {
    await bootWithChannels({ language: 'pl' });

    app.press('/');
    await app.type('news');
    app.press('RETURN');

    await app.waitForText('bridge closed tonight');
  });

  it('is listed above the chats, with the cursor starting on the first chat', async () => {
    await bootWithChannels();
    assert.match(await app.frame(), /📰 News[\s\S]*Tech News/);

    app.press('RETURN');
    await app.waitForFocused('new release out');
    assert.doesNotMatch(await app.frame(), /bridge closed tonight/);

    app.press('1');
    app.press('k');
    app.press('RETURN');

    await app.waitForText('bridge closed tonight');
  });

  // A stream has no message box to answer in.
  it('offers no reply to a post', async () => {
    await bootWithChannels();
    app.press('n');
    await app.waitForFocused('new release out');

    app.press(' ');

    await app.waitForText('Copy message text');
    assert.doesNotMatch(await app.frame(), /Reply to message/);
  });

  it('drops a post deleted while it is open', async () => {
    const { city } = await bootWithChannels();
    app.press('n');
    await app.waitForText('bridge closed tonight');

    telegram.deletePostRemotely(city, 'bridge closed tonight');

    await app.waitForFrame((frame) => !frame.includes('bridge closed tonight'));
    assert.match(await app.frame(), /📰 News[\s\S]*new release out/);
  });

  // The post quoted is in the feed too, and the quote is drawn from it.
  it('shows what a post replies to', async () => {
    const { tech } = await bootWithChannels();
    telegram.post(tech, 'patch notes', { replyTo: 1 });
    app.press('n');

    await app.waitForText('▎new release out');
  });

  it('loads older posts with gg, page by page, back to the first one', async () => {
    telegram = await createTelegram({ premium: true });
    const tech = await telegram.channel({ title: 'Tech News' });
    const city = await telegram.channel({ title: 'City Life' });
    for (let i = 1; i <= 80; i++) telegram.post(i % 2 === 0 ? tech : city, `post ${i}`);
    app = await boot({ telegram });
    await app.waitForText('Tech News');
    app.press('n');
    await app.waitForFocused('post 80');

    let current = null;
    for (let presses = 0; presses < 100 && current !== 'post 1'; presses++) {
      app.press('g');
      app.press('g');
      current = await app.focused();
      await sleep(10);
    }

    assert.strictEqual(current, 'post 1');
  });
});
