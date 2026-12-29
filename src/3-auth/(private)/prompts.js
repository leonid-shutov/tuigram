/** @type {AuthSelf['prompts']} */
({
  // The shipped key, or one the user gave: ask for theirs (an ordinary setup step on screen; the
  // real reason goes only to the log). The form cannot change TUIGRAM_API_ID / TUIGRAM_API_HASH, so
  // a key from the environment ends in auth.fail.
  credentials: async (error) => {
    const { source } = config.credentials;
    if (source === 'env') return null;
    console.log(`app key not accepted (${source}): ${Explain.line(error)}`);
    const credentials = await self.ui.credentialsForm({ invalid: source !== 'shipped' });
    self.saveCredentials(credentials);
    return credentials;
  },
  qrCode: (usePhone) => self.ui.qrLogin(usePhone),
  phone: () => self.ui.phoneNumber(),
  code: (state) => self.ui.phoneCode(state),
  password: ({ invalid }) => self.ui.passwordPrompt(invalid),
});
