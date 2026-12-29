/** @type {() => ChatStoreSelf['spans']} */
() => [...self.timelines.values()].flatMap(({ newest, window }) => [...new Set([newest, window])]);
