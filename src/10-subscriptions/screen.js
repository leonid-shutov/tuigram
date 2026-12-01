screen.renderer.on('focus', actions.windowFocus);
screen.renderer.on('blur', actions.windowBlur);
screen.renderer.on('resize', actions.repaintHints);
// A throw in a mouse handler: opentui catches it, and only prints it to its own console otherwise.
screen.renderer.on('handler:error', ({ error }) => ui.errors.report(Locale.t('Something went wrong.'), error));
OS.onWake(actions.restart);
