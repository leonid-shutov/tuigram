/** @type {ChatStoreSelf['isHeld']} */
(message) => {
  const key = Message.key(message);
  return [...self.timelines.values()].some(
    ({ place, newest }) => Place.takes(place, message) && newest.messages.some((held) => Message.key(held) === key),
  );
};
