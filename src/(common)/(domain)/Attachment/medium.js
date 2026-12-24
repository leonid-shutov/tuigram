// Nothing of it is on Telegram yet, so it has no ids. A photo's preview is the picture itself,
// which the bubble draws as it would a thumbnail.
/** @type {typeof Attachment.medium} */
(attachment) =>
  attachment.kind === 'photo'
    ? {
        type: 'photo',
        preview: attachment.bytes,
        thumbId: null,
        thumbKey: null,
        thumbSize: null,
        thumb: null,
        width: attachment.width,
        height: attachment.height,
        fileId: '',
        fileKey: '',
        fileName: null,
        mimeType: 'image/jpeg',
        fileSize: attachment.bytes.length,
      }
    : {
        type: 'document',
        fileId: '',
        fileKey: '',
        fileName: node.path.basename(attachment.path),
        mimeType: 'application/octet-stream',
        fileSize: null,
      };
