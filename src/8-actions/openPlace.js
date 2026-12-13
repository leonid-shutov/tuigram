/** @type {Actions['openPlace']} */
(place) => (place.kind === 'chat' ? actions.openChat(place.chatId) : actions.openStream(place.stream));
