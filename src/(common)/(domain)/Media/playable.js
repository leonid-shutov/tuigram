// What the app plays itself: anything else opens in the system's player. Telegram records voice
// messages as Ogg Opus, video messages as MP4, and sends GIFs as silent MP4; opentui decodes MP3
// and FLAC, and plays MP4, but not a GIF file itself.
/** @type {Record<string, 'mp3' | 'flac'>} */
const FORMATS = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/flac': 'flac', 'audio/x-flac': 'flac' };

/** @type {typeof Media.playable} */
(media) => {
  if (media.type === 'voice') return 'opus';
  if (media.type === 'video') {
    if (media.isRound) return 'round';
    return media.isAnimation && media.mimeType === 'video/mp4' ? 'gif' : null;
  }
  if (media.type !== 'audio') return null;
  return FORMATS[media.mimeType] ?? null;
};
