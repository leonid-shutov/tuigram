/** @type {() => ChatStoreSelf['opened']} */
() => (self.place === null ? null : self.timelineOf(self.place));
