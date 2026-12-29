'use strict';

const init = require('eslint-config-metarhia');

// For the files uncommonjs loads, each one an expression.
const TREE_RULES = {
  strict: 'off',
  'max-len': ['error', { code: 120, ignoreUrls: true }],
  'no-nested-ternary': 'off',
  camelcase: 'off',
  'new-cap': 'off',
  curly: 'off',
};

module.exports = [
  ...init,
  {
    // All the backend sees: a global of the frontend's is an error.
    files: ['backend/src/**/*.js'],
    rules: TREE_RULES,
    languageOptions: {
      sourceType: 'module',
      globals: {
        // uncommonjs
        node: true,
        npm: true,
        self: true,

        // common
        Obj: true,
        Result: true,
        Cache: true,
        Folder: true,
        Link: true,

        // what createBackend passes in
        world: true,
        config: true,
        AbortController: true,

        // the backend
        account: true,
        messenger: true,
      },
    },
  },
  {
    files: ['src/**/*.js'],
    rules: TREE_RULES,
    languageOptions: {
      sourceType: 'module',
      globals: {
        // uncommonjs
        node: true,
        npm: true,
        self: true,
        __rootDir: true,

        // common
        Arr: true,
        Rate: true,
        Random: true,
        OS: true,
        KeyedList: true,
        LinkedList: true,
        LinkedDialogs: true,
        Result: true,
        Crash: true,
        Explain: true,
        Message: true,
        Dialog: true,
        Folder: true,
        Place: true,
        Span: true,
        Stream: true,
        Fuzzy: true,
        Layout: true,
        Hash: true,
        Day: true,
        Base64: true,
        Link: true,
        Cells: true,
        Mouse: true,
        Version: true,
        Fetch: true,
        Engines: true,
        Cache: true,
        Sound: true,
        Speaker: true,
        Clipboard: true,

        // Update common
        Update: true,
        Source: true,
        Locale: true,

        // config common
        source: true,
        paths: true,
        themes: true,
        defaults: true,
        schema: true,
        migrate: true,
        resolveConfig: true,
        resolveTheme: true,

        // store common
        Mutation: true,
        TimelineMutation: true,
        DialogMutation: true,

        // ui common
        theme: true,
        Component: true,
        Box: true,
        Video: true,
        Text: true,
        QRCode: true,
        FilePicker: true,
        Select: true,
        SearchList: true,
        Panel: true,
        Textarea: true,
        ScrollBox: true,
        Media: true,
        Attachment: true,
        Emoji: true,
        Quote: true,
        Clip: true,
        Entities: true,
        Sender: true,
        Option: true,
        Input: true,

        // OS common
        spawnDetached: true,

        // auth common
        Frame: true,

        // chat common
        Bubble: true,
        Picture: true,
        Reactions: true,

        // keymap common
        Binding: true,

        // application
        createBackend: true,
        config: true,
        tui: true,
        Keymap: true,
        AbortController: true,
        crashReport: true,
        Channel: true,
        packageVersion: true,
        __restartExitCode: true,
        __upgradeExitCode: true,
        __upgradeFile: true,
        world: true,
        URL: true,
        screen: true,
        auth: true,
        messenger: true,
        store: true,
        ui: true,
        navigation: true,
        actions: true,
        keymap: true,
      },
    },
  },
  {
    // Plain CommonJS outside src/; prettier formats the repo at 120.
    files: ['{bin,demo,scripts,test}/**/*.js', 'backend/*.js'],
    rules: {
      'max-len': ['error', { code: 120, ignoreUrls: true }],
    },
  },
  {
    files: ['playground/**/*.js'],
    rules: {
      'max-len': ['error', { code: 120, ignoreUrls: true }],
      'no-nested-ternary': 'off',
      camelcase: 'off',
      'new-cap': 'off',
    },
  },
];
