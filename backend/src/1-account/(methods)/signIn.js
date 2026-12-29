// One sign-in: QR is primary; `usePhone` aborts it and falls back to phone + code.
// Every callback here exists to keep mtcute off stdin and off `console` — its defaults
// (`node:readline`, `console.log`) would fight a frontend that owns the terminal. Fresh controller
// and handler per call: a retry must not inherit an already-aborted signal.
/** @param {SignInPrompts} prompts */
const attempt = async (prompts) => {
  const controller = new AbortController();
  /** @type {string | null} */
  let invalid = null;
  /** @type {string | null} */
  let sentVia = null;

  const qrCodeHandler = prompts.qrCode(() => controller.abort('phone'));

  /** @type {Parameters<typeof account.client.start>[0]} */
  const params = {
    phone: () => prompts.phone(),
    code: () => prompts.code({ invalid: invalid === 'code', sentVia }),
    password: () => prompts.password({ invalid: invalid === 'password' }),
    codeSentCallback: (sentCode) => void (sentVia = sentCode.type),
    invalidCodeCallback: (type) => void (invalid = type),
  };

  try {
    await self.client.start({ ...params, qrCodeHandler, abortSignal: controller.signal });
  } catch (error) {
    if (controller.signal.reason !== 'phone') throw error;
    await self.client.start(params);
  }
  self.secureSession();
};

// While Telegram does not accept the app key, ask for another and sign in again on a client built
// from it, until one works or there is none to be had.
/** @param {unknown} error @param {SignInPrompts} prompts */
const recover = async (error, prompts) => {
  /** @type {unknown} */
  let failure = error;
  while (self.keyRejected(failure)) {
    await Result.fromPromise(self.client.destroy());
    const credentials = await prompts.credentials(failure);
    if (credentials === null) throw failure;
    self.replaceClient(credentials);
    failure = await attempt(prompts).then(
      () => null,
      (next) => next,
    );
  }
  if (failure !== null) throw failure;
};

// A session that has signed in before keeps its account in storage, readable without the network.
const isKnown = async () => {
  const stored = await Result.fromPromise(self.client.prepare().then(() => self.client.storage.self.fetch()));
  return stored.ok && stored.unwrap() !== null;
};

// Stands in for the phone, code and password prompts: the frontend was told it may go on, so there
// is no screen to ask on. They must reject: @mtcute/node's start() fills in any left out with a
// `node:readline` prompt on stdin, which would wait forever on a terminal the frontend owns.
const noPrompt = () => Promise.reject(new Error('the stored session needs a fresh sign-in'));

// mtcute's start() returns at its first getMe when the session is good. Anything else — revoked,
// key not accepted, a 2FA password asked for — rejects, and what then is the frontend's to say.
/** @returns {Promise<void>} */
const confirm = async () => {
  await self.client.start({ phone: noPrompt, code: noPrompt, password: noPrompt });
  self.secureSession();
};

/** @type {AccountModule['signIn']} */
async (prompts) => {
  if (await isKnown()) return { ready: confirm() };
  await attempt(prompts).catch((error) => recover(error, prompts));
  return { ready: Promise.resolve() };
};
