// Like a chat with nothing in it yet: a stream has no count and no preview.
/** @type {typeof Option.ofStream} */
(stream, glyph) => {
  const gutter = glyph === null ? '' : `${glyph} `;
  return {
    place: { kind: 'stream', stream },
    name: Cells.clip(`${' '.repeat(Option.COLUMN)}${gutter}${Stream.title(stream)}`, Option.width()),
    description: '',
    marker: '',
    isMuted: false,
  };
};
