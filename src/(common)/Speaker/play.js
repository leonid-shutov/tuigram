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
async (sound, onEnd) => {
  // Seconds into the sound where the current stream began, and that stream: null while paused.
  let start = 0;
  /** @type {import('@opentui/core').AudioStream | null} */
  let stream = null;
  let starting = false;

  // A stream counts the engine's frames, at the engine's rate, whatever rate its sound has.
  const played = () => {
    if (stream === null) return start;
    const stats = stream.getStats();
    return Math.min(sound.duration, start + Number(stats.framesPlayed) / stats.sampleRate);
  };

  // Ends the stream but keeps the sound device, for a seek to start the next one on.
  const halt = () => {
    if (stream === null) return;
    start = played();
    stream.dispose();
    stream = null;
  };

  const pause = () => {
    halt();
    engine?.stop();
  };

  const end = () => {
    pause();
    start = sound.duration;
    onEnd();
  };

  const resume = async () => {
    if (stream !== null || starting) return;
    starting = true;
    try {
      const audio = startEngine();
      // All that is left, in one piece: opentui writes it out as fast as the device takes it.
      const part = sound.from(start);
      start = part.seconds;
      const body = (async function* () {
        yield part.body;
      })();
      const current = await audio.playStream(body, part.options);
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

  // While a stream is starting, it already took its part from the old position.
  /** @param {number} seconds */
  const seek = async (seconds) => {
    if (starting) return;
    const playing = stream !== null;
    halt();
    start = Math.min(Math.max(seconds, 0), sound.duration);
    if (start === sound.duration) return void end();
    if (playing) await resume();
  };

  await resume();
  return {
    duration: sound.duration,
    get position() {
      return played();
    },
    get paused() {
      return stream === null;
    },
    pause,
    resume,
    seek,
  };
};
