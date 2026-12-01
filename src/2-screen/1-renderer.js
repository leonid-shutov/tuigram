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
  onDestroy: () => Crash.exit(null, 0),
});
