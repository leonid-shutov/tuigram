// The feed is asked for, never pushed to: a post reaches it with its next visit.
/** @type {typeof Place.takes} */
(place, message) => place.kind === 'chat' && place.chatId === message.chatId;
