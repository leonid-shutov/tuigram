'use strict';

const assert = require('node:assert');
const { it, afterEach } = require('node:test');
const { BaseTelegramClient } = require('../bin/mtcute.js');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

let app = null;
afterEach(async () => {
  await app?.stop();
  app = null;
});

// The storages the app opens for its client, which the fake Telegram has no use for.
const bootKeepingStorage = async () => {
  const telegram = await createTelegram();
  const opened = [];
  class Client extends telegram.Client {
    constructor(options) {
      super(options);
      opened.push(options.storage);
    }
  }
  app = await boot({ telegram: { ...telegram, Client } });
  return opened[0];
};

it('keeps the session in its file, without a native addon', async () => {
  const storage = await bootKeepingStorage();
  const account = { userId: 42, isBot: false, isPremium: false, usernames: ['me'] };
  const key = new Uint8Array(256).fill(7);

  const open = async () => {
    // Never connected: only its storage is used, through mtcute's own code.
    const client = new BaseTelegramClient({ apiId: 1, apiHash: 'test', storage, logLevel: 0 });
    await client.prepare();
    return client;
  };
  const first = await open();
  await first.storage.self.store(account);
  await storage.authKeys.set(2, key);
  await first.destroy();

  const second = await open();
  const { userId, usernames } = await second.storage.self.fetch(true);
  assert.deepStrictEqual({ userId, usernames }, { userId: 42, usernames: ['me'] });
  assert.deepStrictEqual(new Uint8Array(await storage.authKeys.get(2)), key);
  assert.strictEqual(await storage.authKeys.get(4), null);

  // A failed write leaves nothing behind and the database usable.
  const { db } = storage.driver;
  const failing = db.transaction(() => {
    db.prepare('delete from auth_keys').run();
    throw new Error('stop');
  });
  assert.throws(failing, /stop/u);
  assert.deepStrictEqual(new Uint8Array(await storage.authKeys.get(2)), key);
  await second.destroy();
});
