/** @type {ChatStoreSelf['timelineOf']} */
(place) => self.timelines.get(Place.key(place)) ?? null;
