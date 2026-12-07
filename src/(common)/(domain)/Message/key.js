/** @type {typeof Message.key} */
(message) => `${message.chatId ?? 'pending'}:${message.id}`;
