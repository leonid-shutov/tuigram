// Telegram lists a place newest first and answers `limit` messages from a spot in that list: the
// first message older than an offset id, moved `addOffset` places toward the newest. So one shape
// asks for every page: the newest (offset 0), the ones below a held message (its oldest part), the
// ones above it (`limit` places above its newest part), or half a page either side of an id.
//
// A page ends either where it meets the offset or where it ran out of room. Only the second kind of
// end says the place may go on past it, and only there can an album be cut in two.
/** @param {import('../../../types/domain').PageRequest} request @returns {PageOffset} */
const offsetOf = ({ limit, before, after, around }) => {
  if (before !== undefined) return { id: Math.min(...before.partIds), addOffset: 0 };
  if (after !== undefined) return { id: Math.max(...after.partIds) + 1, addOffset: -limit };
  if (around !== undefined) return { id: around, addOffset: -Math.floor(limit / 2) };
  return { id: 0, addOffset: 0 };
};

/** @type {MessengerModule['getPage']} */
async (place, request) => {
  const { limit, before, after } = request;
  const offset = offsetOf(request);
  const fetched =
    place.kind === 'chat'
      ? await self.fetchHistory(place.chatId, offset, limit)
      : place.kind === 'stream'
        ? await self.fetchFeed(before ?? null, limit)
        : await self.fetchReplies(place, offset, limit);

  const roomAbove = -offset.addOffset;
  const roomBelow = limit - roomAbove;
  // Ids grow with time within a chat, so they tell the two sides of the offset apart.
  const above = roomAbove === 0 ? [] : fetched.filter(({ id }) => id >= offset.id);
  const below = roomBelow === 0 ? [] : fetched.slice(above.length);
  const cut = {
    newest: roomAbove > 0 && above.length >= roomAbove,
    oldest: roomBelow > 0 && below.length >= roomBelow,
  };
  const hasNewer = cut.newest || before !== undefined;
  const hasOlder = cut.oldest || after !== undefined;

  // The held message a page is asked from comes with it: it is what the page joins the rest by.
  const messages = self.foldAlbums([...above, ...below], cut).toReversed();
  if (before !== undefined) messages.push(before);
  if (after !== undefined) messages.unshift(after);
  if (place.kind === 'thread' && !hasOlder) {
    const root = await self.fetchRoot(place);
    if (root !== null) messages.unshift(root);
  }
  return { messages, hasOlder, hasNewer };
};
