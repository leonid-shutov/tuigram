// One engine for the app, made on the first sound and started only while a sound plays: a started
// engine holds the sound device. Where there is no device, starting fails, with ALSA's complaints
// written straight over the screen; the failure is kept, so that happens once.
/** @type {import('@opentui/core').Audio | null} */
let engine = null;
/** @type {unknown} */
let failure = null;

const startEngine = () => {
  if (failure !== null) throw failure;
  try {
    engine ??= world.audio.create();
    if (!engine.start()) throw new Error('the sound device did not start');
    return engine;
  } catch (error) {
    failure = error;
    screen.repaint();
    throw error;
  }
};

// opentui's streams can neither pause nor seek: a pause or a seek ends the stream, and a new one
// starts from there. A paused track holds nothing, so stopping one is just pausing it.
/** @type {typeof Speaker.play} */
async ({ samples, sampleRate }, onEnd) => {
  // The samples played before the current stream began, and that stream: null while paused.
  let offset = 0;
  /** @type {import('@opentui/core').AudioStream | null} */
  let stream = null;
  let starting = false;

  const played = () =>
    stream === null ? offset : Math.min(samples.length, offset + Number(stream.getStats().framesPlayed));

  // Ends the stream but keeps the sound device, for a seek to start the next one on.
  const halt = () => {
    if (stream === null) return;
    offset = played();
    stream.dispose();
    stream = null;
  };

  const pause = () => {
    halt();
    engine?.stop();
  };

  const end = () => {
    pause();
    offset = samples.length;
    onEnd();
  };

  const resume = async () => {
    if (stream !== null || starting) return;
    starting = true;
    try {
      const audio = startEngine();
      // All that is left, in one piece: opentui writes it out as fast as the device takes it.
      const rest = samples.subarray(offset);
      const body = (async function* () {
        yield new Uint8Array(rest.buffer, rest.byteOffset, rest.byteLength);
      })();
      const current = await audio.playStream(body, { format: 'pcm', sampleFormat: 'f32le', sampleRate, channels: 1 });
      const finish = () => {
        if (stream === current) end();
      };
      current.on('ended', finish);
      current.on('error', (error) => {
        console.log('[speaker] stream failed:', error.message);
        finish();
      });
      stream = current;
    } finally {
      starting = false;
    }
  };

  // While a stream is starting, it already took its samples from the old offset.
  /** @param {number} seconds */
  const seek = async (seconds) => {
    if (starting) return;
    const playing = stream !== null;
    halt();
    offset = Math.min(Math.max(Math.round(seconds * sampleRate), 0), samples.length);
    if (offset === samples.length) return void end();
    if (playing) await resume();
  };

  await resume();
  return {
    duration: samples.length / sampleRate,
    get position() {
      return played() / sampleRate;
    },
    get paused() {
      return stream === null;
    },
    pause,
    resume,
    seek,
  };
};
