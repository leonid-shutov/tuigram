/** @type {MessengerSelf['fetchRoot']} */
async ({ chatId, threadId }) => {
  const [root] = await messenger.tg.getMessages(chatId, [threadId]);
  if (root === null) return null;
  // `getMessageGroup` throws for a message that isn't part of an album.
  if (root.groupedId === null) return self.toMessage(root);
  return self.toAlbum(await messenger.tg.getMessageGroup({ chatId, message: threadId }));
};
