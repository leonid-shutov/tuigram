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

  const sent = await Result.fromPromise(messenger.sendFile(chatId, filePath, { replyTo: replyTo ?? undefined }));
  if (!sent.ok) {
    store.chat.drop(place, pending.id);
    ui.errors.report(Locale.t('Could not send the file.'), sent.error);
  } else {
    const message = sent.unwrap();
    store.chat.confirm(place, pending.id, message);
    actions.loadReplies([message]);

    store.dialogs.receive(message);
  }
};
