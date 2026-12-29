// The reentrancy latch lives in this file's lexical scope, not on the module: both `up` and the
// prefetch in ui can fire this while a page is in flight.
let loadingOlder = false;

/** @type {Actions['loadOlder']} */
async () => {
  const timeline = store.chat.opened;
  if (loadingOlder || timeline === null || !timeline.window.hasOlder) return;
  const oldest = timeline.window.messages.find(Message.isConfirmed);
  // Nothing loaded yet: the newest page is still on its way.
  if (oldest === undefined) return;
  loadingOlder = true;
  const page = await actions.fetchPage(timeline.place, { before: oldest }, 'Could not load older messages.');
  loadingOlder = false;
  if (page !== null) actions.loadDetails(store.chat.extend(timeline, page));
};
