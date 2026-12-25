'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot, handed } = require('./app.js');

// A test pattern, 160 by 120 pixels, and the same at half size: a photo and the thumbnail its
// bubble shows.
const PHOTO = path.join(__dirname, 'fixtures', 'photo.jpg');
const THUMB = path.join(__dirname, 'fixtures', 'thumb.jpg');

/** @param {Awaited<ReturnType<typeof boot>>} app */
const viewerShows = async (app) => (await app.element('viewer'))?.visible === true;
/** @param {Awaited<ReturnType<typeof boot>>} app */
const viewerHidden = async (app) => (await app.element('viewer'))?.visible === false;

describe('the photo viewer', () => {
  let telegram;
  let app;
  let photo;
  let thumb;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  // Ann's chat, its newest message the photo, or the album of `captions`, one photo each, with
  // `selected` the message as the chat shows it.
  const bootWith = async ({ captions = ['my cat'], selected = captions[0], ...options } = {}) => {
    telegram = await createTelegram();
    photo = await fsp.readFile(PHOTO);
    thumb = await fsp.readFile(THUMB);
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'look at this');
    const groupedId = captions.length > 1 ? 1 : null;
    for (const caption of captions) {
      telegram.photo(ann, { bytes: photo, thumb, width: 160, height: 120, caption, groupedId });
    }
    telegram.read(ann);
    app = await boot({ telegram, width: 100, height: 40, ...options });
    await app.openFirstChat({ selected });
  };

  // The picture the viewer draws, as its bytes; null while it draws none.
  const shown = async () => {
    const image = await app.element('viewerImage');
    if (image === null || typeof image.source !== 'string') return null;
    return fsp.readFile(image.source);
  };

  it('opens a photo with Enter over the app', async () => {
    await bootWith();

    app.press('RETURN');

    await app.waitFor(() => viewerShows(app));
    await app.waitFor(async () => (await shown())?.equals(photo));
    assert.deepStrictEqual(app.spawned, []);
  });

  it('closes with Esc, back on the photo in the chat', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitFor(() => viewerShows(app));

    app.press('ESCAPE');

    await app.waitFor(() => viewerHidden(app));
    assert.strictEqual(await app.focused(), 'my cat');
  });

  it('comes back with its photo from the list of keys', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitFor(async () => (await shown())?.equals(photo));

    app.press('k', { meta: true });
    await app.waitForText('Close');
    app.press('ESCAPE');

    await app.waitFor(() => viewerShows(app));
    assert.ok((await shown())?.equals(photo));

    app.press('ESCAPE');
    await app.waitFor(() => viewerHidden(app));
    assert.strictEqual(await app.focused(), 'my cat');
  });

  it('flips through an album with h and l, the bubble under it along', async () => {
    await bootWith({ captions: ['first', 'second'], selected: '‹ 1/2 ›\nfirst' });
    app.press('RETURN');
    await app.waitForText('─ ‹ 1/2 › ─');

    app.press('l');
    await app.waitForText('─ ‹ 2/2 › ─');

    // Esc then h at once would read as alt+h.
    app.press('ESCAPE');
    await app.waitFor(() => viewerHidden(app));
    await app.waitForText('‹ 2/2 ›');
    app.press('h');
    await app.waitForText('‹ 1/2 ›');
  });

  it('opens the photo in the system viewer with pictures off', async () => {
    await bootWith({ selected: '📷 Photo\nmy cat', config: { imageProtocol: 'off' } });

    app.press('RETURN');

    await app.waitFor(() => app.spawned.length === 1);
    assert.ok(await viewerHidden(app));
  });

  it('opens the photo in the default app with o, from the chat or the viewer', async () => {
    await bootWith();

    app.press('o');
    await app.waitFor(() => app.spawned.length === 1);
    assert.ok(await viewerHidden(app));

    app.press('RETURN');
    await app.waitFor(() => viewerShows(app));
    app.press('o');
    await app.waitFor(() => app.spawned.length === 2);
    assert.ok(await viewerShows(app));
  });
});

// Two seconds of a test pattern, 64 pixels square, H.264 with AAC.
const VIDEO = path.join(__dirname, 'fixtures', 'round.mp4');

describe('videos in the viewer', () => {
  let telegram;
  let app;

  afterEach(async () => {
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  // `shape` is the video's size as Telegram tells it, which shapes the viewer's card.
  const bootWith = async ({ mimeType, shape = { width: 64, height: 64 }, ...options } = {}) => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'look at this');
    telegram.video(ann, { bytes: await fsp.readFile(VIDEO), duration: 2, ...shape, mimeType });
    telegram.read(ann);
    app = await boot({ telegram, width: 100, height: 40, ...options });
    await app.openFirstChat({ selected: '🎬 Video 0:02' });
  };

  // The player in the viewer's bottom border, not the one in the bubble under it.
  const PLAYING = '─ ▌▌ ━';
  const PAUSED = '─ ▶\uFE0E  ━';

  it('plays one with Enter in the viewer, with its sound, its player below it', async () => {
    await bootWith();

    app.press('RETURN');

    await app.waitForText(PLAYING);
    assert.ok(await viewerShows(app));
    const [{ audio, video }] = app.videos;
    assert.strictEqual(audio, true);
    assert.ok(video.playing);
    assert.deepStrictEqual(app.spawned, []);
  });

  // A border title wider than its border is not drawn at all.
  it('widens the card of a tall video to its player', async () => {
    await bootWith({ shape: { width: 64, height: 640 } });
    app.press('RETURN');
    await app.waitForFrame((frame) => /─ ▌▌ [━─]{12} 0:0\d \/ 0:02 ─/.test(frame));
  });

  it('pauses it with Enter or space, and goes on with either', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(PLAYING);

    app.press('RETURN');
    await app.waitForText(PAUSED);
    assert.ok(app.videos[0].video.paused);

    app.press(' ');
    await app.waitForText(PLAYING);
    assert.ok(app.videos[0].video.playing);
  });

  it('stops it when the viewer closes', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(PLAYING);

    app.press('ESCAPE');

    await app.waitFor(() => app.videos[0].video.isDestroyed);
    assert.ok(await viewerHidden(app));
  });

  it('plays on behind the list of keys, and stops when the viewer then closes', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(PLAYING);

    app.press('k', { meta: true });
    await app.waitForText('Close');
    assert.ok(app.videos[0].video.playing);
    app.press('ESCAPE');
    await app.waitForText(PLAYING);

    app.press('ESCAPE');
    await app.waitFor(() => app.videos[0].video.isDestroyed);
  });

  it('ends when l skips past its end, the viewer still open', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(PLAYING);

    app.press('l');

    await app.waitFor(() => app.videos[0].video.isDestroyed);
    await app.waitForFrame((frame) => !frame.includes(PLAYING));
    assert.ok(await viewerShows(app));
  });

  it('stops it and opens it in the default app with o', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitForText(PLAYING);

    app.press('o');

    await app.waitFor(() => app.spawned.length === 1);
    assert.ok(app.videos[0].video.isDestroyed);
    assert.ok(handed(app.spawned[0]).some((arg) => arg.endsWith('.mp4')));
  });

  it('opens it in the system player with pictures off', async () => {
    await bootWith({ config: { imageProtocol: 'off' } });

    app.press('RETURN');

    await app.waitFor(() => app.spawned.length === 1);
    assert.deepStrictEqual(app.videos, []);
  });

  it('opens a video that is not MP4 in the system player', async () => {
    await bootWith({ mimeType: 'video/quicktime' });

    app.press('RETURN');

    await app.waitFor(() => app.spawned.length === 1);
    assert.ok(await viewerHidden(app));
  });
});
