// Terminal cells are about twice as tall as wide.
const CELL_TALLNESS = 2;

/** @type {ViewerSection['show']} */
(message, medium, source) => {
  const media = message.media;
  self.albumPlace = media.length > 1 ? `‹ ${media.indexOf(medium) + 1}/${media.length} ›` : '';
  self.paintBottom();
  const shaped = medium.width > 0 && medium.height > 0;
  self.card.aspectRatio = shaped ? (medium.width / medium.height) * CELL_TALLNESS : undefined;
  self.image.source = source ?? undefined;
};
