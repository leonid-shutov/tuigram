// The timelines cached longest ago go first. The open one always stays, even when chats cached after
// it — the top of the chat list, preloaded at start — have left it first in line.
/** @type {ChatStoreSelf['evict']} */
() => {
  for (const [key, { place }] of self.timelines) {
    if (self.timelines.size <= config.history.maxCachedChats) break;
    if (!self.isOpen(place)) self.timelines.delete(key);
  }
};
