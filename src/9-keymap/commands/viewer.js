const SKIP_SECONDS = 5;

/** @type {Commands} */
({
  // Opening it again is what pauses a video or goes on; a photo it would only redraw.
  'viewer.play': {
    title: 'Play or pause',
    hint: false,
    run: () => {
      const medium = ui.chat.selectedMedium;
      if (medium === null || !Media.isFile(medium) || Media.playable(medium) !== 'video') return false;
      void actions.openViewer();
      return true;
    },
  },
  // While a video is in the viewer, h and l skip through it; else they flip the album.
  'viewer.seekForward': { title: 'Skip 5 s forward', hint: false, run: () => actions.seekPlaying(SKIP_SECONDS) },
  'viewer.seekBack': { title: 'Skip 5 s back', hint: false, run: () => actions.seekPlaying(-SKIP_SECONDS) },
  'viewer.albumNext': {
    title: 'Next picture in album',
    hint: 'Next pic',
    priority: 'essential',
    run: () => actions.flipViewer(1),
  },
  'viewer.albumPrevious': {
    title: 'Previous picture in album',
    hint: 'Prev pic',
    priority: 'essential',
    pair: { with: 'viewer.albumNext', hint: 'Album' },
    run: () => actions.flipViewer(-1),
  },
  // Seen in a terminal without pictures, the viewer is only a mosaic.
  'viewer.openOutside': {
    title: 'Open in default app',
    hint: 'Default app',
    priority: 'essential',
    run: () => actions.openOutside(),
  },
  // To the chat, not back: after the list of keys, back is the list.
  'viewer.close': { title: 'Close', priority: 'obvious', run: () => actions.closeViewer() },
});
