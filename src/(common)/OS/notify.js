// Message text is anyone's to write, and PowerShell runs `$(…)` inside a string, so on Windows the
// text goes in the environment, not the command (see OS/open.js).
/** @type {Record<string, (title: string, text: string) => [string, string[], Record<string, string>?]>} */
const platforms = {
  linux: (title, text) => ['notify-send', ['--app-name=tuigram', title, text]],
  darwin: (title, text) => [
    'osascript',
    ['-e', `display notification ${JSON.stringify(text)} with title ${JSON.stringify(title)}`],
  ],
  win32: (title, text) => [
    'powershell',
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      'New-BurntToastNotification -Text $env:TUIGRAM_TITLE, $env:TUIGRAM_TEXT',
    ],
    { TUIGRAM_TITLE: title, TUIGRAM_TEXT: text },
  ],
};

/** @type {typeof OS.notify} */
(title, body = '') => {
  const text = String(body).replace(/\s+/g, ' ').trim();
  const [cmd, args, env] = (platforms[process.platform] ?? platforms.linux)(title, text);
  spawnDetached('notify', cmd, args, env);
};
