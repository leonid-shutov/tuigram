// The album place and, while a video plays, its player, in the bottom border.
/** @type {ViewerSelf['paintBottom']} */
() => {
  const bottom = [self.albumPlace, self.player].filter((part) => part !== '').join('  ');
  self.card.bottomTitle = bottom === '' ? '' : ` ${bottom} `;
};
