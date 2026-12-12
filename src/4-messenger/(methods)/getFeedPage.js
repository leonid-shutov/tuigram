const { Long, Message: MtCuteMessage, PeersIndex, parseMarkedPeerId } = npm['@mtcute/node'];

// Telegram's feed: the posts of every channel the account follows or moved to News, in one list,
// newest first. mtcute has no method for it yet, so this is the raw call, its messages built the
// way mtcute's own methods build theirs. A page below `before` starts at the position of its
// oldest part; the feed is ordered by when posts went out, so the position carries the date too.
/** @type {MessengerModule['getFeedPage']} */
async ({ before = null } = {}) => {
  const limit = before === null ? config.history.firstPageSize : config.history.pageSize;
  /** @type {import('@mtcute/node').tl.TypeFeedPosition | undefined} */
  const offsetPosition =
    before === null
      ? undefined
      : {
          _: 'feedPosition',
          date: Math.floor(before.date.getTime() / 1000),
          // Every post in the feed is a channel's.
          peer: { _: 'peerChannel', channelId: parseMarkedPeerId(before.chatId)[1] },
          id: Math.min(...before.partIds),
        };
  const feed = await messenger.tg.call({
    _: 'feed.getFeed',
    filterId: 0,
    offsetPosition,
    addOffset: 0,
    limit,
    hash: Long.ZERO,
  });
  // Only an answer to a `hash` is "not modified", and none is sent.
  if (feed._ === 'feed.feedMessagesNotModified') return [];
  const peers = PeersIndex.from(feed);
  const messages = feed.messages
    .filter((message) => message._ !== 'messageEmpty')
    .map((message) => new MtCuteMessage(message, peers));
  return self.foldAlbums(messages, feed.messages.length < limit);
};
