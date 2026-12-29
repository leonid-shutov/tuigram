const { InputMedia } = npm['@mtcute/node'];

// A photo goes as the picture's own bytes, which Telegram compresses; a file as it is on disk.
/** @param {Attachment} attachment */
const inputOf = (attachment) =>
  attachment.kind === 'photo'
    ? InputMedia.photo(attachment.bytes)
    : InputMedia.auto(`file:${attachment.path}`, { fileName: node.path.basename(attachment.path) });

/** @type {MessengerModule['sendMessage']} */
(chatId, text, { replyTo, attachment = null } = {}) =>
  (attachment === null
    ? messenger.tg.sendText(chatId, text, { replyTo })
    : messenger.tg.sendMedia(chatId, inputOf(attachment), { replyTo, caption: text })
  ).then(self.toMessage);
