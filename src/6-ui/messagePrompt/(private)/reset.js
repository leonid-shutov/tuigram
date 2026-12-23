/** @type {MessagePromptSelf['reset']} */
() => {
  if (self.editing !== null) self.clearEdit();
  self.replying = null;
  self.attached = null;
  self.paintQuote();
};
