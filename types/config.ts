/** Rendering protocol for chat thumbnails. 'off' is ours, not OpenTUI's: draw no images at all. */
export type ImageProtocol = 'auto' | 'kitty' | 'sixel' | 'blocks' | 'off';

export type Receipt = 'monkey' | 'tick';

/** Interface language: 'en' (default), 'ms' (Bahasa Melayu), 'ru' (Russian), 'uk' (Ukrainian),
 * 'be' (Belarusian), 'pl' (Polish), 'cs' (Czech), 'de' (German), 'es' (Spanish), 'pt' (Brazilian
 * Portuguese), 'it' (Italian), 'fr' (French), 'tr' (Turkish), 'uz' (Uzbek, Latin script),
 * 'kk' (Kazakh, Cyrillic script) or 'id' (Indonesian). Also the BCP 47 tag `Intl.PluralRules`
 * picks plural forms by. */
export type Language =
  'en' | 'ms' | 'ru' | 'uk' | 'be' | 'pl' | 'cs' | 'de' | 'es' | 'pt' | 'it' | 'fr' | 'tr' | 'uz' | 'kk' | 'id';

export type ThemePalette = {
  bg: string;
  surface: string;
  selection: string;
  fg: string;
  muted: string;
  border: string;
  accent: string;
  accentAlt: string;
  danger: string;
  warning: string;
};

export type BorderChars = {
  topLeft: string;
  topRight: string;
  bottomLeft: string;
  bottomRight: string;
  horizontal: string;
  vertical: string;
  topT: string;
  bottomT: string;
  leftT: string;
  rightT: string;
  cross: string;
};

export type ThemeDefinition = {
  palette: ThemePalette;
  borderStyle: 'rounded' | 'heavy' | 'single' | 'double';
  borderChars?: BorderChars;
  selfBorder?: string;
  selected?: string;
  /** The border of a message marked for an action on many; defaults to `warning`. Away from the
   * cursor only: the cursor keeps `selected`, and the mark shows in the border's weight. */
  marked?: string;
  /** The unread count in the dialogs list; defaults to `accent`. */
  unread?: string;
  /** The unread divider across the chat; defaults to `warning`, since `accent` is also the focused
   * pane's border it would be lost against. */
  divider?: string;
  /** Links in message text; defaults to `accentAlt`. */
  link?: string;
  /** Inline code and code blocks in message text; defaults to `warning`. */
  code?: string;
  /** The scrollbar thumb on a cut-off message's border; defaults to `fg`, the one color no theme
   * shares with a border, selected or not. */
  thumb?: string;
  senderColors?: string[];
};

export type ResolvedTheme = ThemePalette & {
  borderStyle: ThemeDefinition['borderStyle'];
  borderChars?: BorderChars;
  selfBorder: string;
  selected: string;
  marked: string;
  unread: string;
  divider: string;
  link: string;
  code: string;
  thumb: string;
  senderColors: string[];
};

export type Paths = {
  /** `$HOME`, else the OS's idea of it: where the file picker starts. */
  home: string;
  config: string;
  data: string;
  state: string;
  cache: string;
  /** The user's Downloads folder, where a saved file goes; made on the first save. */
  downloads: string;
  settings: string;
  settingsBackup: string;
  settingsSeed: string;
  uiState: string;
  credentials: string;
  session: string;
  emojis: string;
  log: string;
};

/** Parsed settings file. Unknown keys are tolerated; these are the ones config reads. */
export type Source = {
  theme?: string;
  /** Peer glyphs in the dialogs list and the chat pane header. Defaults to true; set to false
   * on terminals whose font has no emoji coverage. */
  dialogEmoji?: boolean;
  /** How chat bubbles draw thumbnails. Defaults to 'auto'. */
  imageProtocol?: ImageProtocol;
  /** The key hint bar along the bottom edge. Defaults to true; set to false to reclaim the row. */
  hints?: boolean;
  /** Clicks and the wheel in tuigram. Defaults to true; false leaves the mouse to the terminal. */
  mouse?: boolean;
  /** `1` and `2` jump out of the message box like they do from the panes, and `alt+1`/`alt+2`
   * type the digits instead. Defaults to false. */
  promptJumps?: boolean;
  /** Defaults to 'monkey'. */
  receipt?: Receipt;
  /** Interface language. Defaults to 'en'; see `Language`. */
  language?: Language;
  /** Proxy URL to connect through, e.g. `socks5://user:pass@host:port`,
   * `http://host:port`, or a `t.me/proxy?...` MTProxy link. Unset connects directly. */
  proxy?: string;
  /** Check registry.npmjs.org / the tap formula for a newer release, once a day at most.
   * Defaults to true; $TUIGRAM_UPDATE overrides both this and the default. */
  updateCheck?: boolean;
} & Record<string, unknown>;

/** One entry of the `config.schema.fields` table: a `Source` field's default, whether
 * `config.reload()` may recompute it live, and how to tell a valid value from a bad one. */
export type ConfigSchemaField<T> = {
  default: T;
  hotReload: boolean;
  validate: (value: unknown) => boolean;
};

export type ConfigSchema = {
  theme: ConfigSchemaField<string>;
  dialogEmoji: ConfigSchemaField<boolean>;
  hints: ConfigSchemaField<boolean>;
  mouse: ConfigSchemaField<boolean>;
  promptJumps: ConfigSchemaField<boolean>;
  imageProtocol: ConfigSchemaField<ImageProtocol>;
  receipt: ConfigSchemaField<Receipt>;
  language: ConfigSchemaField<Language>;
  proxy: ConfigSchemaField<string | undefined>;
  updateCheck: ConfigSchemaField<boolean>;
};
