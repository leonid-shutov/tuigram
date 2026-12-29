'use strict';

const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: sleep } = require('node:timers/promises');
const { format } = require('node:util');
const { loadTree } = require('@leonid-shutov/uncommonjs');
const { createContext } = require('../bin/context.js');
const { createTestWorld } = require('./world.js');

const ROOT = path.resolve(__dirname, '..');
const WAIT_MS = 3000;
const POLL_MS = 10;

// The text shown under `node` in opentui's tree of elements, in order: its own when it is a text
// element, then its children's. Hidden elements show nothing.
const textIn = (node) => {
  if (node.visible === false) return [];
  const own = typeof node.plainText === 'string' && node.plainText !== '' ? [node.plainText] : [];
  return [...own, ...node.getChildren().flatMap(textIn)];
};

// What each picture under `node` draws, in order, as opentui's tree has it. Hidden ones draw nothing.
const picturesIn = (node, Image) => {
  if (node.visible === false) return [];
  const own = node instanceof Image ? [node.source] : [];
  return [...own, ...node.getChildren().flatMap((child) => picturesIn(child, Image))];
};

// Until the app has asked for its screen, or has failed to load.
const hasScreen = async (terminal, loaded) => {
  let failure = null;
  loaded.catch((error) => (failure = error));
  while (terminal.setup === null) {
    if (failure !== null) throw failure;
    await sleep(POLL_MS);
  }
  return null;
};

/** An object that inherits from `proto`, with `props` as its own read-only properties. */
const inherit = (proto, props) =>
  Object.create(proto, Object.fromEntries(Object.entries(props).map(([key, value]) => [key, { value }])));

/** The whole app in a test world (docs/TESTING.md). It is loaded once it resolves, unless
 * `untilLoaded` is false: signing in holds the load up, and a test of it has to press keys then. */
const boot = async ({
  telegram,
  width = 80,
  height = 24,
  env = {},
  config = null,
  soundDevice = true,
  args = [],
  untilLoaded = true,
}) => {
  const home = await fsp.mkdtemp(path.join(os.tmpdir(), 'tuigram-test-'));
  const removeHome = () => fsp.rm(home, { recursive: true, force: true, maxRetries: 5 });
  if (config !== null) {
    const configDir = path.join(home, 'config', 'tuigram');
    await fsp.mkdir(configDir, { recursive: true });
    await fsp.writeFile(path.join(configDir, 'config.json'), JSON.stringify(config));
  }
  const { world, terminal, spawned, fetched, copied, clipboard, sound, videos } = await createTestWorld({
    telegram,
    width,
    height,
    soundDevice,
  });

  const logs = [];
  const log = (...args) => void logs.push(format(...args));
  const console = { log, error: log, warn: log, info: log, debug: log };

  const { promise: exited, resolve: exit } = Promise.withResolvers();
  // The app's `exit` listeners run when it exits, as the real process runs them: Crash.hard writes
  // its report from one. Its other listeners (uncaught errors) are left to the test runner.
  const exitListeners = [];
  // Not Object.assign: `process.stderr` is a getter with no setter, and assigning it throws.
  const testProcess = inherit(process, {
    env: {
      HOME: home,
      XDG_CONFIG_HOME: path.join(home, 'config'),
      XDG_DATA_HOME: path.join(home, 'data'),
      XDG_STATE_HOME: path.join(home, 'state'),
      XDG_CACHE_HOME: path.join(home, 'cache'),
      TERM: 'xterm-256color',
      TUIGRAM_API_ID: '1',
      TUIGRAM_API_HASH: 'test',
      ...env,
    },
    argv: [process.execPath, path.join(ROOT, 'bin', 'tuigram.js'), ...args],
    exit: (code = 0) => {
      for (const listener of exitListeners.splice(0)) listener(code);
      exit(code);
    },
    on: (event, listener) => {
      if (event === 'exit') exitListeners.push(listener);
      return testProcess;
    },
    once: (event, listener) => testProcess.on(event, listener),
    removeAllListeners: () => testProcess,
    stderr: { write: (chunk) => void logs.push(String(chunk)) },
  });
  const crashReport = (label, detail) => log(`crash: ${label}\n${detail}`);

  const context = await createContext({ world, console, process: testProcess, crashReport });
  const loaded = loadTree(context, { rootDir: ROOT }).then(() => null);
  try {
    const code = await Promise.race([untilLoaded ? loaded : hasScreen(terminal, loaded), exited]);
    if (code !== null) throw new Error(`tuigram exited with ${code} while starting:\n${logs.join('\n')}`);
  } catch (error) {
    await removeHome();
    throw error;
  }

  const frame = async () => {
    await terminal.setup.renderOnce();
    return terminal.setup.captureCharFrame();
  };

  // Renders until `check(frame)` holds (it may be async), so the app keeps running as it would on screen; throws
  // with the last frame and the log after a few seconds.
  const until = async (check, what) => {
    const deadline = Date.now() + WAIT_MS;
    for (;;) {
      const current = await frame();
      if (await check(current)) return current;
      if (Date.now() > deadline) throw new Error(`${what}:\n${current}\nlog:\n${logs.join('\n')}`);
      await sleep(POLL_MS);
    }
  };

  // The cell `text` starts at, or null unless it is in `frame` exactly once. A frame line holds a
  // wide character once, so its column is the width of what comes before it, not its index.
  const only = (frame, text) => {
    const cells = frame.split('\n').flatMap((line, y) => {
      const found = [];
      for (let index = line.indexOf(text); index !== -1; index = line.indexOf(text, index + 1)) {
        found.push({ x: context.Cells.width(line.slice(0, index)), y });
      }
      return found;
    });
    return cells.length === 1 ? cells[0] : null;
  };

  const cellOf = async (text) => {
    let cell = null;
    await until(
      (current) => {
        cell = only(current, text);
        return cell !== null;
      },
      `frame never showed ${JSON.stringify(text)} exactly once`,
    );
    return cell;
  };

  const app = {
    // The home folder: the XDG folders are in it, and the file picker starts there.
    home,
    telegram,
    spawned,
    fetched,
    copied,
    sound,
    videos,
    logs,
    // The code the app exits with, once it has.
    exited,
    // Puts `bytes` of type `mimeType` in the machine's clipboard, as another app copying them would.
    copy: (mimeType, bytes) => void (clipboard.held = { mimeType, bytes }),
    sandbox: context,
    frame,

    waitForFrame: (predicate) => until(predicate, 'frame never matched'),
    // What a real terminal reports, bit by bit, once the app has started.
    terminalReplies: (capabilities) => terminal.setup.renderer.emit('capabilities', capabilities),
    waitForText: (text) => until((current) => current.includes(text), `frame never showed ${JSON.stringify(text)}`),
    // For what the frame doesn't show, such as the fake Telegram's state or `app.focused()`.
    waitFor: async (condition) => {
      await until(() => condition(), 'condition never held');
    },

    // Selections, read from opentui's tree of elements (docs/TESTING.md, "Reading the selection").
    // The text in the focused element; in a chat, the selected message as written.
    focused: async () => {
      await terminal.setup.renderOnce();
      const element = terminal.setup.renderer.currentFocusedRenderable;
      return element === null ? null : textIn(element).join('\n');
    },
    // Until the focused element shows `text`: in a chat, until that message is the selected one.
    waitForFocused: (text) =>
      until(
        async () => {
          const focused = await app.focused();
          return focused === text;
        },
        `focus never reached ${JSON.stringify(text)}`,
      ),
    // Opens the first chat in the chat list with Enter, once the list has one, and waits until
    // `selected` is the selected message: the chat itself is open, not just its preview on screen.
    // Which message that is depends on the chat: its first unread one, or else its newest.
    openFirstChat: async ({ selected }) => {
      await until(async () => {
        const row = await app.selectedChat();
        return row !== null;
      }, 'the chat list never showed a chat');
      app.press('RETURN');
      await app.waitForFocused(selected);
    },
    // An element of the screen by its id, as opentui's tree has it: for what the frame can't
    // show in characters, such as which picture an image draws.
    element: async (id) => {
      await terminal.setup.renderOnce();
      return terminal.setup.renderer.root.findDescendantById(id) ?? null;
    },
    // What every picture on screen draws: a file's path, or the bytes of an image.
    pictures: async () => {
      const { ImageRenderable } = await import('@opentui/core');
      await terminal.setup.renderOnce();
      return picturesIn(terminal.setup.renderer.root, ImageRenderable);
    },
    // The selected chat's row in the chat list, its first line as shown: unread count, emoji, name.
    selectedChat: async () => {
      await terminal.setup.renderOnce();
      const list = terminal.setup.renderer.root.findDescendantById('dialogsList');
      if (list === undefined) throw new Error('no chat list: the app no longer has an element with id "dialogsList"');
      return list.getSelectedOption()?.name ?? null;
    },

    press: (key, modifiers) => terminal.setup.mockInput.pressKey(key, modifiers),
    type: (text) => terminal.setup.mockInput.typeText(text),
    click: async (text) => {
      const { x, y } = await cellOf(text);
      await terminal.setup.mockMouse.click(x, y);
    },
    clickAt: (x, y) => terminal.setup.mockMouse.click(x, y),
    doubleClick: async (text) => {
      const { x, y } = await cellOf(text);
      await terminal.setup.mockMouse.doubleClick(x, y);
    },
    rightClick: async (text) => {
      const { x, y } = await cellOf(text);
      await terminal.setup.mockMouse.click(x, y, context.tui.MouseButton.RIGHT);
    },
    scroll: async (text, direction) => {
      const { x, y } = await cellOf(text);
      await terminal.setup.mockMouse.scroll(x, y, direction);
    },
    scrollAt: (x, y, direction) => terminal.setup.mockMouse.scroll(x, y, direction),
    drag: (fromX, fromY, toX, toY) => terminal.setup.mockMouse.drag(fromX, fromY, toX, toY),

    stop: async () => {
      context.Crash.exit(null, 0);
      const exitCode = await exited;
      await removeHome();
      return exitCode;
    },
  };
  return app;
};

// Programs that read their command line as code. Text from a message must reach them through the
// environment, never as part of their arguments.
const SHELLS = new Set(['cmd', 'powershell']);

/** Everything a spawned program was handed: its arguments, then what was added to its environment. */
const handed = ({ args, env = {} }) => [...args, ...Object.values(env)];

/** The part of a spawn a shell would run as code: a shell's arguments, nothing for any other program. */
const shellCode = ({ cmd, args }) => (SHELLS.has(cmd) ? args.join(' ') : '');

module.exports = { boot, handed, shellCode };
