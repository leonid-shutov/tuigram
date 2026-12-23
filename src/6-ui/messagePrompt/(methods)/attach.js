// Like a reply, it goes with a new message, so it ends an edit. Another one takes its place.
/** @type {MessagePromptSection['attach']} */
(attachment) => {
  if (self.editing !== null) self.clearEdit();
  self.attached = attachment;
  self.paintQuote();
};
