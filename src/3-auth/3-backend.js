createBackend({
  world: { telegram: world.telegram },
  config: {
    paths: { session: config.paths.session, cache: config.paths.cache },
    // The `credentials` step blocks on the form until both are set, so they exist by the time this runs.
    // eslint-disable-next-line no-extra-parens -- JSDoc type-assertion cast, not redundant
    credentials: /** @type {{ apiId: string, apiHash: string }} */ (config.credentials),
    proxy: config.proxy,
  },
  console,
});
