const { Message: MtCuteMessage, PeersIndex } = npm['@mtcute/node'];

/** @type {MessengerSelf['fromAnswer']} */
(answer) => {
  const peers = PeersIndex.from(answer);
  return answer.messages
    .filter((message) => message._ !== 'messageEmpty')
    .map((message) => new MtCuteMessage(message, peers));
};
