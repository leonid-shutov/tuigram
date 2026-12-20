world.terminal.createRenderer({
  exitOnCtrlC: true,
  openConsoleOnError: false,
  backgroundColor: config.theme.bg,
  useMouse: config.mouse,
  // Focus moves only through `navigation.select`, for a click as for a key. opentui's own
  // focus-on-click moved the keys to a section the screen didn't show as selected.
  autoFocus: false,
  // Nothing reacts to hover, so the terminal reports clicks, drags and the wheel only.
  enableMouseMovement: false,
  // A local kitty reads images from temporary files: a playing video then costs a fraction of the
  // CPU and terminal traffic of base64 inline. opentui falls back to inline over ssh, tmux, Windows.
  kittyImageTransport: 'file',
  onDestroy: () => Crash.exit(null, 0),
});
