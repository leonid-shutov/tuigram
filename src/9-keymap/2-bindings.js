/** @param {KeymapBindingConfig} config */
const group = (config) => Keymap.extras.createBindingLookup(config).bindings;

({
  // Always active, so these are the chords that must also work mid-message.
  global: group({
    'app.cycleNext': 'tab',
    'app.cyclePrevious': 'shift+tab',
    'app.focusDialogs': 'alt+1',
    'app.focusChat': 'alt+2',
    'app.focusPrompt': 'alt+3',
    'app.search': 'ctrl+p',
    'app.help': 'alt+k',
    'app.openConfig': 'ctrl+e',
    'app.restart': 'ctrl+r',
    'app.errors': 'alt+e',
  }),

  // The unmodified pane jumps. Installed only in the panes that are not a text field, which is
  // what keeps them from firing while a message is being typed.
  panes: group({
    'app.focusDialogs': '1',
    'app.focusChat': '2',
    'app.focusPrompt': '3',
    'app.search': '/',
    'app.help': '?',
    'app.errors': '!',
    'app.upgrade': 'shift+u',
    'app.dismissUpdate': 'shift+x',
  }),

  // Their own layers, enabled only once Telegram has said the account has News: `alt+n` always,
  // `n` only in the panes that are not a text field, like the pane jumps.
  news: group({ 'news.open': 'alt+n' }),
  newsPanes: group({ 'news.open': 'n' }),

  dialogs: group({
    'dialogs.down': ['j', 'down', '<wheeldown>'],
    'dialogs.up': ['k', 'up', '<wheelup>'],
    'dialogs.first': 'gg',
    'dialogs.last': 'shift+g',
    'dialogs.open': ['return', '<click>'],
    'dialogs.widen': 'shift+l',
    'dialogs.narrow': 'shift+h',
    'dialogs.emoji': 'e',
  }),

  // Their own layers, in the chat list and the messages, enabled only while a chat is open.
  openChat: group({
    'openChat.close': 'escape',
  }),

  // Their own layer, enabled only once the account has folders to move between.
  folders: group({
    'folders.next': ['l', 'right'],
    'folders.previous': ['h', 'left'],
    'folders.pick': 'f',
  }),

  // The wheel scrolls a long message's text before it moves on: its first binding wins, and the
  // scroll rejects once the text is at that end.
  chat: group({
    'chat.scrollDown': ['shift+j', 'shift+down', '<wheeldown>'],
    'chat.scrollUp': ['shift+k', 'shift+up', '<wheelup>'],
    'chat.down': ['j', 'down', '<wheeldown>'],
    'chat.up': ['k', 'up', '<wheelup>'],
    'chat.first': 'gg',
    'chat.last': 'shift+g',
    'chat.seekForward': ['l', 'right'],
    'chat.seekBack': ['h', 'left'],
    'chat.albumNext': ['l', 'right'],
    'chat.albumPrevious': ['h', 'left'],
    'chat.actions': ['space', '<rightclick>'],
    'chat.mark': 'm',
    // Over the pane jump's `/`, which finds a chat: here it finds a message.
    'chat.search': '/',
  }),

  message: group({
    'message.open': ['return', '<doubleclick>'],
    'message.save': 's',
    'message.openOutside': 'o',
    'message.copy': ['y', 'c'],
    'message.view': 'v',
    'message.edit': 'e',
    'message.reply': 'r',
    'message.react': 'a',
    'message.comments': 't',
  }),

  // Their own layer, bound whether or not messages are marked; the one above only while none is.
  messages: group({
    'messages.forward': 'f',
    'messages.delete': 'd',
  }),

  prompt: group({
    'prompt.send': 'return',
    'prompt.exit': 'escape',
    'prompt.attach': 'ctrl+o',
    // Windows Terminal pastes on ctrl+v itself, and only text: the ctrl+v there reaches the app
    // only where that binding is taken off, and the hint shows alt+v.
    'prompt.paste': process.platform === 'win32' ? ['alt+v', 'ctrl+v'] : 'ctrl+v',
  }),

  // `promptJumps` in config.json: the pane jumps reach into the message box, and the digits they
  // take move to alt, which the box's own layer claims over the global `alt+1`/`alt+2`.
  promptJumps: group({
    'app.focusDialogs': '1',
    'app.focusChat': '2',
    'prompt.typeOne': 'alt+1',
    'prompt.typeTwo': 'alt+2',
  }),

  // Typing goes to the query, so moving takes the arrows or a ctrl chord: fzf's and Telescope's
  // ctrl+j/k and ctrl+n/p. Most terminals send ctrl+j as a bare linefeed, which `return` is not.
  picker: group({
    'picker.down': ['down', 'ctrl+n', 'ctrl+j', 'linefeed', '<wheeldown>'],
    'picker.up': ['up', 'ctrl+p', 'ctrl+k', '<wheelup>'],
    'picker.pageDown': 'pagedown',
    'picker.pageUp': 'pageup',
    'picker.first': 'ctrl+home',
    'picker.last': 'ctrl+end',
    'picker.pick': ['return', '<click>'],
    'picker.close': ['escape', '<clickoutside>'],
  }),

  // Nothing is typed here, so vim's j/k work.
  choice: group({
    'choice.down': ['j', 'down', 'ctrl+n', '<wheeldown>'],
    'choice.up': ['k', 'up', 'ctrl+p', '<wheelup>'],
    'choice.pick': ['return', 'linefeed', '<click>'],
    'choice.close': ['escape', '<clickoutside>'],
  }),

  viewer: group({
    'viewer.play': ['return', 'space'],
    'viewer.seekForward': ['l', 'right'],
    'viewer.seekBack': ['h', 'left'],
    'viewer.albumNext': ['l', 'right'],
    'viewer.albumPrevious': ['h', 'left'],
    'viewer.openOutside': 'o',
    'viewer.close': ['escape', '<clickoutside>'],
  }),

  // The picker is modal, netrw-style: these navigate, and `/` opens the filter. The filter layer
  // below deliberately claims almost nothing, so every printable key falls through to the
  // renderable and lands in the filter.
  filePickerBrowse: group({
    'filePicker.down': ['j', 'down', '<wheeldown>'],
    'filePicker.up': ['k', 'up', '<wheelup>'],
    'filePicker.first': 'gg',
    'filePicker.last': 'shift+g',
    'filePicker.open': ['return', 'l', 'right', '<doubleclick>'],
    'filePicker.goUp': ['h', 'left', '-'],
    'filePicker.filter': '/',
    'filePicker.cancel': ['escape', '<clickoutside>'],
  }),

  filePickerFilter: group({
    'filePicker.down': ['down', '<wheeldown>'],
    'filePicker.up': ['up', '<wheelup>'],
    'filePicker.acceptFilter': 'return',
    'filePicker.backspace': 'backspace',
    'filePicker.cancel': ['escape', '<clickoutside>'],
  }),
});
