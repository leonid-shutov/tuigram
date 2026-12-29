// The dispatcher moves over with every handler it has, so nothing that listens has to know.
/** @type {AccountSelf['replaceClient']} */
(credentials) => {
  self.dispatcher.unbind();
  config.credentials = credentials;
  self.client = self.createClient();
  self.dispatcher.bindToClient(self.client);
};
