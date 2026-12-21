'use strict';

const assert = require('node:assert');
const { describe, it, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

// As a terminal answers: its name comes with XTVERSION, after the graphics queries.
/* eslint-disable camelcase -- opentui's own names for what the terminal reports */
const ALACRITTY = {
  kitty_graphics: false,
  sixel: false,
  multiplexer: 'none',
  remote: false,
  terminal: { name: '', version: '', from_xtversion: false },
};
const NAMED = { ...ALACRITTY, terminal: { name: 'alacritty', version: '0.15.1', from_xtversion: true } };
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

    app.terminalReplies(ALACRITTY);
    app.terminalReplies(NAMED);
    app.terminalReplies(NAMED);

    assert.deepStrictEqual(terminalLines().slice(before), [
      '[terminal] unnamed · kitty graphics no · sixel no · multiplexer none · remote no · imageProtocol auto',
      '[terminal] alacritty 0.15.1 · kitty graphics no · sixel no · multiplexer none · remote no · imageProtocol auto',
    ]);
  });
});
