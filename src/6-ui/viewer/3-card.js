// The photo's own shape, set by `show`, as large as fits in 85% of the app each way. Never so
// narrow that the album place, "‹ 10/12 ›", is left out: a border title wider than its border is
// not drawn at all. A picture narrower than that letterboxes.
Box({
  width: '85%',
  maxHeight: '85%',
  minWidth: 16,
  flexDirection: 'column',
  backgroundColor: config.theme.bg,
  borderStyle: config.theme.borderStyle,
  customBorderChars: config.theme.borderChars,
  borderColor: config.theme.accent,
  titleColor: config.theme.accent,
  bottomTitleAlignment: 'center',
  children: [self.image],
});
