/** @type {Commands} */
({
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
  // To the chat, not back: after the list of keys, back is the list.
  'viewer.close': { title: 'Close', priority: 'obvious', run: () => navigation.select('chat') },
});
