// What is cut is a new timeline: a page still on its way was asked for the old one, and could land
// here over the gap the cut left.
/** @type {ChatStoreSelf['trim']} */
({ place, newest }) => {
  const { firstPageSize } = config.history;
  if (newest.messages.length <= firstPageSize) return;
  const cut = { messages: newest.messages.slice(-firstPageSize), hasOlder: true, hasNewer: false };
  self.timelines.set(Place.key(place), { place, newest: cut, window: cut });
};
