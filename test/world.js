'use strict';

const { EventEmitter } = require('node:events');

// A program that starts and exits 0 on the next turn, whatever it was asked to run.
const finishedChild = () => {
  const child = new EventEmitter();
  child.unref = () => child;
  setImmediate(() => child.emit('exit', 0));
  return child;
};

// A request that fails on the next turn, as with no network: what Fetch.once resolves `null` for.
const failedRequest = (url) => {
  const request = new EventEmitter();
  request.destroy = () => request;
  setImmediate(() => request.emit('error', new Error(`no network in tests: ${url}`)));
  return request;
};

// The rate a real engine mixes at; the voice fixture is recorded at it too.
const ENGINE_RATE = 48000;

// A sound device that plays nothing: it keeps each stream, read to the end, and plays it only as
// far as a test says. With no device, the engine fails to start, as opentui's does.

const createSound = (device) => {
  const streams = [];
  let started = false;
  const engine = {
    isStarted: () => started,
    start: () => {
      if (!device) throw new Error('no sound device in this test');
      started = true;
      return true;
    },
    stop: () => {
      started = false;
      return true;
    },
    // PCM is kept as frames; MP3 and FLAC, which this engine can't decode, as their bytes.
    playStream: async (body, { format, sampleRate, channels }) => {
      const stream = new EventEmitter();
      const record = {
        format,
        sampleRate,
        channels,
        frames: 0,
        bytes: Buffer.alloc(0),
        played: 0,
        disposed: false,
        stream,
      };
      for await (const chunk of body) {
        if (format === 'pcm') record.frames += chunk.byteLength / Float32Array.BYTES_PER_ELEMENT / channels;
        else record.bytes = Buffer.concat([record.bytes, chunk]);
      }
      if (format !== 'pcm') record.frames = Infinity;
      // Counted at the engine's rate, as opentui's streams are.
      stream.getStats = () => ({ framesPlayed: BigInt(record.played), sampleRate: ENGINE_RATE });
      stream.dispose = () => {
        record.disposed = true;
      };
      streams.push(record);
      return stream;
    },
  };
  const playing = () => streams.findLast((record) => !record.disposed) ?? null;
  return {
    engine,
    streams,
    playing,
    // As far as `seconds` into the stream playing, or to its end, which it then reports. An MP3
    // or FLAC stream has no end here short of the default.
    play: (seconds = Infinity) => {
      const record = playing();
      if (seconds * ENGINE_RATE < record.frames) return void (record.played = Math.round(seconds * ENGINE_RATE));
      if (record.frames !== Infinity) record.played = record.frames;
      record.stream.emit('ended');
    },
  };
};

/** The test version of bin/world.js: nothing spawned or fetched leaves the process. */
const createTestWorld = async ({ telegram, width, height, soundDevice = true }) => {
  const { createTestRenderer } = await import('@opentui/core/testing');
  // The test renderer's setup (frame capture, mock keys), once the app has asked for it.
  const terminal = { setup: null };
  const spawned = [];
  const fetched = [];
  const copied = [];
  // The host clipboard, holding what the test put in it: `{ mimeType, bytes }`, or null for nothing.
  const clipboard = { held: null };
  const sound = createSound(soundDevice);
  // Real videos, decoded and drawn, but never with sound: a test opens no sound device. Each keeps
  // whether the app asked for its sound.
  const { VideoRenderable } = await import('@opentui/core');
  const videos = [];
  class TestVideo extends VideoRenderable {
    constructor(ctx, options) {
      super(ctx, { ...options, audio: false });
      videos.push({ audio: options.audio, video: this });
    }
  }

  const world = {
    terminal: {
      createRenderer: async (config) => {
        terminal.setup = await createTestRenderer({ ...config, width, height });
        const { renderer } = terminal.setup;
        // A terminal with a clipboard, whose writes are kept instead of sent.
        renderer.isOsc52Supported = () => true;
        renderer.copyToClipboardOSC52 = (text) => {
          copied.push(text);
          return true;
        };
        return renderer;
      },
    },
    telegram: { Client: telegram.Client },
    audio: { create: () => sound.engine },
    video: { Renderable: TestVideo },
    clipboard: {
      create: () => ({
        read: async ({ preferredTypes }) => {
          const { held } = clipboard;
          if (held === null || !preferredTypes.includes(held.mimeType)) return { status: 'empty' };
          return { status: 'read', representation: held };
        },
      }),
    },
    spawn: (cmd, args, options) => {
      // Copied out of the sandbox's realm (docs/TESTING.md, Gotchas).
      const record = { cmd, args: [...args] };
      // Only what the app added to the environment, not the whole of it.
      const added = Object.entries(options?.env ?? {}).filter(([name, value]) => process.env[name] !== value);
      if (added.length > 0) record.env = Object.fromEntries(added);
      spawned.push(record);
      return finishedChild();
    },
    https: {
      get: (url) => {
        fetched.push(String(url));
        return failedRequest(url);
      },
    },
  };

  return { world, terminal, spawned, fetched, copied, clipboard, sound, videos };
};

module.exports = { createTestWorld };
