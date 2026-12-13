/** @type {typeof Option.from} */
({ chatId, name, lastMessage, unreadCount = 0, isUnread = false, isMuted = false }, glyph) => {
  const width = Option.width();
  const count = Dialog.unreadBadge(unreadCount);
  const marker = count ?? (isUnread ? '•' : '');
  const gutter = glyph === null ? '' : `${glyph} `;
  const indent = ' '.repeat(Option.COLUMN + Cells.width(gutter));
  const preview = Message.preview(lastMessage);
  const description = preview === null ? '' : Cells.clip(`${indent}${preview.replaceAll(/\s+/g, ' ')}`, width);
  return {
    place: { kind: 'chat', chatId },
    name: Cells.clip(`${marker.padEnd(Option.COLUMN)}${gutter}${name}`, width),
    description,
    marker,
    // `mtcute`'s Dialog.isMuted can be null (unknown), which reads the same as false here.
    isMuted: Boolean(isMuted),
  };
};
