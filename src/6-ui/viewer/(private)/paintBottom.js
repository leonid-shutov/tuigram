// The album place and, while a video plays, its player, in the bottom border. A border title wider
// than its border is not drawn at all, so the card is kept wide enough for it: a narrower picture
// letterboxes. The title needs its corners and a border cell on each side.
/** @type {ViewerSelf['paintBottom']} */
() => {
  const bottom = [self.albumPlace, self.player].filter((part) => part !== '').join('  ');
  const title = bottom === '' ? '' : ` ${bottom} `;
  self.card.bottomTitle = title;
  self.card.minWidth = Cells.width(title) + 4;
};
