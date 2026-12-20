const BAR_CELLS = 12;
// The icon is what Enter does, as on Telegram's button: a pause while it plays, ▶ while paused.
// ▶ and ⏸ have emoji forms: a font without them gets a colour emoji squeezed into a cell. U+FE0E
// asks for ▶ as text; ⏸ is too rare in fonts for that, so the pause is ▌▌, block elements that
// terminals draw themselves. Both two cells, so the bubble keeps its width.
const PLAY = '▶\uFE0E ';
const PAUSE = '▌▌';

/** @type {Actions['repaintPlayer']} */
() => {
  const sound = store.player.sound;
  if (sound === null || sound.track === null) return;
  const track = sound.track;
  const filled = track.duration > 0 ? Math.round((track.position / track.duration) * BAR_CELLS) : 0;
  const bar = '━'.repeat(filled) + '─'.repeat(BAR_CELLS - filled);
  const time = `${Media.time(track.position)} / ${Media.time(track.duration)}`;
  const line = `${track.paused ? PLAY : PAUSE} ${bar} ${time}`;
  // A voice message's label is only its length, which the line says better; a song's names it.
  const media = sound.media;
  ui.chat.paintPlayer(sound.key, media.type === 'voice' ? `🎤 ${line}` : `${Media.label(media)}\n${line}`);
};
