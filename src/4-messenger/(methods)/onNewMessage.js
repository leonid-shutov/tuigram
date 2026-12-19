// With `messageGroupingInterval` set on the client (3-auth), mtcute collects a live album's
// parts into one message group instead of dispatching each as a new message. A message no handler's
// filter takes goes on to the next handler: see `onComment`.
/** @type {MessengerModule['onNewMessage']} */
(handler) => {
  messenger.dispatcher.onNewMessage(
    (message) => self.isInChats(message),
    (message) => handler(self.toMessage(message)),
  );
  messenger.dispatcher.onMessageGroup(
    (group) => self.isInChats(group.messages[0]),
    (group) => handler(self.toAlbum(group.messages)),
  );
};
