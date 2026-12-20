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

// opentui's streams can neither pause nor seek: a pause ends the stream, and going on starts a new
// one from there. A paused track holds nothing, so stopping one is just pausing it.
/** @type {typeof Speaker.play} */
async ({ samples, sampleRate }, onEnd) => {
  // The samples played before the current stream began, and that stream: null while paused.
  let offset = 0;
  /** @type {import('@opentui/core').AudioStream | null} */
  let stream = null;
  let starting = false;

  const played = () =>
    stream === null ? offset : Math.min(samples.length, offset + Number(stream.getStats().framesPlayed));

  const pause = () => {
    if (stream === null) return;
    offset = played();
    stream.dispose();
    stream = null;
    engine?.stop();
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
        if (stream !== current) return;
        pause();
        offset = samples.length;
        onEnd();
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
  };
};
