'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

// Two seconds of a test pattern, 64 pixels square, H.264 with AAC: a video message as Telegram
// records one, only smaller.
const ROUND = path.join(__dirname, 'fixtures', 'round.mp4');
const LABEL = '🎥 Video message 0:02';

describe('video messages', () => {
  let telegram;
  let app;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  const bootWith = async (options = {}) => {
    telegram = await createTelegram();
    const bob = await telegram.user({ firstName: 'Bob' });
    telegram.message(bob, 'call me');
    telegram.read(bob);
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'look at this');
    telegram.roundVideo(ann, { bytes: await fsp.readFile(ROUND), duration: 2, size: 64 });
    telegram.read(ann);
    app = await boot({ telegram, ...options });
    await app.openFirstChat({ selected: LABEL });
  };

  it('plays one with Enter in its bubble, with its sound, its position under it', async () => {
    await bootWith();

    app.press('RETURN');

    await app.waitForText('🎥 ▌▌ ');
    const [{ audio, video }] = app.videos;
    assert.strictEqual(audio, true);
    assert.ok(video.playing);
    assert.deepStrictEqual(app.spawned, []);
  });

  it('pauses it with Enter, and goes on with Enter again', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText('🎥 ▌▌ ');

    app.press('RETURN');
    await app.waitForText('🎥 ▶\uFE0E  ');
    const [{ video }] = app.videos;
    assert.ok(video.paused);

    app.press('RETURN');
    await app.waitForText('🎥 ▌▌ ');
    assert.ok(video.playing);
  });

  it('gives its place back to the picture once it has played to the end', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText('🎥 ▌▌ ');

    await app.waitForText(LABEL);
    assert.ok(app.videos[0].video.isDestroyed);
  });

  it('ends when l skips past its end', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText('🎥 ▌▌ ');

    app.press('l');

    await app.waitForText(LABEL);
    assert.ok(app.videos[0].video.isDestroyed);
  });

  it('stops when the chat is closed', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText('🎥 ▌▌ ');

    app.press('ESCAPE');

    await app.waitFor(() => app.videos[0].video.isDestroyed);
  });

  it('stops cleanly when its message was deleted while it played', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText('🎥 ▌▌ ');
    app.press('d');
    await app.waitForText('Delete for me and Ann');
    app.press('RETURN');
    await app.waitForFrame((frame) => !frame.includes('🎥'));

    app.press('ESCAPE');

    await app.waitForText('No chat open');
    assert.ok(app.videos[0].video.isDestroyed);
  });

  it('plays without its sound where there is no sound device', async () => {
    await bootWith({ soundDevice: false });

    app.press('RETURN');

    await app.waitForText('🎥 ▌▌ ');
    assert.strictEqual(app.videos[0].audio, false);
    assert.deepStrictEqual(app.spawned, []);
  });
});

// One second of a test pattern, 64 by 48 pixels, H.264 with no sound: a GIF as Telegram sends one.
const GIF = path.join(__dirname, 'fixtures', 'gif.mp4');

describe('GIFs', () => {
  let telegram;
  let app;

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  const bootWith = async ({ legacy = false, ...options } = {}) => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'look at this');
    telegram.gif(ann, { bytes: await fsp.readFile(GIF), duration: 1, width: 64, height: 48, legacy });
    telegram.read(ann);
    app = await boot({ telegram, ...options });
    await app.openFirstChat({ selected: '🎬 GIF' });
  };

  it('plays one with Enter in its bubble, without sound, even with no sound device', async () => {
    await bootWith({ soundDevice: false });

    app.press('RETURN');

    await app.waitForText('🎬 ▌▌ ');
    const [{ audio, video }] = app.videos;
    assert.strictEqual(audio, false);
    assert.ok(video.playing);
    assert.deepStrictEqual(app.spawned, []);
  });

  it('gives its place back to the picture once it has played to the end', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText('🎬 ▌▌ ');

    await app.waitFor(() => app.videos[0].video.isDestroyed);
    await app.waitForFrame((frame) => !frame.includes('🎬 ▌▌') && !frame.includes('🎬 ▶'));
  });

  it('opens a GIF file itself in the system viewer', async () => {
    await bootWith({ legacy: true });

    app.press('RETURN');

    await app.waitFor(() => app.spawned.length === 1);
    assert.deepStrictEqual(app.videos, []);
  });
});
