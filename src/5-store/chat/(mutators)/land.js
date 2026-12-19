// A message that arrived lands in every timeline it belongs to and that doesn't have it yet. A
// timeline out of view grows only here, so this is where it is kept in bounds.
Mutation(
  self,
  /** @type {ChatStoreSelf['land']} */
  (message) => {
    const key = Message.key(message);
    for (const timeline of self.timelines.values()) {
      const { place, messages } = timeline;
      if (!Place.takes(place, message) || messages.some((held) => Message.key(held) === key)) continue;
      messages.push(message);
      if (!self.isVisited(place)) self.trim(timeline);
    }
  },
);
