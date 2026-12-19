/** @type {MessagePromptSection['swap']} */
(entering) => {
  self.reset();
  const { input, recipient } = self;
  if (input.plainText === '') self.drafts.delete(recipient);
  else self.drafts.set(recipient, input.plainText);
  self.recipient = entering;
  const text = self.drafts.get(entering) ?? '';
  input.replaceText(text);
  input.setCursor(input.lineCount - 1, (text.split('\n').at(-1) ?? '').length);
  input.placeholder = entering === null ? Locale.t('Open a chat to write') : Locale.t('Type a message...');
};
