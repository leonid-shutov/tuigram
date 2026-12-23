/** @type {MessagePromptSection['edit']} */
(messageId, text) => {
  const { input } = self;
  self.replying = null;
  self.attached = null;
  self.draft = input.plainText;
  self.editing = { id: messageId, text };
  input.replaceText(text);
  input.setCursor(input.lineCount - 1, (text.split('\n').at(-1) ?? '').length);
  self.paintQuote();
};
