// How close to either end of the window the cursor asks for the next page there: enough messages to
// keep a held key busy for one round trip, so scrolling never stalls at an end.
const PREFETCH_MARGIN = 15;

/** @type {ChatSelf['prefetch']} */
() => {
  if (self.selectedIndex < PREFETCH_MARGIN) self.emit('reachTop');
  if (self.views.length - 1 - self.selectedIndex < PREFETCH_MARGIN) self.emit('reachBottom');
};
