'use strict';

const assert = require('node:assert');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

const openChat = (frame) => frame.split('\n')[0].match(/ 2 · \S+ (\w+)/)?.[1] ?? null;

describe('chat list', () => {
  let telegram;
  let bob;
  let app;

  beforeEach(async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    bob = await telegram.user({ firstName: 'Bob' });
    const cat = await telegram.user({ firstName: 'Cat' });
    telegram.message(cat, 'got the tickets');
    telegram.message(bob, 'lunch tomorrow?');
    telegram.message(ann, 'hey!');
    telegram.message(ann, 'see you at 5');
    app = await boot({ telegram });
    await app.waitForText('Cat');
  });

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  it('lists every chat, the most recent first, with its last message', async () => {
    const frame = await app.frame();

    assert.ok(frame.includes('see you at 5'));
    assert.ok(frame.includes('lunch tomorrow?'));
    assert.ok(frame.includes('got the tickets'));
    assert.ok(frame.indexOf('Ann') < frame.indexOf('Bob'), frame);
    assert.ok(frame.indexOf('Bob') < frame.indexOf('Cat'), frame);
  });

  it('shows how many unread messages each chat has', async () => {
    const frame = await app.frame();

    assert.match(frame, /│ 2 {3}\S+ Ann /);
    assert.match(frame, /│ 1 {3}\S+ Bob /);
  });

  it('lines the names up whether a chat has unread messages or not', async () => {
    const frame = await app.frame();
    const column = (name) =>
      frame
        .split('\n')
        .find((line) => line.includes(name))
        .indexOf(name);

    assert.strictEqual(column('Ann'), column('Cat'));
  });

  it('opens the first chat with Enter', async () => {
    app.press('RETURN');
    const frame = await app.waitForText('hey!');

    assert.strictEqual(openChat(frame), 'Ann');
  });

  it('moves down and up the list with j and k', async () => {
    assert.match(await app.selectedChat(), /\bAnn\b/);

    app.press('j');
    app.press('j');
    app.press('k');

    assert.match(await app.selectedChat(), /\bBob\b/);
  });

  it('jumps to the last chat with G and back to the first with gg', async () => {
    app.press('G');
    assert.match(await app.selectedChat(), /\bCat\b/);

    app.press('g');
    app.press('g');
    assert.match(await app.selectedChat(), /\bAnn\b/);
  });

  it('jumps to a chat by name with /', async () => {
    app.press('/');
    await app.type('bob');
    app.press('RETURN');
    const frame = await app.waitForFrame((current) => openChat(current) !== null);

    assert.strictEqual(openChat(frame), 'Bob');
  });

  it('moves a chat to the top when a message arrives in it', async () => {
    telegram.receive(bob, 'still on?');
    const frame = await app.waitForText('still on?');

    assert.ok(frame.indexOf('Bob') < frame.indexOf('Ann'), frame);
  });
});

describe('chat list, unread counts', () => {
  let telegram;
  let app;

  beforeEach(async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    const bob = await telegram.user({ firstName: 'Bob' });
    telegram.message(bob, 'quiet in here');
    telegram.message(bob, 'still quiet');
    telegram.mute(bob);
    for (let i = 0; i < 150; i += 1) telegram.message(ann, `message ${i}`);
    app = await boot({ telegram });
    await app.waitForText('Bob');
  });

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  it('caps a count at 99+', async () => {
    assert.match(await app.frame(), /│ 99\+ \S+ Ann /);
  });

  it('shows a muted chat’s count too', async () => {
    assert.match(await app.frame(), /│ 2 {3}\S+ Bob /);
  });
});

describe('chat list, with wide characters in a name', () => {
  let telegram;
  let app;

  beforeEach(async () => {
    telegram = await createTelegram();
    const office = await telegram.user({ firstName: '東京都千代田区丸の内一丁目' });
    telegram.message(office, 'call me');
    telegram.message(office, 'when you can');
    telegram.message(office, 'thanks');
    app = await boot({ telegram });
    await app.waitForText('東京');
  });

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  // A wide character that would straddle the edge is left out whole.
  it('cuts a long name short of the border', async () => {
    const row = (await app.frame()).split('\n').find((line) => line.includes('東京'));

    assert.match(row, /^│ 3 {3}\S+ 東京\S* +││/);
  });
});
