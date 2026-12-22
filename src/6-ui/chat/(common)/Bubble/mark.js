// The mark is the border's weight, which the cursor's colour never hides; its colour shows only
// away from the cursor. Every style is one cell wide, so marking moves nothing.
const { borderStyle, borderChars } = config.theme;
const MARKED_STYLE = borderStyle === 'heavy' ? 'double' : 'heavy';
const MARKED_CHARS = borderChars && {
  ...borderChars,
  topLeft: '#',
  topRight: '#',
  bottomLeft: '#',
  bottomRight: '#',
  horizontal: '=',
  vertical: '#',
};

/** @type {typeof Bubble.mark} */
(view, marked) => {
  view.marked = marked;
  const { box } = view;
  box.borderColor = marked ? config.theme.marked : Bubble.borderColor(view.message);
  box.borderStyle = marked ? MARKED_STYLE : borderStyle;
  const chars = marked ? MARKED_CHARS : borderChars;
  if (chars) box.customBorderChars = chars;
};
