// Telegram records a voice message as Ogg Opus, and opentui's audio plays no Opus: libopus, as
// WASM, turns it into the PCM it does play. In a worker thread: a long message takes the better
// part of a second to decode. Always to mono, which libopus mixes a stereo recording down to.
/** @type {typeof Voice.decode} */
async (file) => {
  const bytes = await node.fs.promises.readFile(file);
  const parser = new npm['codec-parser']('application/ogg', { enableFrameCRC32: false });
  // eslint-disable-next-line no-extra-parens -- JSDoc type-assertion cast, not redundant
  const pages = /** @type {import('codec-parser').OggPage[]} */ (parser.parseAll(bytes));
  const frames = pages.flatMap((page) => page.codecFrames);
  if (frames.length === 0) throw new Error('no Opus audio in the file');
  // eslint-disable-next-line no-extra-parens -- JSDoc type-assertion cast, not redundant
  const header = /** @type {import('codec-parser').OpusHeader} */ (frames[0].header);
  const decoder = new npm['opus-decoder'].OpusDecoderWebWorker({ channels: 1, preSkip: header.preSkip });
  try {
    await decoder.ready;
    const decoded = await decoder.decodeFrames(frames.map((frame) => frame.data));
    // The last frame is decoded whole, past where the recording ends: the last page says where.
    const length = Math.min(decoded.samplesDecoded, pages[pages.length - 1].totalSamples);
    return { samples: decoded.channelData[0].subarray(0, length), sampleRate: decoded.sampleRate };
  } finally {
    await decoder.free();
  }
};
