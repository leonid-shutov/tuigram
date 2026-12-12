/** @type {Commands} */
({
  'app.cycleNext': { title: 'Next pane', priority: 'obvious', run: () => navigation.cycleSection(1) },
  'app.cyclePrevious': { title: 'Previous pane', run: () => navigation.cycleSection(-1) },
  'app.focusDialogs': { title: 'Chat list', run: () => navigation.select('dialogs') },
  'app.focusChat': { title: 'Messages', run: () => navigation.select('chat') },
  'app.focusPrompt': { title: 'Message box', run: () => navigation.select('messagePrompt') },
  'app.news': { title: 'News', hint: 'News', run: () => actions.openStream('news') },
  'app.search': { title: 'Jump to chat', hint: 'Search', priority: 'essential', run: () => actions.searchChats() },
  'app.help': { title: 'Keys', hint: 'Keys', priority: 'essential', run: () => actions.showKeys() },
  'app.openConfig': { title: 'Edit config', run: () => actions.openConfig() },
  'app.restart': { title: 'Restart', run: () => actions.restart() },
  'app.errors': { title: 'Errors', run: () => ui.errors.advance() },
  'app.upgrade': { title: 'Upgrade tuigram', run: () => actions.upgrade() },
  'app.dismissUpdate': { title: 'Dismiss update', run: () => actions.dismissUpdate() },
});
