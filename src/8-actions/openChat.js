/** @type {Actions['openChat']} */
async (chatId) => {
  // A chat found by search may have no row in the folder on screen: an archived one, or one the
  // folder leaves out. Show the list it lives in first, so the selection lands on its row.
  if (!store.dialogs.inFolder(store.folders.selected).some((dialog) => dialog.chatId === chatId)) {
    store.folders.select(store.dialogs.isArchived(chatId) ? Folder.ARCHIVE.id : Folder.ALL.id);
  }
  ui.dialogs.select({ kind: 'chat', chatId });
  navigation.select('chat');
  if (store.chat.isOpen(chatId)) return;

  ui.messagePrompt.swap(store.chat.openChatId, chatId);
  const dialog = store.dialogs.find(chatId);
  if (dialog === null) Crash.hard(new Error(`dialog ${chatId} is not in the store`));
  // Ahead of the store, so a cached chat renders against a cleared selection.
  ui.chat.open();
  // The divider is taken now, before `readOpenChat` below reads the chat.
  store.chat.open(chatId, Dialog.inboxUnread(dialog));
  // Focus moved before the chat was open, and Esc closes only an open one.
  actions.repaintHints();
  // The stream only says when a presence changes: what it is now comes from asking.
  if (dialog.isUser) {
    messenger
      .getPresence(chatId)
      .then((presence) => store.peers.setPresence(chatId, presence))
      .catch((error) => Crash.soft(error));
  }

  if (store.chat.needsFirstPage(chatId)) {
    const spinner = ui.chat.spin();
    const loaded = await Result.fromPromise(actions.loadFirstPage(chatId));
    spinner.stop();
    if (!loaded.ok) return void ui.errors.report(Locale.t('Could not load the chat.'), loaded.error);
  } else {
    for (const message of store.chat.opened?.messages ?? []) {
      if (Message.isConfirmed(message)) actions.loadThumb(message);
    }
  }
  // Left while its page was in flight: the page is cached, but the chat on screen is another one.
  if (!store.chat.isOpen(chatId)) return;

  ui.chat.resume();
  actions.readOpenChat();
};
