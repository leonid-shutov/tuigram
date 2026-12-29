// The new messages under the divider the cursor hasn't reached yet this visit, on the bottom
// border's right. The count is exact only while they are all loaded, the window running to the
// newest, so a window laid far back shows none; the sent message that dismisses the divider clears
// it too.
/** @type {ChatSelf['paintUnreadLeft']} */
() => {
  const below = [...self.views].slice(self.inboxUnreadFrom).map(({ message }) => message);
  const left = self.hasNewer ? 0 : Message.inboxUnreadCount(below, self.readUpTo);
  self.component.setTitlePart('unreadLeft', left === 0 ? '' : `↓ ${Locale.plural('%d new', left)}`);
};
