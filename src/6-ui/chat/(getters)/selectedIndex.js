/** @type {() => ChatSelf['selectedIndex']} */
() => (self.selectedMessageKey === null ? -1 : self.views.indexOf(self.selectedMessageKey));
