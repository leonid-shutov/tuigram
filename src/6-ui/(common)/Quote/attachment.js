// Named as the chat will show it once sent, over what it is: a photo's size, a file's folder.
/** @type {typeof Quote.attachment} */
(attachment) => ({
  color: config.theme.accent,
  head: Media.label(Attachment.medium(attachment)),
  body: attachment.kind === 'photo' ? `${attachment.width}×${attachment.height}` : node.path.dirname(attachment.path),
  italic: false,
});
