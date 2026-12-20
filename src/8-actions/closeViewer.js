// Its video stops with it. Behind the list of keys the viewer is only hidden, and plays on.
/** @type {Actions['closeViewer']} */
() => {
  const playing = store.player.playing;
  if (playing !== null && Media.playable(playing.media) === 'video') actions.stopPlaying();
  navigation.select('chat');
};
