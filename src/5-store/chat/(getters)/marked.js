const NONE = new Set();

/** @type {() => ChatStoreSelf['marked']} */
() => self.visit?.marked ?? NONE;
