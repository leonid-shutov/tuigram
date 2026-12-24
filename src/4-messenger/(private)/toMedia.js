// Normalises mtcute's media into a plain, presentation-free descriptor: a `type` plus the
// metadata mtcute has already parsed.
const { Thumbnail } = npm['@mtcute/node'];

// The stripped thumbnail ('i') is a ~40px JPEG carried inside the message; mtcute's Thumbnail
// splices the standard JPEG tables back on, so these bytes are decodable with no download.
// The 800px box ('x') costs a request, so keep only its file id and leave fetching to the UI.
// Not every photo has one, so fall back to the 320px box ('m'), then give up.
/** @param {import('@mtcute/node').Photo | import('@mtcute/node').Video} media */
const image = (media) => {
  const stripped = media.getThumbnail(Thumbnail.THUMB_STRIP)?.location;
  const box =
    media.getThumbnail(Thumbnail.THUMB_800x800_BOX) ?? media.getThumbnail(Thumbnail.THUMB_320x320_BOX) ?? null;
  return {
    preview: ArrayBuffer.isView(stripped) ? stripped : null,
    thumbId: box?.fileId ?? null,
    thumbKey: box?.uniqueFileId ?? null,
    thumbSize: box?.fileSize ?? null,
    thumb: null,
    width: media.width,
    height: media.height,
  };
};

// Everything the full medium can be downloaded and opened with: the file id mtcute generates
// for the largest available size, plus what the sender told us it is called and typed as.
/** @param {import('@mtcute/node').RawDocument} media */
const fileInfo = (media) => ({
  fileId: media.fileId,
  fileKey: media.uniqueFileId,
  fileName: media.fileName ?? null,
  mimeType: media.mimeType,
  fileSize: media.fileSize ?? null,
});

// A photo is the one medium that names itself: never a file name, always a JPEG.
/** @param {import('@mtcute/node').Photo} media */
const photoInfo = (media) => ({
  fileId: media.fileId,
  fileKey: media.uniqueFileId,
  fileName: null,
  mimeType: 'image/jpeg',
  fileSize: media.fileSize ?? null,
});

/** @type {MessengerSelf['toMedia']} */
(message) => {
  // .media rebuilds its object on every access, so read it once.
  const media = message.media;

  if (media === null) {
    // mtcute returns null both for "no media" and for a type it doesn't model; only latter is media.
    const { raw, action } = message;
    if (action?.type === 'call') {
      const reason =
        action.reason?._ === 'phoneCallDiscardReasonMissed'
          ? 'missed'
          : action.reason?._ === 'phoneCallDiscardReasonBusy'
            ? 'busy'
            : action.reason?._ === 'phoneCallDiscardReasonDisconnect'
              ? 'disconnect'
              : null;
      return { type: 'call', isVideo: action.isVideo, duration: action.duration, reason };
    }
    const attached = raw._ !== 'messageService' && raw.media && raw.media._ !== 'messageMediaEmpty';
    if (!attached) return null;
    return { type: raw.media?._ === 'messageMediaWebPage' ? 'webpage' : 'unknown' };
  }

  const { type } = media;
  switch (type) {
    case 'photo':
      return { type, ...image(media), ...photoInfo(media) };
    case 'video':
      return {
        type,
        duration: media.duration,
        isAnimation: media.isAnimation,
        isRound: media.isRound,
        ...image(media),
        ...fileInfo(media),
      };
    case 'voice':
      return { type, duration: media.duration, ...fileInfo(media) };
    case 'audio':
      return { type, duration: media.duration, title: media.title, performer: media.performer, ...fileInfo(media) };
    case 'sticker':
      return { type, emoji: media.emoji, ...fileInfo(media) };
    case 'document':
      return { type, ...fileInfo(media) };
    case 'contact':
      return { type, firstName: media.firstName, lastName: media.lastName };
    case 'poll':
      return { type, question: media.question };
    case 'dice':
      return { type, emoji: media.emoji, value: media.value };
    case 'game':
    case 'invoice':
    case 'venue':
      return { type, title: media.title };
    case 'todo':
      return { type, title: media.title.text };
    // location, live_location, story, paid, webpage and widget carry nothing beyond their type
    default:
      return { type };
  }
};
