/** @type {typeof Place.startsFrom} */
(place, id) => place.kind === 'thread' && place.threadId === id;
