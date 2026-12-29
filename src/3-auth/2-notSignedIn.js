if (config.cli.command === 'logout' && !node.fs.existsSync(config.paths.session)) self.leave('not signed in', 0);
