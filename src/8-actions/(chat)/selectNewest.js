// The newest messages stay held behind a window far back, so going back to them takes no request.
/** @type {Actions['selectNewest']} */
async () => {
  const timeline = store.chat.opened;
  if (timeline === null) return;
  if (timeline.window.hasNewer) {
    store.chat.showNewest(timeline);
    await actions.fill(timeline.place, 0);
  }
  if (store.chat.opened === timeline) ui.chat.selectLast();
};
