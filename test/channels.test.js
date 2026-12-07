'use strict';

const assert = require('node:assert');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

describe('channels', () => {
  let telegram;
  let app;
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

  afterEach(async () => {
    await app.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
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
});
