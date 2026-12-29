// `loadOlder` the other way: only a window laid around a message far back has newer ones to load.
let loadingNewer = false;

/** @type {Actions['loadNewer']} */
async () => {
  const timeline = store.chat.opened;
  if (loadingNewer || timeline === null || !timeline.window.hasNewer) return;
  const newest = timeline.window.messages.findLast(Message.isConfirmed);
  if (newest === undefined) return;
  loadingNewer = true;
  const page = await actions.fetchPage(timeline.place, { after: newest }, 'Could not load newer messages.');
  loadingNewer = false;
  if (page !== null) actions.loadDetails(store.chat.extend(timeline, page));
};
