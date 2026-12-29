({
  focused: false,
  views: KeyedList.from([], (/** @type {BubbleView} */ view) => Message.key(view.message)),
  days: new Map(),
  selectedMessageKey: null,
  spinner: { stop: () => {} },
  outboxUnreadFrom: 0,
  inboxUnreadFrom: 0,
  hasNewer: false,
  readUpTo: 0,
});
