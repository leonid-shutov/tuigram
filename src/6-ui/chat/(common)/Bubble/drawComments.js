const COUNT_FG = tui.parseColor(config.theme.muted);
const COUNT_BG = tui.parseColor(config.theme.bg);
// Two cells in from the corner, as `╰─ 💬 12 ─`.
const COUNT_INSET = 2;

/** @type {typeof Bubble.drawComments} */
(view, buffer) => {
  const { box, commentsLabel } = view;
  if (commentsLabel === null) return;
  buffer.drawText(commentsLabel, box.screenX + COUNT_INSET, box.screenY + box.height - 1, COUNT_FG, COUNT_BG);
};
