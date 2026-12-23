/** @type {MessagePromptSelf['paintQuote']} */
() => {
  const { quote, rule, editing, replying, attached, component } = self;
  const { accent, muted } = config.theme;
  // An edit never has company; a reply can have an attachment under it.
  const shown = [
    editing === null
      ? null
      : { color: accent, head: '✎ Editing', body: editing.text === '' ? null : editing.text, italic: false },
    replying === null ? null : Quote.from(replying.quote),
    attached === null ? null : Quote.attachment(attached),
  ].filter((lines) => lines !== null);
  quote.visible = shown.length > 0;
  rule.visible = shown.length > 0;
  if (shown.length === 0) return;
  const { leftT, horizontal, rightT } = config.theme.borderChars ?? tui.BorderChars[config.theme.borderStyle];
  // The border takes a cell each side; the rule runs over it.
  const chunks = shown.flatMap((lines, index) => {
    const painted = Quote.paint(lines, component.width - 2).chunks;
    return index === 0 ? painted : [tui.fg(muted)('\n'), ...painted];
  });
  quote.content = new tui.StyledText(chunks);
  rule.content = leftT + horizontal.repeat(Math.max(0, component.width - 2)) + rightT;
};
