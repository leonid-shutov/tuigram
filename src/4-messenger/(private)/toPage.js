const { Message: MtCuteMessage, PeersIndex } = npm['@mtcute/node'];

// A raw answer's messages, built the way mtcute's own methods build theirs. Fewer than asked for
// means the page is the last one.
/** @type {MessengerSelf['toPage']} */
(answer, limit) => {
  const peers = PeersIndex.from(answer);
  const messages = answer.messages
    .filter((message) => message._ !== 'messageEmpty')
    .map((message) => new MtCuteMessage(message, peers));
  return self.foldAlbums(messages, answer.messages.length < limit);
};
