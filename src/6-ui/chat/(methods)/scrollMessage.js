/** @type {ChatSection['scrollMessage']} */
(lines) => {
  const text = self.selectedText;
  if (text === null) return false;
  // `scrollY` clamps to the text's own `maxScrollY`, which is 0 unless the bubble's cap actually
  // cut it off — so a bubble that fits doesn't move, with nothing here to check for that.
  const { scrollY } = text;
  text.scrollY += lines;
  return text.scrollY !== scrollY;
};
