/** @type {Actions['send']} */
async ({ text, replyTo, attachment }) => {
  const place = store.chat.place;
  if (place === null) return;
  const chatId = Place.recipient(place);
  if (chatId === null) return;

  // The original is on screen — it was just picked — so the pending bubble quotes it at once.
  const quoted = replyTo === null ? null : { id: replyTo, ...Message.quote(store.chat.findConfirmed(chatId, replyTo)) };
  const pending = Message.pending(text, attachment === null ? [] : [Attachment.medium(attachment)], quoted);
  // Writing to the chat answers what was new in it, as in Telegram's own clients.
  store.chat.dismissInboxUnread();
  // It goes among the newest messages, so a window far back gives way to them.
  store.chat.append(place, pending);
  void actions.selectNewest();

  const answering = replyTo ?? Place.threadIdOf(place);
  const sent = await Result.fromPromise(
    messenger.sendMessage(chatId, text, { replyTo: answering ?? undefined, attachment }),
  );
  if (!sent.ok) {
    store.chat.drop(place, pending.id);
    const failure = messenger.isMembersOnly(sent.error)
      ? 'Only members of the discussion group can comment.'
      : attachment === null
        ? 'Could not send the message.'
        : 'Could not send the file.';
    ui.errors.report(Locale.t(failure), sent.error);
  } else {
    // In a private chat or a basic group Telegram answers a text with a short update, which mtcute
    // rebuilds without the reply header: the pending copy's quote is the one that knows. A photo
    // just sent keeps the picture it was sent from, sharper than Telegram's stripped preview.
    const answer = sent.unwrap();
    const [picture] = pending.media;
    const media = answer.media.map((medium) =>
      Media.isImage(medium) && Media.isImage(picture) ? { ...medium, preview: picture.preview } : medium,
    );
    const message = { ...answer, replyTo: answer.replyTo ?? pending.replyTo, media };
    store.chat.confirm(place, pending.id, message);
    // A comment belongs to its group's own timeline too, when that is cached.
    store.chat.land(message);
    actions.loadReplies([message]);

    // A discussion group the account hasn't joined has no row to show it in.
    if (store.dialogs.find(chatId) !== null) store.dialogs.receive(message);
  }
};
