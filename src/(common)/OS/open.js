// Windows has no opener that takes the path as a plain argument: cmd and PowerShell parse their
// command line as code, so `&` in a URL or `$(…)` in a file name would run. The path goes in the
// environment instead, which nothing parses.
/** @type {Record<string, (path: string) => [string, string[], Record<string, string>?]>} */
const openers = {
  linux: (path) => ['xdg-open', [path]],
  darwin: (path) => ['open', [path]],
  win32: (path) => [
    'powershell',
    ['-NoProfile', '-NonInteractive', '-Command', 'Start-Process -FilePath $env:TUIGRAM_OPEN'],
    { TUIGRAM_OPEN: path },
  ],
};

/** @type {typeof OS.open} */
(path) => {
  const [cmd, args, env] = (openers[process.platform] ?? openers.linux)(path);
  spawnDetached('open', cmd, args, env);
};
