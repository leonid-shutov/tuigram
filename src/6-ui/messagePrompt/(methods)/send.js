/** @type {MessagePromptSection['send']} */
() => {
  const { input, editing, replying, attached } = self;
  const text = input.plainText;
  if (editing !== null) {
    self.emit('edit', editing.id, text);
    self.clearEdit();
    return;
  }
  self.reset();
  input.replaceText('');
  input.setCursor(0, 0);
  self.emit('send', { text, replyTo: replying === null ? null : replying.id, attachment: attached });
};
