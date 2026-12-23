// One host clipboard for the app, made on the first read. It takes what Telegram takes in a photo:
// up to 10 MB. A big image can take an X11 owner or macOS's conversion past the default second.
/** @type {import('@opentui/core').HostClipboardService | null} */
let host = null;

/** @type {typeof Clipboard.read} */
(preferredTypes) => {
  host ??= world.clipboard.create({ maxReadBytes: 10 * 1024 * 1024, timeoutMs: 5000 });
  return host.read({ preferredTypes });
};
