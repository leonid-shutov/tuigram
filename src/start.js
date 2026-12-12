process.removeAllListeners('uncaughtException');
process.removeAllListeners('unhandledRejection');
process.on('uncaughtException', (error) => Crash.hard(error, 'uncaught exception'));
process.on('unhandledRejection', (reason) => Crash.hard(reason, 'unhandled rejection'));

ui[navigation.selected].focus();
actions.repaintHints();

auth.signIn.ready.then(() => {
  actions.loadDialogs();
  actions.loadFolders();
  void actions.checkNews();
});

actions.checkUpdate();
void actions.pruneCache();
