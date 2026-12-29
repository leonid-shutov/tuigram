// Telegram lists an album as one message per part, and a page can end partway through one. Parts
// of one album come together in the list, so they are runs here; a run at an end the page ran out
// of room at may have more parts past it, and waits for the next page there to come whole.
/** @type {MessengerSelf['foldAlbums']} */
(messages, cut) => {
  /** @type {import('@mtcute/node').Message[][]} */
  const runs = [];
  for (const message of messages) {
    const run = runs.at(-1);
    const isSameAlbum = message.groupedIdUnique !== null && run?.[0].groupedIdUnique === message.groupedIdUnique;
    if (isSameAlbum) run.push(message);
    else runs.push([message]);
  }
  /** @param {import('@mtcute/node').Message[] | undefined} run */
  const isAlbum = (run) => run !== undefined && run[0].groupedIdUnique !== null;
  if (cut.newest && isAlbum(runs[0])) runs.shift();
  if (cut.oldest && isAlbum(runs.at(-1))) runs.pop();
  return runs.map((run) => (isAlbum(run) ? self.toAlbum(run) : self.toMessage(run[0])));
};
