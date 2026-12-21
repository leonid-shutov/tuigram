'use strict';

const assert = require('node:assert');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

// A terminal no environment names, so what the app knew from the test runner's own terminal is
// never the same: answering bit by bit, its name first, then its pictures.
/* eslint-disable camelcase -- opentui's own names for what the terminal reports */
const NAMED = {
  kitty_graphics: false,
  sixel: false,
  multiplexer: 'none',
  remote: false,
  terminal: { name: 'testterm', version: '1.0', from_xtversion: true },
};
const ANSWERED = { ...NAMED, kitty_graphics: true };
/* eslint-enable camelcase */

describe('the terminal', () => {
  let app;

  afterEach(async () => {
    await app?.stop();
  });

  const terminalLines = () => app.logs.filter((line) => line.startsWith('[terminal]'));

  it('is logged as it answers, each new answer once', async () => {
    const telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    telegram.message(ann, 'hi');
    telegram.read(ann);
    app = await boot({ telegram });
    await app.waitForText('Ann');
    // What it knew from the environment before that, the test runner's own terminal.
    const before = terminalLines().length;

    app.terminalReplies(NAMED);
    app.terminalReplies(ANSWERED);
    app.terminalReplies(ANSWERED);

    assert.deepStrictEqual(terminalLines().slice(before), [
      '[terminal] testterm 1.0 · kitty graphics no · sixel no · multiplexer none · remote no · imageProtocol auto',
      '[terminal] testterm 1.0 · kitty graphics yes · sixel no · multiplexer none · remote no · imageProtocol auto',
    ]);
  });
});
