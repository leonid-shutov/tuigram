'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

// A test pattern, 160 by 120 pixels, and the same at half size: a photo and the thumbnail its
// bubble shows.
const PHOTO = path.join(__dirname, 'fixtures', 'photo.jpg');
const THUMB = path.join(__dirname, 'fixtures', 'thumb.jpg');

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
  const isOpen = async () => (await app.element('viewer'))?.visible === true;
  const isClosed = async () => (await app.element('viewer'))?.visible === false;

  it('opens a photo with Enter over the app', async () => {
    await bootWith();

    app.press('RETURN');

    await app.waitFor(isOpen);
    await app.waitFor(async () => (await shown())?.equals(photo));
    assert.deepStrictEqual(app.spawned, []);
  });

  it('closes with Esc, back on the photo in the chat', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitFor(isOpen);

    app.press('ESCAPE');

    await app.waitFor(isClosed);
    assert.strictEqual(await app.focused(), 'my cat');
  });

  it('comes back with its photo from the list of keys', async () => {
    await bootWith();
    app.press('RETURN');
    await app.waitFor(async () => (await shown())?.equals(photo));

    app.press('k', { meta: true });
    await app.waitForText('Close');
    app.press('ESCAPE');

    await app.waitFor(isOpen);
    assert.ok((await shown())?.equals(photo));

    app.press('ESCAPE');
    await app.waitFor(isClosed);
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
    await app.waitFor(isClosed);
    await app.waitForText('‹ 2/2 ›');
    app.press('h');
    await app.waitForText('‹ 1/2 ›');
  });

  it('opens the photo in the system viewer with pictures off', async () => {
    await bootWith({ selected: '📷 Photo\nmy cat', config: { imageProtocol: 'off' } });

    app.press('RETURN');

    await app.waitFor(() => app.spawned.length === 1);
    assert.ok(await isClosed());
  });
});
