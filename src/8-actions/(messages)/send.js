/** @type {Actions['send']} */
async (text, replyTo = null) => {
  const place = store.chat.place;
  if (place === null) return;
  const chatId = Place.recipient(place);
  if (chatId === null) return;

  // The original is on screen — it was just picked — so the pending bubble quotes it at once.
  const quoted = replyTo === null ? null : { id: replyTo, ...Message.quote(store.chat.findConfirmed(chatId, replyTo)) };
  const pending = Message.pending(text, [], quoted);
  // Writing to the chat answers what was new in it, as in Telegram's own clients.
  store.chat.dismissInboxUnread();
  store.chat.append(place, pending);
  ui.chat.selectLast();

  const answering = replyTo ?? Place.threadIdOf(place);
  const sent = await Result.fromPromise(messenger.sendMessage(chatId, text, answering ?? undefined));
  if (!sent.ok) {
    store.chat.drop(place, pending.id);
    const failure = messenger.isMembersOnly(sent.error)
      ? 'Only members of the discussion group can comment.'
      : 'Could not send the message.';
    ui.errors.report(Locale.t(failure), sent.error);
  } else {
    // In a private chat or a basic group Telegram answers with a short update, which mtcute
    // rebuilds without the reply header: the pending copy's quote is the one that knows.
    const answer = sent.unwrap();
    const message = { ...answer, replyTo: answer.replyTo ?? pending.replyTo };
    store.chat.confirm(place, pending.id, message);
    // A comment belongs to its group's own timeline too, when that is cached.
    store.chat.land(message);
    actions.loadReplies([message]);

    // A discussion group the account hasn't joined has no row to show it in.
    if (store.dialogs.find(chatId) !== null) store.dialogs.receive(message);
  }
};
