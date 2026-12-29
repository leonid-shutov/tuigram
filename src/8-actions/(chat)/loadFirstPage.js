// Telegram gives at most this many messages a request.
const MAX_PAGE = 100;

// Large enough to reach the unread divider, with the last message read above it, when one request
// can; past that the place opens with the divider over its oldest message, and scrolling up moves
// the divider up as older unread pages land.
/** @type {Actions['loadFirstPage']} */
async (place, unread) => {
  const limit = Math.min(MAX_PAGE, Math.max(config.history.firstPageSize, unread + 1));
  const timeline = store.chat.timelineOf(place);
  if (timeline === null) return;
  const page = await messenger.getPage(place, { limit });
  actions.loadDetails(store.chat.extend(timeline, page));
};
