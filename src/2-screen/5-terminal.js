// For bug reports: the terminal and what it offers for pictures, in the log. It answers bit by bit
// after start, each answer a new `capabilities`, so a line goes out only when it says something
// new. What is known from the environment goes first: a terminal may never answer.
let logged = '';

/** @param {import('@opentui/core').TerminalCapabilities} capabilities */
const log = (capabilities) => {
  const { terminal, multiplexer } = capabilities;
  const yes = (/** @type {boolean} */ value) => (value ? 'yes' : 'no');
  const line = [
    `${terminal.name || 'unnamed'} ${terminal.version}`.trim(),
    `kitty graphics ${yes(capabilities.kitty_graphics)}`,
    `sixel ${yes(capabilities.sixel)}`,
    `multiplexer ${multiplexer}`,
    `remote ${yes(capabilities.remote)}`,
    `imageProtocol ${config.imageProtocol}`,
  ].join(' · ');
  if (line === logged) return;
  logged = line;
  console.log('[terminal]', line);
};

const known = screen.renderer.capabilities;
if (known !== null) log(known);
void screen.renderer.on('capabilities', log);
