/** @type {typeof Place.recipient} */
(place) => (place.kind === 'chat' ? place.chatId : null);
