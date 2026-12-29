// The border's name and presence, the 🙈 bar and the divider follow from the store, which repaints
// them as it opens the chat; what goes here is the pane's own state.
/** @type {ChatSection['open']} */
() => {
  self.readUpTo = 0;
  const runs = { outboxUnreadFrom: 0, inboxUnreadFrom: 0, inboxUnreadCount: 0 };
  self.render({ place: null, messages: [], runs, marked: new Set(), hasNewer: false });
  self.spinner.stop();
  self.component.clearTitlePart('status');
  self.empty.visible = false;
};
