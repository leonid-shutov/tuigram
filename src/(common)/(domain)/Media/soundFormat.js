// What the app plays itself: anything else opens in the system's player. Telegram records voice
// messages as Ogg Opus, and opentui decodes MP3 and FLAC.
/** @type {Record<string, 'mp3' | 'flac'>} */
const FORMATS = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/flac': 'flac', 'audio/x-flac': 'flac' };

/** @type {typeof Media.soundFormat} */
(media) => {
  if (media.type === 'voice') return 'opus';
  if (media.type !== 'audio') return null;
  return FORMATS[media.mimeType] ?? null;
};
