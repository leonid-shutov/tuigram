// The photo's own shape, set by `show`, as large as fits in 85% of the app each way, and never
// narrower than its bottom title, set by `paintBottom`.
Box({
  width: '85%',
  maxHeight: '85%',
  flexDirection: 'column',
  backgroundColor: config.theme.bg,
  borderStyle: config.theme.borderStyle,
  customBorderChars: config.theme.borderChars,
  borderColor: config.theme.accent,
  titleColor: config.theme.accent,
  bottomTitleAlignment: 'center',
  children: [self.image],
});
