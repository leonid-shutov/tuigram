const { proxyTransportFromUrl } = npm['@mtcute/node'];

/** @type {AccountSelf['createClient']} */
() => {
  const { apiId, apiHash } = config.credentials;

  /** @type {import('@mtcute/node').TelegramClientOptions} */
  const options = {
    apiId: Number(apiId),
    apiHash,
    storage: self.openStorage(),
    logLevel: 0,
    // An album arrives as one update per picture; mtcute gathers them into one message group, at
    // the cost of up to this many ms of delay on albums only. 250 is mtcute's recommended value.
    updates: { messageGroupingInterval: 250 },
  };

  if (config.proxy !== undefined) {
    try {
      const transport = proxyTransportFromUrl(config.proxy);
      options.transport = transport;
    } catch (error) {
      throw new Error('Invalid proxy', { cause: error });
    }
  }

  return new world.telegram.Client(options);
};
