/** @type {Actions['openStream']} */
async (stream) => {
  ui.dialogs.select({ kind: 'stream', stream });
  navigation.select('chat');
  if (store.chat.isOpen(stream)) return;

  ui.messagePrompt.swap(store.chat.openChatId, null);
  ui.chat.open();
  store.chat.openStream(stream);
  actions.repaintHints();

  const spinner = ui.chat.spin();
  const loaded = await Result.fromPromise(actions.loadFirstPosts(stream));
  spinner.stop();
  if (!loaded.ok) return void ui.errors.report(Locale.t('Could not load the news.'), loaded.error);
  // Left while its page was in flight.
  if (!store.chat.isOpen(stream)) return;
  ui.chat.resume();
};
