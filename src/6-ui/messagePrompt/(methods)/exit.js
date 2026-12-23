// One step back at a time, the newest first: an attachment, then the reply, then the edit.
/** @type {MessagePromptSection['exit']} */
() => {
  if (self.attached !== null) {
    self.attached = null;
    self.paintQuote();
  } else if (self.replying !== null) {
    self.replying = null;
    self.paintQuote();
  } else if (self.editing !== null) {
    self.clearEdit();
  } else {
    self.emit('exit');
  }
};
