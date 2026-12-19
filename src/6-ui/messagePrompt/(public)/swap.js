/** @type {MessagePromptSection['swap']} */
(entering) => {
  self.reset();
  const input = self.input;
  if (input.plainText === '') self.drafts.delete(self.draftKey);
  else self.drafts.set(self.draftKey, input.plainText);
  // The comments under every post of a channel go to one group, so a draft is the place's, not
  // its chat's.
  const writable = entering !== null && Place.isWritable(entering);
  self.draftKey = writable ? Place.key(entering) : null;
  const text = self.drafts.get(self.draftKey) ?? '';
  input.replaceText(text);
  input.setCursor(input.lineCount - 1, (text.split('\n').at(-1) ?? '').length);
  input.placeholder = writable ? Locale.t('Type a message...') : Locale.t('Open a chat to write');
};
