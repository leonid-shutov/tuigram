'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

let telegram;
let app;

afterEach(async () => {
  await app.stop();
  assert.deepStrictEqual(telegram.unanswered, []);
});

// Half discs round the account's own chips only in a terminal known to draw them well: kitty.
const KITTY = { TERM: 'xterm-kitty' };

// The row under the text, as written: someone else's reaction padded, the account's own between
// half discs.
const chip = (label) => ` ${label} `;
const own = (label) => `◖${label}◗`;
const row = (...chips) => chips.join(' ');

describe('reactions under a message', () => {
  it('shows each reaction with how many gave it', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    for (const from of [101, 102, 103]) telegram.react(tech, 'new release out', '👍', { from });
    telegram.react(tech, 'new release out', '🔥', { from: 104 });
    app = await boot({ telegram });

    await app.openFirstChat({ selected: `new release out\n${row(chip('👍 3'), chip('🔥'))}` });
  });

  it('shortens a channel’s counts past three digits', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    for (let from = 1000; from < 2234; from++) telegram.react(tech, 'new release out', '❤', { from });
    app = await boot({ telegram });

    await app.openFirstChat({ selected: `new release out\n${chip('❤ 1.2K')}` });
  });

  it('shows five reactions, and how many more there are', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    for (const [i, emoji] of ['👍', '🔥', '❤', '🎉', '😁', '🤔', '👏'].entries()) {
      telegram.react(tech, 'new release out', emoji, { from: 101 + i });
    }
    app = await boot({ telegram, width: 100 });

    const shown = row(...['👍', '🔥', '❤', '🎉', '😁'].map(chip), '+2');
    await app.openFirstChat({ selected: `new release out\n${shown}` });
  });

  it('fills in the account’s own reaction', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.react(ann, 'hey!', '👍', { from: telegram.self });
    telegram.react(ann, 'hey!', '🔥');
    app = await boot({ telegram, env: KITTY });

    await app.openFirstChat({ selected: `hey!\n${row(own('👍'), chip('🔥'))}` });
  });

  it('shows a reaction arriving in a private chat', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'see you at 5', { out: true });
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'see you at 5' });

    telegram.reactRemotely(ann, 'see you at 5', '❤');

    await app.waitForFocused(`see you at 5\n${chip('❤')}`);
  });

  // Telegram tells every subscriber the same counts, without saying which are theirs.
  it('keeps the account’s own reaction filled as a channel’s counts go up', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    telegram.react(tech, 'new release out', '👍', { from: telegram.self });
    app = await boot({ telegram, env: KITTY });
    await app.openFirstChat({ selected: `new release out\n${own('👍')}` });

    telegram.reactRemotely(tech, 'new release out', '👍', { from: 101 });

    await app.waitForFocused(`new release out\n${own('👍 2')}`);
  });

  it('shows a reaction on an album, which Telegram keeps on its first picture', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    const bytes = await fsp.readFile(path.join(__dirname, 'fixtures', 'photo.jpg'));
    telegram.message(ann, 'look at this');
    for (const caption of ['', 'the beach']) {
      telegram.photo(ann, { bytes, thumb: bytes, width: 160, height: 120, caption, groupedId: 1 });
    }
    telegram.read(ann);
    app = await boot({ telegram, config: { imageProtocol: 'off' } });
    await app.openFirstChat({ selected: '‹ 1/2 ›\n📷 Photo\nthe beach' });

    telegram.reactRemotely(ann, 'the beach', '🔥');

    await app.waitForFocused(`‹ 1/2 ›\n📷 Photo\nthe beach\n${chip('🔥')}`);
  });
});

describe('reacting to a message', () => {
  // `a` opens the reactions the chat takes; this finds one by its name and picks it, which gives it,
  // or takes it back when it is the account's already.
  const pick = async (name) => {
    app.press('a');
    await app.waitForText(name);
    await app.type(name);
    app.press('RETURN');
  };

  it('reacts in a private chat with a reaction found by its name', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    app = await boot({ telegram, env: KITTY });
    await app.openFirstChat({ selected: 'hey!' });

    await pick('Fire');

    await app.waitForFocused(`hey!\n${own('🔥')}`);
  });

  it('takes back a reaction picked again', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.react(ann, 'hey!', '👍', { from: telegram.self });
    telegram.react(ann, 'hey!', '🔥');
    app = await boot({ telegram, env: KITTY });
    await app.openFirstChat({ selected: `hey!\n${row(own('👍'), chip('🔥'))}` });

    await pick('Thumbs Up');

    await app.waitForFocused(`hey!\n${chip('🔥')}`);
  });

  it('reacts to a channel’s post', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    telegram.react(tech, 'new release out', '👍', { from: 101 });
    app = await boot({ telegram, env: KITTY });
    await app.openFirstChat({ selected: `new release out\n${chip('👍')}` });

    await pick('Thumbs Up');

    await app.waitForFocused(`new release out\n${own('👍 2')}`);
  });

  it('replaces the account’s reaction with a new one, one being all it may give', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.react(ann, 'hey!', '👍', { from: telegram.self });
    app = await boot({ telegram, env: KITTY });
    await app.openFirstChat({ selected: `hey!\n${own('👍')}` });

    await pick('Fire');

    await app.waitForFocused(`hey!\n${own('🔥')}`);
  });

  it('adds a reaction to the account’s others with Premium, up to three', async () => {
    telegram = await createTelegram({ premium: true });
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.react(ann, 'hey!', ['👍', '❤', '🎉'], { from: telegram.self });
    app = await boot({ telegram, env: KITTY });
    await app.openFirstChat({ selected: `hey!\n${row(own('👍'), own('❤'), own('🎉'))}` });

    await pick('Fire');

    await app.waitForFocused(`hey!\n${row(own('❤'), own('🎉'), own('🔥'))}`);
  });

  it('offers only the reactions a channel takes', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    telegram.allowReactions(tech, ['🔥', '👍']);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'new release out' });

    app.press('a');

    const frame = await app.waitForText('👍 Thumbs Up');
    assert.ok(frame.indexOf('🔥 Fire') < frame.indexOf('👍 Thumbs Up'), frame);
    assert.ok(!frame.includes('Red Heart'), frame);
  });

  it('says so in a channel that takes no reactions', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    telegram.allowReactions(tech, []);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'new release out' });

    app.press('a');

    await app.waitForText('reactions are off here');
  });

  it('reacts to an album, which Telegram keeps on its first picture', async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    const bytes = await fsp.readFile(path.join(__dirname, 'fixtures', 'photo.jpg'));
    telegram.message(ann, 'look at this');
    for (const caption of ['', 'the beach']) {
      telegram.photo(ann, { bytes, thumb: bytes, width: 160, height: 120, caption, groupedId: 1 });
    }
    telegram.read(ann);
    app = await boot({ telegram, env: KITTY, config: { imageProtocol: 'off' } });
    await app.openFirstChat({ selected: '‹ 1/2 ›\n📷 Photo\nthe beach' });

    await pick('Fire');

    await app.waitForFocused(`‹ 1/2 ›\n📷 Photo\nthe beach\n${own('🔥')}`);
  });

  // The chat's reactions are asked for once a session: a change made since is Telegram's to refuse.
  it('reports a reaction Telegram refuses, and shows none', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'new release out');
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'new release out' });
    app.press('a');
    await app.waitForText('🔥 Fire');
    telegram.allowReactions(tech, ['👍']);

    await app.type('Fire');
    app.press('RETURN');

    await app.waitForText('Could not react to the');
    assert.strictEqual(await app.focused(), 'new release out');
  });
});
