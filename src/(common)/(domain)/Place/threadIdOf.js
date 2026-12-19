/** @type {typeof Place.threadIdOf} */
(place) => (place.kind === 'thread' ? place.threadId : null);
