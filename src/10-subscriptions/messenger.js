messenger.dispatcher.onError((error) => {
  ui.errors.report(Locale.t('Something went wrong.'), error);
  return true;
});

void messenger.onNewMessage(actions.receiveMessage);
void messenger.onComment(actions.receiveComment);
void messenger.onEditMessage(actions.messageEdited);
void messenger.onReactions(actions.reactionsChanged);
void messenger.onHistoryRead(actions.historyRead);
void messenger.onDeleteMessage(actions.messagesDeleted);
void messenger.onPresenceUpdate(actions.presenceUpdate);
void messenger.onUserTyping(actions.userTyping);
void messenger.onFoldersChange(actions.loadFolders);
