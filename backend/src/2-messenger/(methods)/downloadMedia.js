// Unlike downloadThumb, full media is fetched only to hand it to an external viewer, so it is
// not worth caching: a large video buffered once is a large video buffered forever.
// The size matters: a file id carries none, and without it mtcute starts several staggered
// workers that keep asking for parts past the end after the file is in (docs/MTCUTE_BUGS.md).
/** @type {MessengerModule['downloadMedia']} */
(fileId, fileSize) => messenger.tg.downloadAsBuffer(fileId, { fileSize: fileSize ?? undefined });
