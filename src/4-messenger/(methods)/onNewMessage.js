/** @param {import('@mtcute/node').Message} message */
const isInChats = ({ chat }) => chat.type !== 'chat' || chat.isMember;

// With `messageGroupingInterval` set on the client (3-auth), mtcute collects a live album's
// parts into one message group instead of dispatching each as a new message.
/** @type {MessengerModule['onNewMessage']} */
(handler) => {
  messenger.dispatcher.onNewMessage((message) => {
    if (isInChats(message)) handler(self.toMessage(message));
  });
  messenger.dispatcher.onMessageGroup((group) => {
    if (isInChats(group.messages[0])) handler(self.toAlbum(group.messages));
  });
};
