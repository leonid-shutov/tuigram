'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

describe('sending', () => {
  let telegram;
  let ann;
  let app;

  const sentToAnn = async (text) => {
    await app.waitFor(() => telegram.history(ann).at(-1)?.text === text);
    return telegram.history(ann).at(-1);
  };

  beforeEach(async () => {
    telegram = await createTelegram();
    ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.message(ann, 'see you at 5');
    telegram.read(ann);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'see you at 5' });
  });

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  it('sends what is typed in the message box with Enter, and empties the box', async () => {
    app.press('3');
    await app.type('on my way');
    app.press('RETURN');

    assert.deepStrictEqual(await sentToAnn('on my way'), {
      text: 'on my way',
      out: true,
      replyTo: null,
      forwardedFrom: null,
    });
    const frame = await app.waitForText('on my way');
    assert.ok(frame.includes('Type a message...'), frame);
  });

  it('replies to the selected message', async () => {
    app.press('k');
    app.press('r');
    await app.type('on my way');
    app.press('RETURN');

    assert.deepStrictEqual(await sentToAnn('on my way'), {
      text: 'on my way',
      out: true,
      replyTo: 'hey!',
      forwardedFrom: null,
    });
    app.press('2', { meta: true });
    const sent = await app.focused();
    assert.ok(sent.includes('hey!'), sent);
    assert.ok(sent.includes('on my way'), sent);
  });

  it('attaches a file picked with ctrl+o, to send with Enter, the typed text its caption', async () => {
    await fsp.writeFile(path.join(app.home, 'notes.txt'), 'buy milk');
    app.press('3');
    app.press('o', { ctrl: true });
    await app.waitForText('notes.txt');
    app.press('/');
    await app.type('notes');
    app.press('RETURN');
    app.press('RETURN');
    await app.waitForText('📄 notes.txt');
    await app.type('the list');
    app.press('RETURN');

    assert.deepStrictEqual(await sentToAnn('the list'), {
      text: 'the list',
      out: true,
      replyTo: null,
      forwardedFrom: null,
    });
    assert.deepStrictEqual(telegram.mediaOf(ann).at(-1), {
      name: 'notes.txt',
      mimeType: 'text/plain',
      bytes: Buffer.from('buy milk'),
    });
  });

  it('drops a picked file with Escape, and sends the text alone', async () => {
    await fsp.writeFile(path.join(app.home, 'notes.txt'), 'buy milk');
    app.press('3');
    app.press('o', { ctrl: true });
    await app.waitForText('notes.txt');
    app.press('/');
    await app.type('notes');
    app.press('RETURN');
    app.press('RETURN');
    await app.waitForText('📄 notes.txt');
    app.press('ESCAPE');
    await app.waitForFrame((frame) => !frame.includes('📄 notes.txt'));
    await app.type('no list');
    app.press('RETURN');

    await sentToAnn('no list');
    assert.strictEqual(telegram.mediaOf(ann).at(-1), null);
  });
});
