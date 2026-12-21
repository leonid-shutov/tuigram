// report.pdf, then report (1).pdf, report (2).pdf…: COPYFILE_EXCL never replaces a file, even one
// that appears between two attempts.
/**
 * @param {string} from
 * @param {string} dir
 * @param {string} name
 */
const copyAside = async (from, dir, name) => {
  await node.fs.promises.mkdir(dir, { recursive: true });
  const { name: stem, ext } = node.path.parse(name);
  for (let n = 0; ; n++) {
    const to = node.path.join(dir, n === 0 ? name : `${stem} (${n})${ext}`);
    try {
      await node.fs.promises.copyFile(from, to, node.fs.constants.COPYFILE_EXCL);
      return to;
    } catch (error) {
      if (Object(error).code !== 'EEXIST') throw error;
    }
  }
};

/** @param {string} path */
const shown = (path) => {
  const fromHome = node.path.relative(config.paths.home, path);
  return fromHome.startsWith('..') || node.path.isAbsolute(fromHome) ? path : node.path.join('~', fromHome);
};

/** @type {Actions['saveSelected']} */
async () => {
  const message = ui.chat.selectedMessage;
  const medium = ui.chat.selectedMedium;
  if (message === null || message.pending || medium === null || !Media.isFile(medium)) {
    return void ui.chat.flashStatus(Locale.t('no file'));
  }
  const saved = await Result.fromPromise(
    actions
      .cacheMedia(medium)
      .then((file) => copyAside(file, config.paths.downloads, Media.fileName(medium, message.date))),
  );
  if (!saved.ok) return void ui.errors.report(Locale.t('Could not save the file.'), saved.error);
  ui.chat.flashStatus(Locale.t('saved to %s', shown(saved.unwrap())), 4000);
};
