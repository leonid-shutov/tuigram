/** @type {Actions['sendFile']} */
async (filePath, replyTo = null) => {
  const place = store.chat.place;
  if (place === null) return;
  const chatId = Place.recipient(place);
  if (chatId === null) return;

  const fileName = node.path.basename(filePath);
  const quoted = replyTo === null ? null : { id: replyTo, ...Message.quote(store.chat.findConfirmed(chatId, replyTo)) };
  const pending = Message.pending(
    '',
    [{ type: 'document', fileId: '', fileKey: '', fileName, mimeType: 'application/octet-stream' }],
    quoted,
  );
  // Writing to the chat answers what was new in it, as in Telegram's own clients.
  store.chat.dismissInboxUnread();
  store.chat.append(place, pending);
  ui.chat.selectLast();

  const answering = replyTo ?? Place.threadIdOf(place);
  const sent = await Result.fromPromise(messenger.sendFile(chatId, filePath, { replyTo: answering ?? undefined }));
  if (!sent.ok) {
    store.chat.drop(place, pending.id);
    const failure = messenger.isMembersOnly(sent.error)
      ? 'Only members of the discussion group can comment.'
      : 'Could not send the file.';
    ui.errors.report(Locale.t(failure), sent.error);
  } else {
    const message = sent.unwrap();
    store.chat.confirm(place, pending.id, message);
    // A comment belongs to its group's own timeline too, when that is cached.
    store.chat.land(message);
    actions.loadReplies([message]);

    // A discussion group the account hasn't joined has no row to show it in.
    if (store.dialogs.find(chatId) !== null) store.dialogs.receive(message);
  }
};
