const BAR_CELLS = 12;
// The icon is what Enter does, as on Telegram's button: a pause while it plays, ▶ while paused.
// ▶ and ⏸ have emoji forms: a font without them gets a colour emoji squeezed into a cell. U+FE0E
// asks for ▶ as text; ⏸ is too rare in fonts for that, so the pause is ▌▌, block elements that
// terminals draw themselves. Both two cells, so the bubble keeps its width.
const PLAY = '▶\uFE0E ';
const PAUSE = '▌▌';

/** @type {Actions['repaintPlayer']} */
() => {
  const playing = store.player.playing;
  if (playing === null || playing.track === null) return;
  const track = playing.track;
  const filled = track.duration > 0 ? Math.round((track.position / track.duration) * BAR_CELLS) : 0;
  const bar = '━'.repeat(filled) + '─'.repeat(BAR_CELLS - filled);
  const time = `${Media.time(track.position)} / ${Media.time(track.duration)}`;
  const line = `${track.paused ? PLAY : PAUSE} ${bar} ${time}`;
  // A song's label names it, so the player goes under it; a voice or video message's or a GIF's is
  // only its length, which the line says better.
  const media = playing.media;
  if (media.type === 'audio') return void ui.chat.paintPlayer(playing.key, `${Media.label(media)}\n${line}`);
  if (media.type === 'voice') return void ui.chat.paintPlayer(playing.key, `🎤 ${line}`);
  if (Media.playable(media) === 'video') return void ui.viewer.paintPlayer(line);
  ui.chat.paintPlayer(playing.key, `${media.type === 'video' && media.isRound ? '🎥' : '🎬'} ${line}`);
};
