/** @param {import('@mtcute/node').Message} message */
const isWatched = (message) => !self.isInChats(message) && self.watched === message.chat.id;

/** @type {MessengerModule['onComment']} */
(handler) => {
  messenger.dispatcher.onNewMessage(isWatched, (message) => handler(self.toMessage(message)));
  messenger.dispatcher.onMessageGroup(
    (group) => isWatched(group.messages[0]),
    (group) => handler(self.toAlbum(group.messages)),
  );
};
