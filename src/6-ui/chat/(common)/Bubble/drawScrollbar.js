// From the box, not the theme: a marked bubble's border is heavier (Bubble.mark).
/** @param {import('@opentui/core').BoxRenderable} box */
const thumbChar = (box) => (box.customBorderChars ? '#' : box.borderStyle === 'heavy' ? '█' : '┃');
/** @param {import('@opentui/core').BoxRenderable} box */
const trackChar = (box) => box.customBorderChars?.vertical ?? tui.BorderChars[box.borderStyle].vertical;
const THUMB_FG = tui.parseColor(config.theme.thumb);
const TRACK_FG = tui.parseColor(config.theme.muted);
const BG = tui.parseColor(config.theme.bg);
const HINT = ' shift+↓/↑ scroll ';

/** @param {import('@opentui/core').TextRenderable} text */
const thumbOf = ({ height, scrollHeight, scrollY, maxScrollY }) => {
  const length = Math.max(1, Math.round((height * height) / scrollHeight));
  const room = height - length;
  let start = Math.round((scrollY / maxScrollY) * room);
  if (room >= 2) {
    if (scrollY > 0) start = Math.max(1, start);
    if (scrollY < maxScrollY) start = Math.min(room - 1, start);
  }
  return { start, end: start + length };
};

/** @type {typeof Bubble.drawScrollbar} */
(view, buffer) => {
  const { box, text } = view;
  if (!text.visible || text.maxScrollY === 0) return;
  const { start, end } = thumbOf(text);
  const thumb = thumbChar(box);
  const track = trackChar(box);
  const x = box.screenX + box.width - 1;
  for (let row = 0; row < text.height; row++) {
    const y = text.screenY + row;
    const onThumb = row >= start && row < end;
    if (box.focused) buffer.drawText(onThumb ? thumb : track, x, y, onThumb ? THUMB_FG : TRACK_FG, BG);
    else if (onThumb) buffer.drawText(thumb, x, y, box.borderColor, BG);
  }
  // Clear of the comment count on the left, with a cell between them.
  const taken = view.commentsLabel === null ? 0 : Cells.width(view.commentsLabel) + 3;
  if (box.focused && HINT.length + 3 + taken <= box.width) {
    buffer.drawText(HINT, x - 1 - HINT.length, box.screenY + box.height - 1, TRACK_FG, BG);
  }
};
