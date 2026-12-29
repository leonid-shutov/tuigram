/** @type {ChatStoreSelf['newest']} */
(place) => self.timelineOf(place)?.newest.messages.findLast(Message.isConfirmed) ?? null;
