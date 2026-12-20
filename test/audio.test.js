'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot, handed } = require('./app.js');

// Twelve seconds of silence, 8 kHz mono. The MP3 opens with an ID3 tag, and its frames, all of
// silence, are alike.
const MP3 = path.join(__dirname, 'fixtures', 'audio.mp3');
const FLAC = path.join(__dirname, 'fixtures', 'audio.flac');
const LABEL = '🎵 The Quiet — Nothing';

describe('audio files', () => {
  let telegram;
  let app;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  const bootWith = async ({ file, mimeType, name }) => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'a song for you');
    const bytes = file === null ? Buffer.from('no audio here') : await fsp.readFile(file);
    telegram.audio(ann, { bytes, duration: 12, mimeType, name, title: 'Nothing', performer: 'The Quiet' });
    telegram.read(ann);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: LABEL });
  };

  it('plays an MP3 with Enter, from its first frame, its name kept above the player', async () => {
    await bootWith({ file: MP3, mimeType: 'audio/mpeg', name: 'nothing.mp3' });

    app.press('RETURN');

    await app.waitForText('▌▌ ──────────── 0:00 / 0:12');
    const frame = await app.frame();
    const lines = frame.split('\n');
    const player = lines.findIndex((line) => line.includes('0:00 / 0:12'));
    assert.ok(lines[player - 1].includes(LABEL), frame);
    const [stream] = app.sound.streams;
    assert.strictEqual(stream.format, 'mp3');
    // Past the ID3 tag, at the first frame's sync word.
    assert.deepStrictEqual([stream.bytes[0], stream.bytes[1] & 0xe0], [0xff, 0xe0]);
  });

  it('skips forward with l from the frame the time falls in', async () => {
    await bootWith({ file: MP3, mimeType: 'audio/mpeg', name: 'nothing.mp3' });
    app.press('RETURN');
    await app.waitForText('0:00 / 0:12');

    app.press('l');

    await app.waitForText('0:04 / 0:12');
    const [first, second] = app.sound.streams;
    assert.ok(first.disposed);
    assert.strictEqual(second.bytes[0], 0xff);
    // About 7 of the 12 seconds left, frames of one size.
    assert.strictEqual(Math.round((second.bytes.length / first.bytes.length) * 12), 7);
  });

  it('skips forward in a FLAC with its header in front', async () => {
    await bootWith({ file: FLAC, mimeType: 'audio/flac', name: 'nothing.flac' });
    app.press('RETURN');
    await app.waitForText('0:00 / 0:11');

    app.press('l');

    await app.waitForText('0:04 / 0:11');
    const [first, second] = app.sound.streams;
    assert.strictEqual(second.format, 'flac');
    assert.strictEqual(second.bytes.subarray(0, 4).toString(), 'fLaC');
    assert.ok(second.bytes.length < first.bytes.length);
  });

  it('opens what it cannot play, such as M4A, in the system player', async () => {
    await bootWith({ file: null, mimeType: 'audio/mp4', name: 'nothing.m4a' });

    app.press('RETURN');

    await app.waitFor(() => app.spawned.length > 0);
    assert.ok(handed(app.spawned[0]).some((arg) => arg.endsWith('.m4a')));
    assert.deepStrictEqual(app.sound.streams, []);
  });
});
