const LOGOUT_SUFFIXES = ['', '-wal', '-shm'];
const REVOKE_TIMEOUT = 10_000;

/** @type {AccountModule['logOut']} */
async () => {
  const revoke = self.client.logOut().then(
    () => true,
    () => false,
  );
  const revoked = await Promise.race([revoke, node.timers.promises.setTimeout(REVOKE_TIMEOUT, false)]);
  for (const suffix of LOGOUT_SUFFIXES) {
    Result.from(() => node.fs.rmSync(config.paths.session + suffix, { force: true }));
  }
  return revoked;
};
