// Room for `99+` and a space, on every row, so names don't shift when a message arrives.
const COLUMN = 4;

/** @type {typeof Option.from} */
({ chatId, name, lastMessage, unreadCount = 0, isUnread = false, isMuted = false }, glyph) => {
  // 3-component.js, minus borders and a cell of gap each side: Select would draw up to the border.
  const width = screen.size.dialogsWidth - 4;
  const count = Dialog.unreadBadge(unreadCount);
  const marker = count ?? (isUnread ? '•' : '');
  const gutter = glyph === null ? '' : `${glyph} `;
  const indent = ' '.repeat(COLUMN + Cells.width(gutter));
  const preview = Message.preview(lastMessage);
  const description = preview === null ? '' : Cells.clip(`${indent}${preview.replaceAll(/\s+/g, ' ')}`, width);
  return {
    chatId,
    name: Cells.clip(`${marker.padEnd(COLUMN)}${gutter}${name}`, width),
    description,
    marker,
    // `mtcute`'s Dialog.isMuted can be null (unknown), which reads the same as false here.
    isMuted: Boolean(isMuted),
  };
};
