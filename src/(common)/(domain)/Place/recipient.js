/** @type {typeof Place.recipient} */
(place) => (place.kind === 'stream' ? null : place.chatId);
