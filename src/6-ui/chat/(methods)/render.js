// Reconcile the bubbles with the store's window by `Message.key`. A bubble whose key is still held
// is kept — its picture stays decoded, its album page and its text's scroll survive — and redrawn
// only when the store swapped in a new copy of the message (see store.chat for the
// two rules this relies on). Since held messages never change order, walking the window from the
// newest end and inserting each new bubble above the one after it lays everything out in place.
// Only the outbox-unread run makes room for the bar, and it is always the chat's end: a bubble
// resized there can't move a view scrolled up, and sticky scroll keeps a view at the bottom pinned.
// The divider and the day separators move between slots, so they go where they belong before the
// bubbles gone are destroyed: one of their slots may still hold them, and they would go with it.
/** @param {ChatView} chat */
const reconcile = ({ place, messages, runs, marked }) => {
  const { outboxUnreadFrom, inboxUnreadFrom, inboxUnreadCount } = runs;
  const previous = self.views;
  /** @type {BubbleView[]} */
  const views = new Array(messages.length);
  /** @type {import('@opentui/core').Renderable | null} */
  let below = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    const key = Message.key(message);
    let view = previous.get(key);
    if (view === null) {
      if (place === null) Crash.hard(new Error('a message to draw with nothing open'));
      view = Bubble.create(message, place);
      Mouse.pointable(view.box, () => {
        self.selectAt(self.views.indexOf(key));
        return key;
      });
      if (below === null) self.scroll.add(view.slot);
      else self.scroll.insertBefore(view.slot, below);
    } else if (view.message !== message) Bubble.update(view, message);
    const isMarked = marked.has(key);
    if (view.marked !== isMarked) Bubble.mark(view, isMarked);
    // Only a changed margin is written: opentui's setters schedule a render whatever the value, and
    // most passes (any dialog changing, say) change nothing here. The divider breaks a run of
    // grouped bubbles: the first new one keeps its gap.
    const isGrouped = i !== inboxUnreadFrom && Message.continues(messages[i - 1], message);
    const top = isGrouped ? -1 : 0;
    if (view.slot.marginTop !== top) view.slot.marginTop = top;
    const right = i >= outboxUnreadFrom ? Bubble.GUTTER : 0;
    if (view.slot.marginRight !== right) view.slot.marginRight = right;
    views[i] = view;
    below = view.slot;
  }

  self.views = KeyedList.from(views, (view) => Message.key(view.message));
  // `below` is always a bubble still held, so the ones gone can wait until the walk is done.
  self.placeDivider(inboxUnreadCount);
  self.redate();
  for (const view of previous) if (!self.views.has(Message.key(view.message))) view.slot.destroyRecursively();
};

// Whatever a pass changes, what's being read stays where it is on screen: older history landing, a
// message above it edited, reacted to or deleted, a day separator or the divider moving between
// slots — each would otherwise shift the view by the rows that changed above it. The bubble held is
// the cursor's, which `reveal` keeps on screen, or, when the view was scrolled off it, the first
// one on screen; it must outlive the pass. A bubble, not its slot: the slot holds the separator and
// the divider, which come and go, and a capped slot's bubble grows into the rows they give up.
// Only the bubble's top is held, so its own change shows below it.
/** @param {readonly ChatMessage[]} messages */
const anchorFor = (messages) => {
  const kept = new Set(messages.map(Message.key));
  const selected = self.selectedMessageKey === null ? null : self.views.get(self.selectedMessageKey);
  const candidates = selected === null ? self.views : [selected, ...self.views];
  for (const view of candidates) {
    if (kept.has(Message.key(view.message)) && ScrollBox.isInView(self.scroll, view.slot)) return view;
  }
  return null;
};

// A view at the bottom of a window that reached the newest message holds nothing: sticky scroll
// holds the bottom itself there, and a message arriving must push the rest up to come into view. A
// window drawn short of it grows by pages under the view instead, which sticky scroll would follow
// down past the cursor (opentui's `anchor` wins over it) — the page that reaches the newest too.
/** @type {ChatSection['render']} */
(chat) => {
  const { messages, runs, marked } = chat;
  const { selectedIndex } = self;
  self.outboxUnreadFrom = runs.outboxUnreadFrom;
  self.inboxUnreadFrom = runs.inboxUnreadFrom;
  const isFollowing = ScrollBox.isAtBottom(self.scroll) && !self.hasNewer;
  self.hasNewer = chat.hasNewer;
  const anchor = isFollowing ? null : anchorFor(messages);
  if (anchor === null) reconcile(chat);
  else ScrollBox.preserveScroll(self.scroll, anchor.box, () => reconcile(chat));

  // The message under the cursor went away (a failed send dropped, or a pending one swapped for
  // the server's copy under a new key): the cursor stays at its place, on whatever now fills it.
  // No reveal — a scroll write would unlatch the sticky bottom — but a destroyed bubble took
  // opentui focus with it, so focus moves on with the cursor.
  if (self.selectedMessageKey !== null && !self.views.has(self.selectedMessageKey)) {
    const view = self.views.at(Math.min(selectedIndex, self.views.length - 1));
    self.selectedMessageKey = view === null ? null : Message.key(view.message);
    if (self.focused) (view?.box ?? self.component).focus();
  }

  self.paintDate();
  self.paintUnreadLeft();
  self.component.setTitlePart('marked', marked.size === 0 ? '' : Locale.plural('%d selected', marked.size));
};
