'use strict';

const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

// The app's data folder, kept by the test so that it can look at it once the app is gone.
let data = null;
let telegram = null;
let app = null;

const dataFile = (name) => path.join(data, 'tuigram', name);

beforeEach(() => {
  data = fs.mkdtempSync(path.join(os.tmpdir(), 'tuigram-test-data-'));
  fs.mkdirSync(path.join(data, 'tuigram'));
});

afterEach(async () => {
  await app?.stop();
  app = null;
  fs.rmSync(data, { recursive: true, force: true, maxRetries: 5 });
  assert.deepStrictEqual(telegram.unanswered, []);
});

// The app from its first screen on, with a key from `env` unless said otherwise.
const start = async (options) => {
  app = await boot({ telegram, untilLoaded: false, ...options, env: { XDG_DATA_HOME: data, ...options?.env } });
};
// No key from the environment: the app asks for one.
const NO_KEY = { TUIGRAM_API_ID: '', TUIGRAM_API_HASH: '' };

const accountWithAChat = async (options) => {
  telegram = await createTelegram(options);
  const ann = await telegram.user({ firstName: 'Ann' });
  telegram.message(ann, 'hey!');
};

describe('signing in', () => {
  it('shows a QR code, and the chats once it is scanned', async () => {
    await accountWithAChat({ signedIn: false });
    await start();
    await app.waitForText('tg://login?token=');
    telegram.scanQr();
    await app.waitForText('Ann');
  });

  it('asks for the password after the QR code, again when it is wrong', async () => {
    await accountWithAChat({ signedIn: false, password: 'secret' });
    await start();
    await app.waitForText('tg://login?token=');
    telegram.scanQr();
    await app.waitForText('Two-step verification password:');
    await app.type('nope');
    app.press('RETURN');
    await app.waitForText('That password was not accepted. Try again:');
    await app.type('secret');
    app.press('RETURN');
    await app.waitForText('Ann');
  });

  it('signs in with a phone number on p, asking again for a wrong code', async () => {
    await accountWithAChat({ signedIn: false });
    await start();
    await app.waitForText('tg://login?token=');
    app.press('p');
    await app.waitForText('Phone number, with the country code:');
    await app.type('+15551234567');
    app.press('RETURN');
    await app.waitForText('Confirmation code (sent via app):');
    await app.type('00000');
    app.press('RETURN');
    await app.waitForText('That code was not accepted. Try again:');
    await app.type(telegram.loginCode);
    app.press('RETURN');
    await app.waitForText('Ann');
  });

  it('starts over when Telegram no longer takes the stored session, and then asks to sign in', async () => {
    await accountWithAChat();
    telegram.revoke();
    await start();
    // The code bin/tuigram.js starts the app again on.
    const code = await app.exited;
    assert.strictEqual(code, 75);
    const self = await telegram.client.storage.self.fetch();
    assert.strictEqual(self, null);
  });
});

describe('the app key', () => {
  const enterKey = async (apiId, apiHash) => {
    await app.type(apiId);
    app.press('TAB');
    await app.type(apiHash);
    app.press('RETURN');
  };

  it('is asked for when there is none, and again when Telegram does not accept it', async () => {
    await accountWithAChat({ signedIn: false });
    telegram.refuseKey(111);
    await start({ height: 40, env: NO_KEY });
    await app.waitForText('To sign you in, tuigram needs a free Telegram API key.');
    await enterKey('111', 'first');
    await app.waitForText('That api_id / api_hash did not work');
    await enterKey('222', 'second');
    await app.waitForText('tg://login?token=');
    telegram.scanQr();
    await app.waitForText('Ann');

    const credentials = path.join(app.home, 'config', 'tuigram', 'credentials.json');
    assert.deepStrictEqual(JSON.parse(fs.readFileSync(credentials, 'utf8')), { apiId: '222', apiHash: 'second' });
    // Live after the switch to the second key: what Telegram pushes still arrives.
    const bob = await telegram.user({ firstName: 'Bob' });
    telegram.receive(bob, 'hello there');
    await app.waitForText('hello there');
  });

  it('from the environment ends the app when Telegram does not accept it', async () => {
    await accountWithAChat({ signedIn: false });
    telegram.refuseKey(1);
    await start();
    const code = await app.exited;
    assert.strictEqual(code, 1);
    assert.match(app.logs.join('\n'), /Telegram did not accept TUIGRAM_API_ID/u);
  });
});

describe('tuigram logout', () => {
  it('signs out of Telegram and deletes the session', async () => {
    await accountWithAChat();
    fs.writeFileSync(dataFile('session.db'), '');
    fs.writeFileSync(dataFile('emojis.json'), '{}');
    await start({ args: ['logout'] });
    const code = await app.exited;
    assert.strictEqual(code, 0);
    assert.match(app.logs.join('\n'), /signed out; deleted .*session\.db/u);
    assert.strictEqual(telegram.isSignedIn(), false);
    assert.deepStrictEqual(fs.readdirSync(path.join(data, 'tuigram')), []);
  });

  it('says so when there is no session', async () => {
    await accountWithAChat({ signedIn: false });
    await start({ args: ['logout'] });
    const code = await app.exited;
    assert.strictEqual(code, 0);
    assert.match(app.logs.join('\n'), /not signed in/u);
    assert.deepStrictEqual(telegram.calls, []);
  });
});
