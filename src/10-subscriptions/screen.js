screen.renderer.on('focus', actions.windowFocus);
screen.renderer.on('blur', actions.windowBlur);
screen.renderer.on('resize', actions.repaintHints);
OS.onWake(actions.restart);
// Quitting stops it: what plays repaints its bubble, which a renderer gone can no longer draw.
screen.renderer.on('destroy', actions.stopPlaying);
