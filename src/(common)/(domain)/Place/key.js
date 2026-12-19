/** @type {typeof Place.key} */
(place) => (place.kind === 'chat' ? `chat:${place.chatId}` : `stream:${place.stream}`);
