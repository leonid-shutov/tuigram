/** @type {AuthSelf['leave']} */
(message, code) => {
  Crash.exit(message, code);
  return new Promise(() => {});
};
