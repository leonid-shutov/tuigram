'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

const PHOTO = path.join(__dirname, 'fixtures', 'photo.jpg');

describe('pasting', () => {
  let telegram;
  let ann;
  let app;
  let photo;

  const sentToAnn = async (text) => {
    await app.waitFor(() => telegram.history(ann).at(-1)?.text === text);
    return telegram.history(ann).at(-1);
  };
  // The key the hint shows: Windows Terminal keeps ctrl+v for its own paste.
  const paste = () => app.press('v', process.platform === 'win32' ? { meta: true } : { ctrl: true });
  const drawsPhoto = async () => {
    const pictures = await app.pictures();
    return pictures.some((source) => Buffer.isBuffer(source) && source.equals(photo));
  };

  beforeEach(async () => {
    photo = await fsp.readFile(PHOTO);
    telegram = await createTelegram();
    // Older than Ann's, so Ann's chat is the first in the list.
    const bob = await telegram.user({ firstName: 'Bob' });
    telegram.message(bob, 'yo');
    telegram.read(bob);
    ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hey!');
    telegram.message(ann, 'see you at 5');
    telegram.read(ann);
    app = await boot({ telegram, height: 40 });
    await app.openFirstChat({ selected: 'see you at 5' });
  });

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  it('attaches a copied picture with ctrl+v, to send as a photo with Enter, the typed text its caption', async () => {
    app.copy('image/jpeg', photo);
    app.press('3');
    paste();
    const frame = await app.waitForText('📷 Photo');
    assert.ok(frame.includes('160×120'), frame);
    await app.type('look');
    const release = telegram.holdSends();
    app.press('RETURN');

    // Drawn from the pasted bytes at once, and still once Telegram has it.
    await app.waitFor(drawsPhoto);
    release();
    assert.deepStrictEqual(await sentToAnn('look'), { text: 'look', out: true, replyTo: null, forwardedFrom: null });
    assert.deepStrictEqual(telegram.mediaOf(ann).at(-1), { photo });
    assert.ok(await drawsPhoto());
    await app.waitForFrame((current) => !current.includes('📷 Photo'));
  });

  it('attaches a picture to a reply, and Escape drops the picture before the reply', async () => {
    app.press('r');
    app.copy('image/jpeg', photo);
    paste();
    await app.waitForText('📷 Photo');
    app.press('ESCAPE');
    const frame = await app.waitForFrame((current) => !current.includes('📷 Photo'));
    assert.ok(frame.includes('▎Ann'), frame);
    paste();
    await app.waitForText('📷 Photo');
    await app.type('this one');
    app.press('RETURN');

    assert.deepStrictEqual(await sentToAnn('this one'), {
      text: 'this one',
      out: true,
      replyTo: 'see you at 5',
      forwardedFrom: null,
    });
    assert.deepStrictEqual(telegram.mediaOf(ann).at(-1), { photo });
  });

  it('pastes copied text into the message box', async () => {
    app.copy('text/plain', Buffer.from('on my way'));
    app.press('3');
    paste();
    await app.waitForFocused('on my way');
  });

  it('says so when there is nothing to paste', async () => {
    app.press('3');
    paste();
    await app.waitForText('nothing to paste');
  });

  it('pastes only text into a message being edited', async () => {
    app.press('3');
    await app.type('on my way');
    app.press('RETURN');
    await sentToAnn('on my way');
    app.press('2', { meta: true });
    await app.waitForFocused('on my way');
    app.press('e');
    await app.waitForText('✎ Editing');
    app.copy('image/jpeg', photo);
    paste();

    const frame = await app.waitForText('nothing to paste');
    assert.ok(frame.includes('✎ Editing'), frame);
    assert.ok(!frame.includes('📷 Photo'), frame);
  });

  it('drops the picture when another chat opens', async () => {
    app.copy('image/jpeg', photo);
    app.press('3');
    paste();
    await app.waitForText('📷 Photo');
    app.press('1', { meta: true });
    app.press('j');
    app.press('RETURN');
    await app.waitForFocused('yo');

    const frame = await app.frame();
    assert.ok(!frame.includes('📷 Photo'), frame);
  });
});
