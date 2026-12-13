// The sender's name keeps no folders and nothing Windows or a terminal can't take.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u001f\u007f<>:"/\\|?*]/gu;

/** @param {number} n */
const pad = (n) => String(n).padStart(2, '0');

/** @param {Date} date */
const stamp = (date) =>
  `_${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
  `_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;

// Unnamed, it is named as Telegram Desktop does: photo_2026-12-13_10-22-33.jpg.
/** @type {typeof Media.fileName} */
(media, date = null) => {
  const given = media.fileName === null ? '' : node.path.basename(media.fileName).replace(UNSAFE, '_').trim();
  if (given !== '' && !/^\.+$/u.test(given)) return given;
  return `${media.type}${date === null ? '' : stamp(date)}.${Media.extension(media.mimeType)}`;
};
