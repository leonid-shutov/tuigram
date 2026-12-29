// A place is cached before anything is fetched for it, so whatever arrives meanwhile lands in it, and
// its first page then lands underneath with no gap between them.
Mutation(
  self,
  /** @type {ChatStoreSelf['cache']} */
  (place) => {
    const key = Place.key(place);
    const empty = { messages: [], hasOlder: true, hasNewer: false };
    const timeline = self.timelines.get(key) ?? { place, newest: empty, window: empty };
    self.timelines.delete(key);
    self.timelines.set(key, timeline);
    self.evict();
  },
);
