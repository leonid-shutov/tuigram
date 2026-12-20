// opentui decodes MP3 and FLAC itself, but plays a stream only from where it starts: to seek, a
// new stream starts at the frame the time falls in, which codec-parser finds. A FLAC stream opens
// with the header that says how to read its frames, so one from the middle gets it in front.
// Parsed a piece at a time, the event loop let in between: an hour of MP3 takes most of a second.
const CHUNK_BYTES = 1 << 20;

/** @type {typeof Sound.frames} */
async (file, format) => {
  const bytes = await node.fs.promises.readFile(file);
  const parser = new npm['codec-parser'](format === 'mp3' ? 'audio/mpeg' : 'audio/flac', { enableFrameCRC32: false });
  /** @type {import('codec-parser').CodecFrame[]} */
  const frames = [];
  /** @param {Iterator<import('codec-parser').CodecFrame | import('codec-parser').OggPage>} parsed */
  const take = (parsed) => {
    for (let step = parsed.next(); step.done !== true; step = parsed.next()) {
      // eslint-disable-next-line no-extra-parens -- JSDoc type-assertion cast, not redundant
      frames.push(/** @type {import('codec-parser').CodecFrame} */ (step.value));
    }
  };
  for (let at = 0; at < bytes.length; at += CHUNK_BYTES) {
    take(parser.parseChunk(bytes.subarray(at, at + CHUNK_BYTES)));
    await node.timers.promises.setImmediate();
  }
  take(parser.flush());
  if (frames.length === 0) throw new Error(`no ${format} audio in the file`);
  // A copy: a view would keep the whole file alive, when the frames are copies already.
  const head = format === 'flac' ? [new Uint8Array(bytes.subarray(0, bytes.indexOf(frames[0].data)))] : [];
  const sampleRate = frames[0].header.sampleRate;
  const last = frames[frames.length - 1];
  return {
    duration: (last.totalSamples + last.samples) / sampleRate,
    from: (seconds) => {
      const first = frames.findLastIndex((frame) => frame.totalSamples <= seconds * sampleRate);
      const rest = frames.slice(first).map((frame) => frame.data);
      return {
        seconds: frames[first].totalSamples / sampleRate,
        body: node.buffer.Buffer.concat([...head, ...rest]),
        options: { format },
      };
    },
  };
};
