const { account } = self.backend;

// The stored session was not accepted: revoked, its key refused, or a 2FA password asked for. The
// account is forgotten and the app starts over, so the next run signs in with its screens and
// recovery. If it cannot be forgotten, that next run would land here again, so it ends in auth.fail
// instead of a restart loop. Either way nothing waiting on the session may run.
/** @param {unknown} error */
const startOver = async (error) => {
  console.log(`[auth] stored session not accepted: ${Explain.line(error)}`);
  const forgotten = await Result.fromPromise(account.forget());
  return forgotten.ok ? self.leave(null, __restartExitCode) : self.fail(error);
};

// Only the sign-in itself holds up the tree. A known account goes straight on, its session
// confirmed behind it while the rest of the app loads and paints; `ready` is what Telegram calls at
// startup wait on (`start`).
account
  .signIn(self.prompts)
  .finally(() => self.ui.dispose())
  .then(({ ready }) => ({ ready: ready.catch(startOver) }), self.fail);
