/** @type {Actions['openChat']} */
async (chatId) => {
  // A chat found by search may have no row in the folder on screen: an archived one, or one the
  // folder leaves out. Show the list it lives in first, so the selection lands on its row.
  if (!store.dialogs.inFolder(store.folders.selected).some((dialog) => dialog.chatId === chatId)) {
    store.folders.select(store.dialogs.isArchived(chatId) ? Folder.ARCHIVE.id : Folder.ALL.id);
  }
  /** @type {Place} */
  const place = { kind: 'chat', chatId };
  ui.dialogs.select(place);
  navigation.select('chat');
  if (store.chat.isOpen(place)) return;

  const dialog = store.dialogs.find(chatId);
  if (dialog === null) Crash.hard(new Error(`dialog ${chatId} is not in the store`));
  // The stream only says when a presence changes: what it is now comes from asking.
  if (dialog.isUser) {
    messenger
      .getPresence(chatId)
      .then((presence) => store.peers.setPresence(chatId, presence))
      .catch((error) => Crash.soft(error));
  }
  // The divider is taken now, before `enter` reads the chat.
  await actions.enter(place, Dialog.inboxUnread(dialog));
};
