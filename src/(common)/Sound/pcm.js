/** @type {typeof Sound.pcm} */
(samples, sampleRate) => ({
  duration: samples.length / sampleRate,
  from: (seconds) => {
    const offset = Math.min(Math.max(Math.round(seconds * sampleRate), 0), samples.length);
    const rest = samples.subarray(offset);
    return {
      seconds: offset / sampleRate,
      // A view needs its length: without one, it runs to the end of the buffer.
      body: new Uint8Array(rest.buffer, rest.byteOffset, rest.byteLength),
      options: { format: 'pcm', sampleFormat: 'f32le', sampleRate, channels: 1 },
    };
  },
});
