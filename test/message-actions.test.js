'use strict';

const assert = require('node:assert');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot, handed } = require('./app.js');

describe('message actions', () => {
  let telegram;
  let ann;
  let app;

  afterEach(async () => {
    // `app` is unset when `boot` threw: stopping it would hide that error behind a TypeError.
    await app?.stop();
    assert.deepStrictEqual(telegram.unanswered, []);
  });

  describe('editing', () => {
    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'hey!');
      telegram.message(ann, 'see you at 6', { out: true });
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'see you at 6' });
    });

    it('edits the selected message with e, on screen and on Telegram', async () => {
      app.press('e');
      await app.waitForText('Editing');
      app.press('BACKSPACE');
      await app.type('5');
      app.press('RETURN');

      await app.waitFor(() => telegram.history(ann).at(-1).text === 'see you at 5');
      await app.waitForFrame((frame) => frame.includes('see you at 5') && !frame.includes('see you at 6'));
    });

    it('leaves a message from someone else as it is', async () => {
      app.press('k');
      app.press('e');

      assert.strictEqual(await app.focused(), 'hey!');
      assert.ok((await app.frame()).includes('Type a message...'));
    });
  });

  it('copies the selected message with y', async () => {
    telegram = await createTelegram();
    ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'see you at 5');
    telegram.read(ann);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'see you at 5' });

    app.press('y');

    await app.waitFor(() => app.copied.length > 0);
    assert.deepStrictEqual(app.copied, ['see you at 5']);
  });

  describe('deleting', () => {
    beforeEach(async () => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'hey!');
      telegram.message(ann, 'see you at 5');
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'see you at 5' });
      app.press('k');
      app.press('d');
      await app.waitForText('Delete for me and Ann');
    });

    const deleted = async () => {
      await app.waitFor(() => telegram.deleted(ann).length > 0);
      return telegram.deleted(ann);
    };

    it('asks whether to delete it for Ann too, or just for you', async () => {
      assert.ok((await app.frame()).includes('Delete for me'));
    });

    it('deletes it for both sides', async () => {
      app.press('RETURN');

      assert.deepStrictEqual(await deleted(), [{ text: 'hey!', forEveryone: true }]);
      await app.waitForFrame((frame) => !frame.includes('hey!'));
    });

    it('deletes it just for you', async () => {
      app.press('j');
      app.press('RETURN');

      assert.deepStrictEqual(await deleted(), [{ text: 'hey!', forEveryone: false }]);
      await app.waitForFrame((frame) => !frame.includes('hey!'));
    });

    it('keeps it when the question is closed with Esc', async () => {
      app.press('ESCAPE');

      const frame = await app.waitForFrame((current) => !current.includes('Delete for me'));
      assert.ok(frame.includes('hey!'), frame);
      assert.deepStrictEqual(telegram.deleted(ann), []);
    });
  });

  // One bubble, three Telegram messages: whatever is done to the bubble is done to every picture.
  describe('an album', () => {
    let bob;

    beforeEach(async () => {
      telegram = await createTelegram();
      bob = await telegram.user({ firstName: 'Bob' });
      ann = await telegram.user({ firstName: 'Ann' });
      const bytes = await fsp.readFile(path.join(__dirname, 'fixtures', 'photo.jpg'));
      telegram.message(bob, 'lunch?');
      telegram.message(ann, 'look at this');
      for (const caption of ['', '', 'our trip']) {
        telegram.photo(ann, { bytes, thumb: bytes, width: 160, height: 120, caption, groupedId: 1 });
      }
      telegram.read(bob);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: '‹ 1/3 ›\nour trip' });
    });

    it('deletes every picture in it', async () => {
      app.press('d');
      await app.waitForText('Delete for me and Ann');
      app.press('RETURN');

      await app.waitFor(() => telegram.deleted(ann).length === 3);
      await app.waitForFrame((frame) => !frame.includes('our trip'));
    });

    it('forwards every picture in it', async () => {
      app.press('f');
      await app.waitForText('Forward to…');
      await app.type('bob');
      app.press('RETURN');

      await app.waitFor(() => telegram.history(bob).length === 4);
      await app.waitForText('forwarded to Bob');
    });
  });

  describe('forwarding', () => {
    let bob;

    beforeEach(async () => {
      telegram = await createTelegram();
      bob = await telegram.user({ firstName: 'Bob' });
      ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(bob, 'lunch?');
      telegram.message(ann, 'hey!');
      telegram.message(ann, 'see you at 5'); // the newest message: Ann's chat is first in the list
      telegram.read(bob);
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: 'see you at 5' });
      app.press('k');
      app.press('f');
      await app.waitForText('Forward to…');
    });

    const forwardedToBob = async () => {
      await app.waitFor(() => telegram.history(bob).length > 1);
      return telegram.history(bob).at(-1);
    };

    it('forwards the selected message to the chat picked, and stays in this one', async () => {
      await app.type('bob');
      app.press('RETURN');

      assert.deepStrictEqual(await forwardedToBob(), { text: 'hey!', out: true, replyTo: null, forwardedFrom: 'Ann' });
      await app.waitForText('forwarded to Bob');
      assert.strictEqual(await app.focused(), 'hey!');
    });

    it('shows the forward in the chat it went to, with whose message it was', async () => {
      await app.type('bob');
      app.press('RETURN');
      await forwardedToBob();

      // Bob's chat now has the newest message, so it is first in the list.
      app.press('1', { meta: true });
      app.press('g');
      app.press('g');
      app.press('RETURN');
      await app.waitForFocused('↪ Forwarded from Ann\nhey!');
    });

    it('forwards nothing when the picker is closed with Esc', async () => {
      app.press('ESCAPE');

      await app.waitForFrame((frame) => !frame.includes('Forward to…'));
      assert.strictEqual(telegram.history(bob).length, 1);
    });
  });

  describe('saving a file', () => {
    const PDF = Buffer.from('%PDF-1.7 the quarterly numbers');

    const bootWith = async (file) => {
      telegram = await createTelegram();
      ann = await telegram.user({ firstName: 'Ann' });
      telegram.message(ann, 'hey!');
      telegram.file(ann, 'the report', { mimeType: 'application/pdf', bytes: PDF, ...file });
      telegram.read(ann);
      app = await boot({ telegram });
      await app.openFirstChat({ selected: `📄 ${file.name ?? 'application/pdf'}\nthe report` });
    };
    const downloads = () => path.join(app.home, 'Downloads');
    const saved = () => fsp.readdir(downloads()).catch(() => []);
    // As the status shows it: with the platform's separator, `~\Downloads\report.pdf` on Windows.
    const savedTo = (name) => `saved to ${path.join('~', 'Downloads', name)}`;

    it('saves it to Downloads under its own name with s, and says where', async () => {
      await bootWith({ name: 'report.pdf' });

      app.press('s');

      await app.waitForText(savedTo('report.pdf'));
      assert.deepStrictEqual(await fsp.readFile(path.join(downloads(), 'report.pdf')), PDF);
    });

    // Opening and saving share the download: the copy saved is the one Enter opened.
    it('opens it with Enter, and then saves it without downloading it again', async () => {
      await bootWith({ name: 'report.pdf' });
      app.press('RETURN');
      await app.waitFor(() => app.spawned.length > 0);
      const opened = handed(app.spawned[0]).find((arg) => arg.endsWith('report.pdf'));
      assert.deepStrictEqual(await fsp.readFile(opened), PDF);

      app.press('s');

      await app.waitForText(savedTo('report.pdf'));
      assert.strictEqual(telegram.calls.filter((call) => call === 'upload.getFile').length, 1);
    });

    it('saves it again beside the first copy, not over it', async () => {
      await bootWith({ name: 'report.pdf' });
      await fsp.mkdir(downloads());
      await fsp.writeFile(path.join(downloads(), 'report.pdf'), 'mine');

      app.press('s');

      await app.waitForText(savedTo('report (1).pdf'));
      assert.strictEqual(await fsp.readFile(path.join(downloads(), 'report.pdf'), 'utf8'), 'mine');
      assert.deepStrictEqual(await fsp.readFile(path.join(downloads(), 'report (1).pdf')), PDF);
    });

    it('names a file sent without a name by its kind and date', async () => {
      await bootWith({ name: null });

      app.press('s');

      await app.waitFor(async () => (await saved()).length > 0);
      assert.match((await saved())[0], /^document_\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d\.pdf$/);
    });

    it('keeps a file named with a path inside Downloads', async () => {
      await bootWith({ name: '../../.bashrc' });

      app.press('s');

      await app.waitForText(savedTo('.bashrc'));
      await assert.rejects(fsp.access(path.join(app.home, '.bashrc')));
    });

    it('saves nothing from a message with no file', async () => {
      await bootWith({ name: 'report.pdf' });
      app.press('k');

      app.press('s');

      await app.waitForText('no file');
      assert.deepStrictEqual(await saved(), []);
    });

    it('offers it in the actions menu of a message with a file only', async () => {
      await bootWith({ name: 'report.pdf' });

      app.press(' ');
      await app.waitForText('Save file to Downloads');
      app.press('ESCAPE');
      // Pressed straight after Esc, k would arrive as alt+k.
      await app.waitForFrame((frame) => !frame.includes('Save file to Downloads'));
      app.press('k');
      app.press(' ');

      const menu = await app.waitForFrame((frame) => frame.includes('Message actions') && frame.includes('Copy'));
      assert.ok(!menu.includes('Save file to Downloads'));
    });
  });
});
