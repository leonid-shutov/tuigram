/** @type {AccountModule['forget']} */
async () => {
  await self.client.storage.self.store(null);
};
