if (config.cli.command === 'logout') {
  self.backend.account.logOut().then((revoked) => {
    // Chat ids are the account's: another account would find them on chats they don't name.
    Result.from(() => node.fs.rmSync(config.paths.emojis, { force: true }));
    const where = revoked ? 'signed out' : 'session removed locally (Telegram was not reachable)';
    return self.leave(`${where}; deleted ${config.paths.session}`, 0);
  });
}
