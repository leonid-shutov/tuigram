/** @type {Record<import('../../../../types/domain').Stream, string>} */
const GLYPHS = { news: '📰' };

/** @type {typeof Emoji.ofStream} */
(stream) => GLYPHS[stream];
