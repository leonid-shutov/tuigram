/** @type {Actions['replySelected']} */
() => {
  const message = ui.chat.selectedMessage;
  const place = store.chat.place;
  if (place === null || !Message.isConfirmed(message)) return;
  // Every comment answers the post its thread starts from: replying to the post is just commenting.
  if (Place.startsFrom(place, message.id)) return;
  ui.messagePrompt.reply(message.id, Message.quote(message));
  navigation.select('messagePrompt');
};
