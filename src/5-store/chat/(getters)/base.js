/** @type {() => ChatStoreSelf['base']} */
() => self.visits.map(({ place }) => place).find(Place.isListed) ?? null;
