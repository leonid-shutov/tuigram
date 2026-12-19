/** @type {ChatStoreSelf['messagesOf']} */
(place) => {
  const timeline = self.timelineOf(place);
  return timeline === null ? [] : timeline.messages;
};
