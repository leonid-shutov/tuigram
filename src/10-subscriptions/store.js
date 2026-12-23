// Every spot on screen has one repaint, subscribed to each store it reads.
store.dialogs.on('change', actions.repaintDialogs);
store.folders.on('change', actions.repaintDialogs);

store.chat.on('change', actions.repaintChat);
store.dialogs.on('change', actions.repaintChat);

store.chat.on('change', actions.repaintChatTitle);
store.dialogs.on('change', actions.repaintChatTitle);

store.chat.on('change', actions.repaintPresence);
store.peers.on('change', actions.repaintPresence);

store.chat.on('change', actions.repaintHints);

// Not repaints. Telegram's changes come for the group of the thread on screen.
store.chat.on('change', actions.watchThread);
// The folder list follows the dialogs, the archive in it while it has a chat.
store.dialogs.on('change', actions.followArchive);
