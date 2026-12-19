/** @type {ChatStoreSelf['isHeld']} */
(message) => {
  const key = Message.key(message);
  return [...self.timelines.values()].some(
    ({ place, messages }) => Place.takes(place, message) && messages.some((held) => Message.key(held) === key),
  );
};
