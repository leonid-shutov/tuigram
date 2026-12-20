// Over the whole app but the hint bar, half-dark, so the app stays in sight, dimmed, around the
// photo.
const SHADE = tui.RGBA.fromInts(0, 0, 0, 140);

Box({
  id: 'viewer',
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: config.hints ? 1 : 0,
  zIndex: 1000,
  visible: false,
  focusable: true,
  backgroundColor: SHADE,
  justifyContent: 'center',
  alignItems: 'center',
  children: [self.card],
});
