/** @type {ChatStoreSelf['findNearest']} */
(place, id) => {
  const confirmed = self.messagesOf(place).filter(Message.isConfirmed);
  return confirmed.findLast(({ partIds }) => Math.min(...partIds) <= id) ?? confirmed[0] ?? null;
};
