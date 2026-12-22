Mutation(
  self,
  /** @type {ChatStoreSelf['open']} */
  (place, inboxUnread) => {
    if (place.kind !== 'thread') while (self.visits.length > 0) self.leave();
    self.visits.push({ place, inboxUnread, marked: new Set() });
    self.cache(place);
  },
);
