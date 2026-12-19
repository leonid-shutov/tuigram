/** @param {import('@opentui/core').TextRenderable} node @param {string} content */
const put = (node, content) => {
  node.content = content;
  node.visible = content !== '';
};

// A line past this, bar included, is clipped, so a long quote never widens the bubble past a
// picture's width.
const QUOTE_CELLS = 41;

/** @type {typeof Bubble.paint} */
(view) => {
  const { box, message, place, mediumIndex, picture, reply, label, counter, text, reactions } = view;
  const replyTo = message.replyTo;
  // Every comment answers the post the thread starts from: only an answer to another comment
  // says what it answers.
  const answersRoot = replyTo !== null && replyTo.id !== null && Place.startsFrom(place, replyTo.id);
  const quoted = answersRoot ? null : replyTo;
  reply.visible = quoted !== null;
  if (quoted !== null) reply.content = Quote.paint(Quote.from(quoted), QUOTE_CELLS);
  const { media } = message;
  const medium = media[mediumIndex] ?? null;
  const drawn = picture !== null && Media.isImage(medium);
  if (picture !== null) {
    picture.visible = drawn;
    if (drawn) picture.source = medium.thumb ?? medium.preview ?? undefined;
  }
  put(label, medium === null || (drawn && medium.type === 'photo') ? '' : Media.label(medium));
  put(counter, media.length > 1 ? `‹ ${mediumIndex + 1}/${media.length} ›` : '');
  text.content = Entities.paint(message.text, message.entities);
  text.visible = message.text !== '';
  reactions.visible = message.reactions.length > 0;
  if (reactions.visible) reactions.content = Reactions.paint(message.reactions);
  // No count for a post with no comments yet: a `💬 0` under every quiet post would be noise.
  const comments = message.comments;
  view.commentsLabel = comments !== null && comments > 0 ? Bubble.commentsLabel(comments) : null;
  // Wide enough for what its borders carry: the sender on top, the comment count at the bottom.
  const commentsWidth = view.commentsLabel === null ? 0 : Cells.width(view.commentsLabel) + 4;
  box.minWidth = Math.max(view.titleWidth, commentsWidth);
};
