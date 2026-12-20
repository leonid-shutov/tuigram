/** @type {Actions['repaintPlayer']} */
() => {
  const track = store.player.voice?.track ?? null;
  if (track === null) return void ui.chat.paintPlayer('');
  ui.chat.paintPlayer(`${track.paused ? '⏸' : '▶'} ${Media.time(track.position)} / ${Media.time(track.duration)}`);
};
