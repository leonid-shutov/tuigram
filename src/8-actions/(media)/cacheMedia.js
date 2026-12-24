const CACHE = node.path.join(config.paths.cache, 'media');

// The hash keeps two files of one name apart.
/** @param {FileMedia} media */
const fileNameFor = (media) => `${Hash.fnv1a(media.fileKey).toString(36)}-${Media.fileName(media)}`;

/** @type {Actions['cacheMedia']} */
async (media) => {
  const file = node.path.join(CACHE, fileNameFor(media));
  if (await Cache.touch(file)) return file;
  ui.chat.setStatus(Locale.t('downloading…'));
  try {
    return await Cache.write(file, await messenger.downloadMedia(media.fileId, media.fileSize));
  } finally {
    ui.chat.clearStatus();
  }
};
