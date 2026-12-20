'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot, handed } = require('./app.js');

// Two seconds of a tone, as Telegram records a voice message: Ogg Opus, mono, 48 kHz.
const VOICE = path.join(__dirname, 'fixtures', 'voice.ogg');
const FRAMES = 2 * 48000;

// The bubble's line while it plays, `seconds` into the two: a bar of 12 cells, then the clock.
const playing = (seconds, icon = '▌▌') => {
  const filled = Math.round((seconds / 2) * 12);
  return `🎤 ${icon} ${'━'.repeat(filled)}${'─'.repeat(12 - filled)} 0:0${Math.floor(seconds)} / 0:02`;
};

describe('voice messages', () => {
  let telegram;
  let app;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  const bootWith = async (options = {}) => {
    telegram = await createTelegram();
    // Bob's chat is older than Ann's, so it is second in the list.
    const bob = await telegram.user({ firstName: 'Bob' });
    telegram.message(bob, 'call me');
    telegram.read(bob);
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'listen to this');
    telegram.voice(ann, { bytes: await fsp.readFile(VOICE), duration: 2 });
    telegram.read(ann);
    app = await boot({ telegram, ...options });
    await app.openFirstChat({ selected: '🎤 Voice 0:02' });
  };

  it('plays one with Enter in the app, its position in its bubble', async () => {
    await bootWith();

    app.press('RETURN');

    await app.waitForText(playing(0));
    const [stream] = app.sound.streams;
    assert.deepStrictEqual(
      { frames: stream.frames, sampleRate: stream.sampleRate, channels: stream.channels },
      { frames: FRAMES, sampleRate: 48000, channels: 1 },
    );
    assert.deepStrictEqual(app.spawned, []);

    app.sound.play(1);
    await app.waitForText(playing(1));
  });

  it('pauses it with Enter, and goes on from there with Enter again', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(playing(0));
    app.sound.play(1.5);

    app.press('RETURN');
    await app.waitForText(playing(1.5, '▶\uFE0E '));
    assert.strictEqual(app.sound.playing(), null);

    app.press('RETURN');
    await app.waitForText(playing(1.5));
    assert.strictEqual(app.sound.playing().frames, FRAMES / 4);
  });

  it('shows its label again once it has played to the end', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(playing(0));

    app.sound.play();

    await app.waitForText('🎤 Voice 0:02');
  });

  it('skips back with h, to the start at the most', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(playing(0));
    app.sound.play(1.5);
    await app.waitForText(playing(1.5));

    app.press('h');

    await app.waitForText(playing(0));
    assert.strictEqual(app.sound.playing().frames, FRAMES);
  });

  it('skips forward with l, and past the end ends it', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(playing(0));

    app.press('l');

    await app.waitForText('🎤 Voice 0:02');
    assert.strictEqual(app.sound.playing(), null);
  });

  it('leaves l to the message selected when that is not the one playing', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(playing(0));
    app.press('k');
    await app.waitForFocused('listen to this');

    app.press('l');

    await app.frame();
    assert.strictEqual(app.sound.streams.length, 1);
    assert.notStrictEqual(app.sound.playing(), null);
  });

  it('stops when the chat is closed', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(playing(0));

    app.press('ESCAPE');

    await app.waitForFrame((frame) => !frame.includes('▌▌'));
    assert.strictEqual(app.sound.playing(), null);
  });

  it('stops when another chat is opened', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(playing(0));

    app.press('1');
    app.press('j');
    app.press('RETURN');

    await app.waitForFocused('call me');
    await app.waitForFrame((frame) => !frame.includes('▌▌'));
    assert.strictEqual(app.sound.playing(), null);
  });

  it('opens it in the system player when there is no sound device', async () => {
    await bootWith({ soundDevice: false });

    app.press('RETURN');

    await app.waitFor(() => app.spawned.length > 0);
    const opened = handed(app.spawned[0]).find((arg) => arg.endsWith('.ogg'));
    assert.deepStrictEqual(await fsp.readFile(opened), await fsp.readFile(VOICE));
    assert.deepStrictEqual(app.sound.streams, []);
  });
});
