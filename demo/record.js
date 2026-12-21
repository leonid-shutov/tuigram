'use strict';

// Records the README / Reddit demo: `npm run demo:record`. Writes docs/demo.gif, and an MP4 for
// sites that play video better than GIFs (its path is printed).
//
// The demo (demo/run.js, playing demo/scene.js) runs in a real kitty, so photos draw as pixels
// through kitty's graphics protocol. kitty sits on a virtual X display (xvfb-run) that only exists
// in memory: nothing opens on the desktop, and the recording looks the same on any machine. Keys
// go in through kitty's remote control; ffmpeg films the display; gifski makes the GIF.
//
// The app's notifications are in the picture too: dunst draws them on the same display. It sits on
// a D-Bus of this run's own (dbus-run-session, demo/bus.conf), which can't start any service, so
// nothing reaches the desktop's bus, its notification daemon or its portals.
//
// The script starts itself again inside both. They take the display and the bus down when it
// ends, however it ends, and with them everything it started there.
//
// Needs xvfb-run, kitty, dbus-run-session, dunst, ffmpeg, gifski, and the CaskaydiaMono Nerd Font.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');
const { SETUP, SCENE } = require('./scene.js');

const ROOT = path.join(__dirname, '..');
const GIF = path.join(ROOT, 'docs', 'demo.gif');
const INSIDE = '--inside';

// Twice the size of the GIF, so text stays sharp once scaled down.
const WIDTH = 2400;
const HEIGHT = 1440;
const GIF_WIDTH = 1600;
const FPS = 30;
const GIF_FPS = 15;
// kitty's own background, the default theme's (aqua-lime): the sliver below the last row, where
// the cell grid doesn't divide the height, then matches the app.
const GROUND = '#041016';
// kitty here doesn't redraw once a large image has finished arriving: the app has sent the photo
// and its placement, yet it shows only at kitty's next redraw of its own, such as the one a key
// press causes (shown on 2026-11-14 with a byte replay; whether a desktop kitty does the same is
// open). So from launch, kitty is asked to redraw at this interval, by re-setting its background
// to the colour it already has: nothing reaches the app, and the scene needs no extra keys. Starting
// before the camera has a photo loaded off camera already on screen in the first frame.
const REDRAW = 250;
// The chat list's first chat (demo/fixtures.js): the app has started once it shows.
const STARTED = 'Dev Team';
const TYPING = 70;

const need = ['xvfb-run', 'kitty', 'dbus-run-session', 'dunst', 'dunstctl', 'ffmpeg', 'gifski'];

const has = (command) => spawnSync('sh', ['-c', `command -v ${command}`], { stdio: 'ignore' }).status === 0;

const waitFor = async (check, what, timeout = 10_000) => {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    if (check()) return;
    await sleep(100);
  }
  throw new Error(`record: timed out waiting for ${what}`);
};

const run = (command, args) => {
  execFileSync(command, args, { stdio: ['ignore', 'ignore', 'inherit'] });
};

/** This script again, on a display and a bus of its own. */
const isolate = () => {
  const missing = need.filter((command) => !has(command));
  if (missing.length > 0) throw new Error(`record: install ${missing.join(', ')} first`);
  // A clean environment: nothing of this terminal's (TMUX, TERM, WAYLAND_DISPLAY, its D-Bus) may
  // change how the app inside kitty draws, or where its notifications go.
  const env = {
    HOME: os.homedir(),
    PATH: process.env.PATH,
    USER: os.userInfo().username,
    LANG: process.env.LANG ?? 'C.UTF-8',
  };
  const screen = `-screen 0 ${WIDTH}x${HEIGHT}x24 -nolisten tcp`;
  const bus = `--config-file=${path.join(__dirname, 'bus.conf')}`;
  const args = ['-a', '-s', screen, 'dbus-run-session', bus, process.execPath, __filename, INSIDE];
  process.exitCode = spawnSync('xvfb-run', args, { env, stdio: 'inherit' }).status ?? 1;
};

const film = async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'tuigram-record-'));
  const raw = path.join(work, 'raw.mkv');
  const mp4 = path.join(work, 'demo.mp4');
  const socket = `unix:@tuigram-record-${process.pid}`;
  const env = { ...process.env, KITTY_DISABLE_WAYLAND: '1' };

  const dunst = spawn('dunst', ['-config', path.join(__dirname, 'dunstrc')], { env, stdio: 'ignore' });
  // --config NONE: none of this machine's kitty.conf; every setting the look depends on is here.
  const options = [
    'font_family=CaskaydiaMono Nerd Font Mono',
    'font_size=24',
    `background=${GROUND}`,
    'window_padding_width=0',
    'placement_strategy=top-left',
    `initial_window_width=${WIDTH}`,
    `initial_window_height=${HEIGHT}`,
    'remember_window_size=no',
    'cursor_blink_interval=0',
    'enable_audio_bell=no',
    'confirm_os_window_close=0',
    'allow_remote_control=yes',
  ];
  const kittyArgs = ['--config', 'NONE', '--listen-on', socket, '--directory', ROOT];
  for (const option of options) kittyArgs.push('-o', option);
  // node itself, not npm: kitty's window then knows the app's pid, which the scene's cues go to.
  const demo = [process.execPath, '--experimental-ffi', '--disable-warning=ExperimentalWarning'];
  demo.push(path.join(__dirname, 'run.js'), '--scene');
  const kitty = spawn('kitty', [...kittyArgs, ...demo], { env, stdio: 'ignore' });
  const kittyExited = once(kitty, 'exit');
  let camera = null;
  const redraw = setInterval(() => {
    spawn('kitty', ['@', '--to', socket, 'set-colors', `background=${GROUND}`], { stdio: 'ignore' });
  }, REDRAW);

  const kitten = (...args) =>
    execFileSync('kitty', ['@', '--to', socket, ...args], { encoding: 'utf8', stdio: 'pipe' });
  const screen = () => {
    try {
      return kitten('get-text');
    } catch {
      return ''; // kitty isn't listening yet
    }
  };

  try {
    await waitFor(() => screen().includes(STARTED), 'the demo to start', 30_000);
    const [{ tabs }] = JSON.parse(kitten('ls'));
    const app = tabs[0].windows[0].pid;

    const play = async (steps) => {
      for (const step of steps) {
        if (step.wait !== undefined) await sleep(step.wait);
        if (step.key !== undefined) kitten('send-key', step.key);
        if (step.cue) process.kill(app, 'SIGUSR2');
        if (step.dismiss) run('dunstctl', ['close-all']);
        if (step.type !== undefined) {
          for (const character of step.type) {
            kitten('send-text', '--', character);
            await sleep(step.speed ?? TYPING);
          }
        }
      }
    };
    await play(SETUP);

    const ffmpegArgs = ['-loglevel', 'error', '-y', '-f', 'x11grab', '-framerate', String(FPS)];
    ffmpegArgs.push('-video_size', `${WIDTH}x${HEIGHT}`, '-i', env.DISPLAY);
    // Lossless, in full colour: the encodes below are what lose anything.
    ffmpegArgs.push('-c:v', 'libx264rgb', '-preset', 'ultrafast', '-crf', '0', raw);
    camera = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'ignore', 'inherit'] });
    const filmed = once(camera, 'exit');
    await sleep(300);

    await play(SCENE);

    // ffmpeg finishes the file on `q`; a kill would leave it without an index.
    camera.stdin.end('q');
    await filmed;
    const last = SCENE.findLast((step) => step.shows !== undefined).shows;
    if (!screen().includes(last)) throw new Error(`record: the scene never got to ${JSON.stringify(last)}`);
    // Quit as a user would, so the demo removes its temp home on the way out.
    kitten('send-key', 'ctrl+c');
    await Promise.race([kittyExited, sleep(5000)]);

    const gifArgs = ['--quiet', '--fps', String(GIF_FPS), '--quality', '90', '--width', String(GIF_WIDTH)];
    run('gifski', [...gifArgs, '-o', GIF, raw]);
    const scale = `scale=${GIF_WIDTH}:-2:flags=lanczos`;
    const mp4Args = ['-loglevel', 'error', '-y', '-i', raw, '-vf', scale, '-c:v', 'libx264', '-crf', '18'];
    run('ffmpeg', [...mp4Args, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
    fs.rmSync(raw);
    process.stdout.write(`${path.relative(ROOT, GIF)}\n${mp4}\n`);
  } finally {
    clearInterval(redraw);
    // Whatever is still running, so this process can exit and take the display and the bus down.
    for (const child of [camera, kitty, dunst]) child?.kill();
  }
};

if (process.argv.includes(INSIDE)) void film();
else isolate();
