import * as _opentui from '@opentui/core';
import {
  TelegramClient,
  Message as MtCuteMessage,
  MessageEntity as MtCuteMessageEntity,
  Dialog as MtCuteDialog,
  User as MtCuteUser,
  MessageReactions,
  UserStatusUpdate,
  tl,
} from '@mtcute/node';
import { Dispatcher } from '@mtcute/dispatcher';
import {
  Message,
  DeleteScope as _DeleteScope,
  Entity,
  Dialog as _Dialog,
  Folder as _Folder,
  FileMedia as _FileMedia,
  Attachment as _Attachment,
  Outgoing as _Outgoing,
  ImageMedia,
  Media,
  PendingMessage,
  Presence,
  Reaction,
  ReactionRules,
  TypingStatus,
  InboxUnread,
  Place as _Place,
  Stream as _Stream,
  Thread,
  Discussion,
  ListedPlace as _ListedPlace,
  Page,
  Span as _Span,
  PageRequest,
} from './domain';
import { KeyedList as _KeyedList, LinkedList as _LinkedList } from './collections';
import {
  Paths,
  Source,
  ThemeDefinition,
  ResolvedTheme,
  ImageProtocol as _ImageProtocol,
  Receipt as _Receipt,
  Language as _Language,
  ConfigSchema,
} from './config';

import * as _timers from 'node:timers';
import * as _events from 'node:events';
import * as _crypto from 'node:crypto';
import * as _fs from 'node:fs';
import * as _os from 'node:os';
import * as _path from 'node:path';
import * as _child_process from 'node:child_process';
import * as _url from 'node:url';
import * as _assert from 'node:assert';
import * as _https from 'node:https';
import * as _buffer from 'node:buffer';
import { Result as _Result } from 'metautil';

declare global {
  type ImageProtocol = _ImageProtocol;
  type Receipt = _Receipt;
  type Language = _Language;
  /** Global because `Media.isFile` narrows to it and `actions` passes it around. */
  type FileMedia = _FileMedia;
  type Attachment = _Attachment;
  type Outgoing = _Outgoing;
  type MessagePromptEventMap = {
    send: [outgoing: Outgoing];
    edit: [messageId: number, text: string];
    exit: [];
  };

  const tui: typeof _opentui;
  /** `@opentui/keymap`, by entry point — the subpaths `npm` cannot reach. Injected like `tui`. */
  const Keymap: {
    host: typeof import('@opentui/keymap/opentui');
    extras: typeof import('@opentui/keymap/extras');
  };
  /** Every dependency in package.json, keyed by package name. Named ones are typed. */
  const npm: Record<string, any> & {
    '@opentui/qrcode': typeof import('@opentui/qrcode');
    '@mtcute/node': typeof import('@mtcute/node');
    '@mtcute/dispatcher': typeof import('@mtcute/dispatcher');
    '@opentui/keymap': typeof import('@opentui/keymap');
    metautil: typeof import('metautil');
    'string-width': typeof import('string-width').default;
    'opus-decoder': typeof import('opus-decoder');
    'codec-parser': typeof import('codec-parser').default;
  };
  /** The subset of `config` that config.reload recomputes in place; see [[config.reload]] below. */
  type ConfigSelf = {
    theme: ResolvedTheme;
    /** Whether the dialogs list and the chat pane header prefix each peer with an emoji. */
    dialogEmoji: boolean;
    /** How chat bubbles draw thumbnails; 'off' keeps the text placeholders. */
    imageProtocol: ImageProtocol;
    /** Whether the key hint bar occupies the bottom row. */
    hints: boolean;
    /** Whether tuigram takes the mouse; applied to the renderer by openConfig after a reload. */
    mouse: boolean;
    /** Whether bare `1`/`2` jump out of the message box, and `alt+1`/`alt+2` type the digits. */
    promptJumps: boolean;
    receipt: Receipt;
    /** Interface language; see `Language`. */
    language: Language;
  };

  const config: ConfigSelf & {
    /** Credentials are strings everywhere they are read from (env, JSON file, the form, the shipped
     * key). `source` says which one won; `undefined` means none did and the form is next. */
    credentials: {
      apiId: string | undefined;
      apiHash: string | undefined;
      source: 'env' | 'file' | 'shipped' | undefined;
    };
    cli: { command: string | null; args: string[] };
    /** Hardcoded, not config.json fields: see config.history. */
    history: {
      /** Messages a chat opens with, and what a cached chat is trimmed back to once left. */
      firstPageSize: number;
      /** Messages each scroll past the top fetches. */
      pageSize: number;
      /** At most this many chats stay cached, the open one among them: the top of the chat list at
       * start, then the ones opened most recently. */
      maxCachedChats: number;
    };
    /** Hardcoded, not a config.json field: see config.cache. */
    cache: {
      /** A cached file no hit has touched for this long is deleted at the next start. */
      maxAgeMs: number;
    };
    paths: Paths;
    /** The parsed, migrated, validated `config.json` snapshot theme/dialogEmoji/hints/imageProtocol/
     * proxy are derived from at boot; refreshed by `config.reload()`. */
    source: Source;
    /** Fixing up an old `config.json` shape — nothing else. See docs/decisions/0001-*. */
    migrations: {
      /** Runs every entry in `config.migrations.migrate`'s list; each checks its own old-shape marker
       * and no-ops (same reference) when it isn't there. */
      migrate: (source: Record<string, unknown>) => { source: Source; changed: boolean };
    };
    /** What config.json's keys mean, their defaults, and how config.json gets loaded/validated. */
    schema: {
      defaults: {
        senderColors: string[];
        imageProtocols: ImageProtocol[];
        receipts: Receipt[];
        languages: Language[];
      };
      fields: ConfigSchema;
      /** Narrows an arbitrary config.json key to one `fields` actually has an entry for. */
      isSchemaKey(key: string): key is keyof ConfigSchema;
      /** Reads config.json, runs it through `config.migrations.migrate`, validates it against
       * `fields`, and (if a migration actually changed something) rewrites `config.json`, all
       * against `config.paths`; used at boot and again by `config.reload()`. */
      resolveConfig: () => Source;
      /** `config.source[key] ?? field.default` for every field, collected into one plain
       * object — the values a fresh config.json would resolve to if it existed right now.
       * Used to seed the editor buffer on first `ctrl+e`. */
      resolveDefaults: () => Source;
    };
    /** The theme catalog and how a theme name becomes a full palette. */
    themes: {
      definitions: Record<string, ThemeDefinition>;
      resolve: (source: Source) => ResolvedTheme;
    };
    /** The glyphs set by hand, by chat id, read once at boot from emojis.json; a chat missing here
     * shows its hashed one. Changed only through `setEmoji`. */
    emojis: Map<number, string>;
    /** Set a chat's glyph, or with null go back to the hashed one, and save emojis.json. The caller
     * repaints. */
    setEmoji(chatId: number, glyph: string | null): Promise<string>;
    /** Proxy URL to connect through, read once at boot; unset connects directly. */
    proxy: string | undefined;
    /** Whether to check registry.npmjs.org / the tap formula for a newer release, once a day at
     * most, read once at boot from config.json + $TUIGRAM_UPDATE. Not in ConfigSelf: reload()
     * skips every field whose `hotReload` is false, and this one's check already ran. */
    updateCheck: boolean;
    /**
     * Re-read config.json and recompute theme/hints/dialogEmoji/imageProtocol in place. Layout
     * decisions already baked in at boot (the hints bar's presence, the terminal background) need
     * a restart regardless; this only refreshes what later reads `config.*` live.
     */
    reload(): void;
  };

  namespace Message {
    const pending: (text: string, media?: Media[], replyTo?: Message['replyTo']) => PendingMessage;
    /** What tells `message` apart from any other, in its chat or another: its chat and its id. */
    const key: (message: Pick<Message | PendingMessage, 'chatId' | 'id'>) => string;
    /** Narrows to a message the server has confirmed: false for null and for our pending ones. */
    const isConfirmed: (message: Message | PendingMessage | null) => message is Message;
    /** One-line summary of a message: its text, else a label for its media; null for none. */
    const preview: (message: Message | PendingMessage | null | undefined) => string | null;
    /** A message found for `query`, as the picker lists it: who sent it and when, over its text from
     * a little before the match. */
    const toPickerItem: (message: Message, query: string) => PickerItem<number>;
    /** True when `message` reads as part of `previous`'s burst: same sender, same day, minutes apart. */
    const continues: (previous: Message | PendingMessage | undefined, message: Message | PendingMessage) => boolean;
    /** True when both carry the same text, formatted the same way. */
    const sameText: (a: Message, b: Message) => boolean;
    /** True when both carry the same reactions, in the same order. */
    const sameReactions: (a: Message, b: Message) => boolean;
    /** `incoming`, with each reaction whose owner it doesn't know (`mine: null`) taking `cached`'s word
     * for it by key, or not ours when `cached` doesn't have it. */
    const mergeReactions: (cached: Reaction[], incoming: Reaction[]) => Reaction[];
    /** The account's reactions to `message` once `key` is toggled: taken back if it is one of them,
     * added if not, with no more than `limit` of them. Its paid reaction is never among them. */
    const toggleReaction: (message: Message, key: string, limit: number) => string[];
    /** True when `message` answers a message in its chat that is not resolved yet: the reply still
     * lacks the original's sender and text. */
    /** What a reply quotes of `target`: its sender (`You` for ours) and a line of it; `deleted`
     * when it is gone (null). */
    const quote: (target: Message | null) => Omit<NonNullable<Message['replyTo']>, 'id'>;
    /** Where the run of our messages that ends the chat, and that the other side hasn't read past
     * `readUpTo` yet, starts in `messages`, pending ones included; `messages.length` when the chat
     * ends on anything else. */
    const outboxUnreadFrom: (messages: readonly (Message | PendingMessage)[], readUpTo: number) => number;
    /** Whether any Telegram message behind `message` (an album has several) is newer than `id`. */
    const isAfter: (message: Message, id: number) => boolean;
    /** Where the run of new messages starts in `messages`, the divider above it: at the first message
     * from someone else past `after`, the read mark as the chat came into view; `messages.length` for
     * none. */
    const inboxUnreadFrom: (messages: readonly (Message | PendingMessage)[], after: number) => number;
    /** How many Telegram messages from someone else in `messages` are past `after`, each part of an
     * album counted, as Telegram counts unread. */
    const inboxUnreadCount: (messages: readonly (Message | PendingMessage)[], after: number) => number;
    /** Every http(s) link in `message`, once per target, in text order: its text as shown, and
     * where it goes. */
    const links: (message: Message | PendingMessage) => { label: string; url: string }[];
    /** Whether opening `message` does anything: a medium for the system's viewer, or a link. */
    const isOpenable: (message: Message | PendingMessage) => boolean;
    /** Whether `message` is ours and confirmed, so its text can be edited. */
    const isEditable: (message: Message | PendingMessage) => boolean;
    const awaitsQuote: (
      message: Message | PendingMessage,
    ) => message is Message & { replyTo: NonNullable<Message['replyTo']> & { id: number } };
  }

  namespace Dialog {
    function fromMessage(message: Message, unreadCount?: number): Dialog;
    /** An unread count as shown in the dialogs list, capped at '99+'; null for none. */
    function unreadBadge(count: number): string | null;
    /** The dialog's unread messages as a divider would mark them; null when it has none. */
    function inboxUnread(dialog: Dialog): InboxUnread | null;
    /** The first dialog per chat id, in their order. */
    function unique(dialogs: Iterable<Dialog>): Dialog[];
    /** A picker row for the dialog: its name, its last message, and its chat id as the value. */
    function toPickerItem(dialog: Dialog): PickerItem<number>;
  }

  type DeleteScope = _DeleteScope;
  type Dialog = _Dialog;
  type Folder = _Folder;

  namespace Folder {
    /** "All chats": every chat outside the archive, in the main list's own order. */
    const ALL: _Folder;
    /** The archive: a list of its own, with the folder id Telegram reserves for it. */
    const ARCHIVE: _Folder;
    /** The folders to move between: "All chats", the archive when it has chats, then the user's. */
    const withArchive: (folders: readonly _Folder[], archived: boolean) => _Folder[];
    /** A folder's title as the interface shows it: "All chats" and the archive follow the
     * language, the user's folders keep their own text. */
    const title: (folder: _Folder) => string;
    /** Whether a folder's rules and peer lists take in this dialog; Telegram's own filter, ported. */
    const includes: (folder: _Folder, dialog: Dialog) => boolean;
    /** The folder's chats: its pinned ones in their order, then the rest, latest activity first. */
    const view: (folder: _Folder, dialogs: Iterable<Dialog>) => Dialog[];
  }

  type Place = _Place;
  type ListedPlace = _ListedPlace;
  namespace Place {
    /** What tells a place apart from any other, as a Map's key. */
    function key(place: _Place): string;
    function equals(a: _Place, b: _Place): boolean;
    /** Whether a message that just arrived belongs at the place's newest end: one of its chat's, or of
     * its thread's. */
    function takes(place: _Place, message: Message): boolean;
    /** Whether the place takes what is written in it, the account's rights aside: a channel only read
     * is writable here, and Telegram refuses the message. */
    function isWritable(place: _Place): boolean;
    /** Whether the place has a row of its own in the chat list. */
    function isListed(place: _Place): place is _ListedPlace;
    /** Whether the place is the thread that starts from the message `id`, in the thread's chat. */
    function startsFrom(place: _Place, id: number): boolean;
    /** The chat a message written in the place goes to, a thread's discussion group; null where
     * nothing can be written. */
    function recipient(place: _Place): number | null;
    /** The message anything written in the place answers unless it answers another: a thread's
     * first, the group's copy of the post; null for a chat or a stream. */
    function threadIdOf(place: _Place): number | null;
  }

  type Stream = _Stream;
  namespace Span {
    /** Take into `span` what `other` has past either end of it, when no message can be missing between
     * the two. Answers what it took, or null when there may be a gap. */
    function join<M extends ChatMessage>(span: _Span, other: _Span<M>): M[] | null;
  }
  namespace Stream {
    /** What each stream is called, in English. */
    const TITLES: Record<_Stream, Locale.TextLabel>;
    /** What a stream is called, in the interface language. */
    function title(stream: _Stream): string;
    function toPickerItem(stream: _Stream): PickerItem<_ListedPlace>;
  }

  namespace Emoji {
    /** Every glyph a chat can show — see the file header before editing. `auto` marks the ones a
     * chat can get on its own. */
    const catalog: { glyph: string; name: string; auto?: true }[];
    /** The chat's own `auto` glyph, stable for its id whatever the catalog's order. */
    function fromHash(chatId: number): string;
    /** The chat's glyph: the one set by hand, else the hashed one. */
    function of(chatId: number, assigned: string | null): string;
    /** A stream's glyph, its own and fixed. */
    function ofStream(stream: Stream): string;
  }

  namespace Attachment {
    /** The medium a pending message shows for `attachment`: a photo draws the picture itself. */
    const medium: (attachment: Attachment) => Media;
  }

  namespace Media {
    /** Narrows to the variants carrying an image; the union's only tag test for it. */
    function isImage(media: Media | null): media is ImageMedia;
    /** Whether the medium carries something downloadable. Contacts, polls and dice do not. */
    function isFile(media: Media): media is FileMedia;
    /** Whether the medium is a file for the system's viewer: any but a sticker. */
    function isOpenable(media: Media): media is FileMedia;
    /** File extension to give a downloaded medium the sender left unnamed. */
    const extension: (mimeType: string) => string;
    /** A name to write the medium's file under: the sender's, with no folders and no character
     * Windows refuses; else its type, the `date` it was sent when given, and its extension. */
    const fileName: (media: FileMedia, date?: Date | null) => string;
    /** One-line label for a medium with no caption of its own — 📷 Photo, 🎬 GIF, etc. */
    const label: (media: Media) => string;
    /** A length of time as a clock shows it: 0:07, 12:30. */
    const time: (seconds: number) => string;
    /** How the app plays `media` itself; null for what it leaves to the system's player. */
    const playable: (media: FileMedia) => Playable | null;
  }

  const LinkedDialogs: { from: (dialogs: Dialog[]) => import('./domain').LinkedDialogsHandle };

  namespace LinkedList {
    function from<T>(values?: Iterable<T>): _LinkedList<T>;
  }

  namespace KeyedList {
    /** Throws on a repeated key: the index could only name one of them. */
    function from<T, K>(items: Iterable<T>, keyOf: (item: T) => K): _KeyedList<T, K>;
  }

  type Result<T = unknown> = _Result<T>;
  const Result: typeof _Result & {
    /** Wrap an already-created promise as a Result, without a thunk — for a single call already
     * in hand. Use `Result.fromAsync` instead when the body is more than one expression. */
    fromPromise<T>(promise: Promise<T>): Promise<_Result<T>>;
  };

  /** Process termination: `hard` for a crash, `soft` for one the app survives, `exit` for a
   * clean shutdown. */
  namespace Crash {
    /** Restore the terminal, print to stderr, exit 1. Never returns. */
    function hard(error: unknown, notice?: string): never;
    /**
     * Log the stack and keep going. Failures the user should see about go through
     * `ui.errors.report`; this is for the ones they neither caused nor can act on.
     */
    function soft(error: unknown): void;
    /**
     * The graceful counterpart to `hard`: dispose the auth UI, restore the terminal, close the
     * Telegram client, then write `tuigram: <message>` to stderr (unless it's null) and exit with
     * `code`. Returns before the process goes down — the exit waits on the client closing — so a
     * caller that has more statements after it must `return`.
     */
    function exit(message: string | null, code: number): void;
  }

  namespace Explain {
    /** The one-line technical summary for an expanded toast — `error.text`/`.message`, trimmed
     * to its first line. Not the full stack; see `Explain.stack` for that. */
    function line(error: unknown): string;
    /**
     * An error's stack when it has one, else its string form. Duck-typed because errors cross
     * into this VM from the Node realm, where `Error` is a different constructor.
     */
    function stack(error: unknown): string;
  }

  namespace Arr {
    /** Each item under its own `key`, for lookups by that field; a later duplicate wins. */
    function keyBy<T, K extends keyof T>(key: K, items: readonly T[]): Map<T[K], T>;
  }

  namespace Obj {
    function pick<T extends object, K extends keyof T>(obj: T, keys: K[]): Pick<T, K>;
  }

  namespace OS {
    const notify: (title: string, body?: string) => void;
    /** Hand a file to the OS's default handler, in its own process. */
    const open: (path: string) => void;
    /** Run `cmd` in the foreground (inherited stdio) and resolve its exit code; rejects only if
     * the process itself couldn't be spawned. */
    const run: (cmd: string, args: string[]) => Promise<number | null>;
    /** Open `path` in $VISUAL/$EDITOR (vi, notepad on Windows) in the foreground, via `run`. */
    const edit: (path: string) => Promise<number | null>;
    /** Call `handler` whenever the process wakes after being frozen: machine suspend, SIGSTOP. */
    const onWake: (handler: () => void) => void;
  }

  namespace Cache {
    /** Writes `bytes` to `path` atomically (via a sibling `.part` file, renamed into place) and
     * resolves to `path`. Rejects, cleaning up the `.part` file, if the write fails. */
    const write: (path: string, bytes: Uint8Array) => Promise<string>;
    /** Deletes the files in `dir` whose mtime is older than `maxAgeMs` and resolves to how many
     * went; a missing `dir` resolves to 0. A cache hit refreshes the mtime, so age is since use. */
    const prune: (dir: string, maxAgeMs: number) => Promise<number>;
    /** Refreshes `path`'s mtime, marking it used, and resolves to whether the file was there. */
    const touch: (path: string) => Promise<boolean>;
  }

  /** What the app plays itself: a voice message's Ogg Opus, an audio file's MP3 or FLAC, a
   * round video message, a GIF sent as MP4, or an MP4 video. */
  type Playable = 'opus' | 'mp3' | 'flac' | 'round' | 'gif' | 'video';

  /** A sound opentui can play from any point: `from` gives what to stream to start at `seconds`,
   * and where that really starts, as near before it as the sound allows. */
  type Sound = {
    readonly duration: number;
    from(seconds: number): {
      seconds: number;
      body: Uint8Array;
      options: import('@opentui/core').AudioStreamOptions;
    };
  };

  /** A sound playing, or paused, on the one sound device. */
  type Track = {
    readonly duration: number;
    /** Seconds into the sound. */
    readonly position: number;
    readonly paused: boolean;
    /** Lets the sound device go too: a paused track holds nothing, so stopping one is pausing it. */
    pause(): void;
    resume(): Promise<void>;
    /** To `seconds` in, playing on if it was; past the end it ends, as if played to there. */
    seek(seconds: number): Promise<void>;
    /** For good: what it holds goes. */
    stop(): void;
  };

  namespace Sound {
    /** Mono PCM samples. */
    const pcm: (samples: Float32Array, sampleRate: number) => Sound;
    /** A voice message's Ogg Opus file, decoded to mono PCM. Rejects when it holds no Opus audio. */
    const opus: (file: string) => Promise<Sound>;
    /** An MP3 or FLAC file, which opentui decodes as it plays. Rejects when it holds no audio. */
    const frames: (file: string, format: 'mp3' | 'flac') => Promise<Sound>;
  }

  namespace Clipboard {
    /** The clipboard of the machine the app runs on (over SSH, the remote one's), in the first of
     * `preferredTypes` it has. */
    const read: (preferredTypes: [string, ...string[]]) => Promise<_opentui.ClipboardReadResult>;
  }

  namespace Speaker {
    /** The app's one sound engine. `start` throws when there is no sound device, and keeps
     * throwing after the first time, ALSA's complaints repainted over. */
    const engine: { start(): _opentui.Audio; stop(): void };
    /** Whether there is a sound device, for what opens one itself, such as a video. */
    const hasDevice: () => boolean;
    /** Starts playing `sound`, and calls `onEnd` once it has played to the end. Rejects when there
     * is no sound device, and keeps rejecting after the first time. */
    const play: (sound: Sound, onEnd: () => void) => Promise<Track>;
  }

  /** Shared by `OS.notify` and `OS.open`: fire a child off and stop caring about it. */
  const spawnDetached: (tag: string, cmd: string, args: string[], env?: Record<string, string> | null) => void;

  /**
   * Injected by `bin/tuigram.js`: prints the boxed crash report (stderr box + log line) that a
   * boot-time crash already uses, so `Crash.hard` matches it exactly. Also logs to the log file.
   */
  const crashReport: (label: string, detail: string) => void;

  /**
   * Injected by `bin/tuigram.js` (`bin/channel.js`), same pattern as `crashReport` above: how an
   * install is shaped, and how to upgrade it, is decided once, since `bin/tuigram.js`'s own
   * `upgrade` subcommand needs the exact same detection and plan before the sandbox exists to
   * run them through Update instead.
   */
  namespace Channel {
    const detect: (rootDir: string) => UpdateChannel;
    const brewBinary: (rootDir: string) => string;
    const npmPrefix: (rootDir: string) => string | null;
    /** The per-channel upgrade plan for `rootDir`'s install, targeting `version` (a concrete
     * version, or `'latest'`), or `null` when there is nothing to run. */
    const upgradePlan: (rootDir: string, version: string) => UpgradePlan | null;
    /** Whether `upgradePlan`'s prefix (if any) can actually be written to — `true` when there is
     * no prefix to check, e.g. brew, or no plan at all. */
    const writable: (plan: UpgradePlan | null) => boolean;
  }

  /** Injected by `bin/tuigram.js`: this install's own `package.json` version, read once before
   * the sandbox exists (the same read `--version` already uses) rather than re-reading it from
   * `__rootDir` in here. */
  const packageVersion: string;

  /** Injected by `bin/tuigram.js`: the exit code that makes it start the app again. */
  const __restartExitCode: number;

  /** Injected by `bin/tuigram.js`: the exit code that makes it run the upgrade written to
   * `__upgradeFile`, after the app is gone. */
  const __upgradeExitCode: number;

  /** Injected by `bin/tuigram.js`: where to write `{ from, to }` versions before exiting with
   * `__upgradeExitCode`, or `null` when the `bin/tuigram.js` that started the app predates the
   * handoff (or there is none, as in the tests), and the app upgrades itself. */
  const __upgradeFile: string | null;

  /**
   * Injected by `bin/tuigram.js` (`bin/world.js`) or the tests (`test/world.js`); see
   * docs/decisions/0002.
   */
  const world: {
    terminal: { createRenderer: typeof _opentui.createCliRenderer };
    telegram: { Client: typeof TelegramClient };
    spawn: typeof _child_process.spawn;
    https: { get: typeof _https.get };
    audio: { create: () => _opentui.Audio };
    video: { Renderable: typeof _opentui.VideoRenderable };
    clipboard: { create: typeof _opentui.createHostClipboard };
  };

  /** A generic never-rejecting HTTPS GET, with no knowledge of what it's fetching — used by
   * Update's own `Source` to reach npm's registry and the homebrew
   * tap, but not tied to either. */
  namespace Fetch {
    /** One HTTPS GET; resolves `null` on any failure, timeout, or over-size response rather
     * than rejecting. */
    const once: (
      url: string,
      headers: Record<string, string>,
    ) => Promise<{ status: number; location: string | null; body: string } | null>;
    /** `once`, following up to 2 `https:` redirects; `null` on any non-2xx or failure. */
    const text: (url: string, headers: Record<string, string>) => Promise<string | null>;
  }

  namespace Fuzzy {
    const score: (query: string, text: string) => number | null;
    /** The items whose `name` or one of its `aliases` matches, best first; a wrong-layout query
     * ranks a notch lower. */
    const rank: <T extends { name: string; aliases?: string[] }>(query: string, items: T[]) => T[];
  }

  namespace Layout {
    /** The text as if typed on the other keyboard layout (QWERTY ⇄ ЙЦУКЕН), char by char;
     * characters on neither layout pass through. Lowercased. */
    const swap: (text: string) => string;
  }

  namespace Hash {
    const fnv1a: (key: string) => number;
  }

  /** Calendar days in local time. */
  namespace Day {
    /** Equal for two dates on the same local day. */
    const key: (date: Date) => string;
    /** `Today`, `Yesterday`, else `Mon, 6 Oct` — with the year only when it isn't `now`'s. */
    const label: (date: Date, now?: Date) => string;
  }

  namespace Base64 {
    /** Joins base64 pieces and decodes them (trimmed); '' for anything that is not a list. */
    const decodeFragments: (fragments: unknown) => string;
  }

  namespace Mouse {
    const ignoreWheel: (renderable: _opentui.Renderable) => void;
    /** The mouse's keys, as tokens: `<click>` in a binding is `click` here. */
    const TOKENS: readonly string[];
    const pointables: WeakMap<_opentui.Renderable, (event: _opentui.MouseEvent) => unknown>;
    /** Let a click move `renderable`'s cursor: `point` moves it to what's under the pointer and
     * returns the item, or null when there's none. Items are compared by identity alone. */
    const pointable: (renderable: _opentui.Renderable, point: (event: _opentui.MouseEvent) => unknown) => void;
    /** Point with the nearest pointable above the event's target: the item, or null. */
    const point: (event: _opentui.MouseEvent) => unknown;
  }

  /** Text measured in terminal cells rather than UTF-16 units: CJK and most emoji take two. */
  namespace Cells {
    const width: (text: string) => number;
    /** `clip`, plus the width in cells the clipped prefix takes. */
    const cut: (text: string, width: number) => { text: string; cells: number };
    /** The longest prefix of `text` that fits in `width` cells. */
    const clip: (text: string, width: number) => string;
    /** `text` clipped, then padded with spaces to exactly `width` cells. */
    const fit: (text: string, width: number) => string;
    /** `text` on one line, its whitespace runs collapsed to a space, ending in `…` where it had
     * to be clipped to fit in `width` cells. */
    const ellipsize: (text: string, width: number) => string;
  }

  namespace Link {
    /** The URL when the text is nothing but one http(s) link, else null. */
    const only: (text: string) => string | null;
    /** The URL, normalized, when it is http(s) or mailto, else null. */
    const safe: (url: string) => string | null;
  }

  namespace Random {
    const id: () => number;
  }

  namespace Engines {
    /** The minimum version out of a leading `>=` range, else `null` (unknown, not "none"). */
    const minimum: (range: string | undefined) => string | null;
  }

  /** Hand-rolled semver: metautil has no version helper, and this repo only ever compares
   * versions it itself publishes. */
  namespace Version {
    type Parsed = { core: [number, number, number]; pre: (string | number)[] };
    /** MAJOR.MINOR.PATCH[-pre][+build], numeric core required; anything else is `null`. */
    const parse: (version: string) => Parsed | null;
    /** -1 | 0 | 1; unparseable on either side compares as a tie (`0`), never a spurious update. */
    const compare: (left: string, right: string) => -1 | 0 | 1;
    /** `compare(candidate, current) > 0`, and never a prerelease onto a stable `current`. */
    const newer: (candidate: string, current: string) => boolean;
  }

  const Frame: (props: { title: string; children: OpenTUIChildren }) => _opentui.BoxRenderable;

  // ── auth ──────────────────────────────────────────────────────────────────────────────
  type AuthScreenHandle = {
    onKey(handler: (event: _opentui.KeyEvent) => void): void;
    onPaste(handler: (event: _opentui.PasteEvent) => void): void;
    render(): void;
    dispose(): void;
  };

  type AuthUiModule = {
    current: AuthScreenHandle | null;
    dispose(): void;
    /** `invalid`: the key the user gave did not work, and the form says so above the instructions. */
    credentialsForm(options: { invalid: boolean }): Promise<{ apiId: string; apiHash: string }>;
    passwordPrompt(invalid: boolean): Promise<string>;
    phoneCode(options: { invalid: boolean; sentVia: string | null }): Promise<string>;
    phoneNumber(): Promise<string>;
    qrLogin(onPhone: () => void): (url: string) => void;
  };

  type AuthUiSelf = AuthUiModule & {
    mount(props: { title: string; children: OpenTUIChildren }): AuthScreenHandle;
    ask(props: { label: string; hint: string; placeholder: string }): Promise<string>;
    askPassword(props: { label: string; hint: string }): Promise<string>;
  };

  type AuthModule = {
    client: TelegramClient;
    ui: AuthUiModule;
    fail(error: unknown): void;
    secureSession(): void;
    /** Settles once Telegram has accepted the session; never, when it did not and the app restarts. */
    signIn: { ready: Promise<void> };
    /** A client on `config.credentials` as they stand at call time. */
    createClient(): TelegramClient;
    /** The session file, as mtcute's storage. */
    openStorage(): import('@mtcute/node').BaseSqliteStorage;
    /** Writes credentials.json (0600) and makes it the active key. */
    saveCredentials(credentials: { apiId: string; apiHash: string }): void;
    /** Whether Telegram did not accept the app key itself. */
    keyRejected(error: unknown): boolean;
  };

  type AuthSelf = Omit<AuthModule, 'ui'> & { ui: AuthUiSelf };

  // ── messenger ─────────────────────────────────────────────────────────────────────────
  type DeleteEvent = { channelId: number | null; messageIds: number[] };
  type HistoryReadEvent = { chatId: number; isOutbox: boolean; maxReadId: number; unreadCount: number };
  /** A message's whole current reaction set; `messageId` may be any part of an album. */
  type ReactionsEvent = { chatId: number; messageId: number; reactions: Reaction[] };

  /** A user started or stopped doing something toward a message in a chat; `status` null when they
   * stopped. In a private chat `chatId` is the user's. */
  type TypingEvent = { chatId: number; userId: number; status: TypingStatus | null };

  type MessengerModule = {
    tg: TelegramClient;
    dispatcher: Dispatcher;
    /** A page of a place's messages, as `request` names it. Telegram gives at most 100. */
    getPage(place: _Place, request: PageRequest): Promise<Page>;
    /** A chat's or a thread's messages that match `query`, newest first: `limit` of them, older than
     * the message `below` (from the newest when null), and how many match in all. An album's
     * match is its captioned part alone, unfolded. */
    searchMessages(
      place: Exclude<_Place, { kind: 'stream' }>,
      query: string,
      request: { limit: number; below: number | null },
    ): Promise<{ messages: Message[]; count: number }>;
    /** Whether an error is a flood wait mtcute did not sleep through: one that holds every call of
     * its method until it runs out. */
    isFloodWait(error: unknown): boolean;
    /** Whether an error is Telegram refusing something only Premium accounts get, as News. */
    isPremiumRequired(error: unknown): boolean;
    /** Whether an error is Telegram refusing a message from a non-member, in a group that only takes
     * its members' messages. */
    isMembersOnly(error: unknown): boolean;
    /** The messages behind `ids`, in their order; null for one that is gone. Albums stay unfolded. */
    getMessages(chatId: number, ids: number[]): Promise<(Message | null)[]>;
    /** Path to the larger thumbnail (800px box, falling back to 320px) behind a file id, on
     * disk, or null if it could not be fetched. Cached in memory and on disk under `key`, the
     * thumbnail's stable id. */
    downloadThumb(fileId: string, key: string, fileSize: number | null): Promise<string | null>;
    /** The bytes of the full medium behind a file id. Not cached — see the method's note. */
    downloadMedia(fileId: string, fileSize: number | null): Promise<Uint8Array>;
    /** Edit a message's text. For an album the answer carries only the edited part's medium. */
    editMessage(chatId: number, messageId: number, text: string): Promise<Message>;
    /** The chat partner's current online/last-seen state, or `null` for a bot or a peer that's gone. */
    getPresence(chatId: number): Promise<Presence | null>;
    /** The dialog list, main or archive, a page per request to Telegram: each chat once, newest first. */
    iterDialogPages(options?: { archived?: boolean }): AsyncGenerator<Dialog[]>;
    /** The account's folders in the user's order, "All chats" among them. */
    getFolders(): Promise<Folder[]>;
    /** Telegram changed a folder, added or removed one, or reordered them. */
    onFoldersChange(handler: () => void): void;
    onHistoryRead(handler: (event: HistoryReadEvent) => void): void;
    /** A new message in a chat the account is in. */
    onNewMessage(handler: (message: Message) => void): void;
    /** A new message in a group the account isn't in, but watches: the comments of an open thread. */
    onComment(handler: (message: Message) => void): void;
    /** Have Telegram's changes in this channel, instead of the one watched before; a group the
     * account isn't in sends nothing otherwise. */
    watch(chatId: number): Promise<void>;
    /** Stop having the changes `watch` brought in. */
    unwatch(): Promise<void>;
    /** How many comments the post has now; null when it takes none. */
    countComments(chatId: number, postId: number): Promise<number | null>;
    /** A message was edited elsewhere. `partIds` are the Telegram messages it is made of: the one id,
     * or every part of an album, whose folded `id` may now be another part's after a caption edit. */
    onEditMessage(handler: (message: Message, partIds: number[]) => void): void;
    /** Messages were deleted; `channelId` is null outside channels, where ids are not tied to a chat. */
    onDeleteMessage(handler: (event: DeleteEvent) => void): void;
    onPresenceUpdate(handler: (userId: number, presence: Presence) => void): void;
    /** Someone started or stopped typing, recording or sending something; in any chat, any topic. */
    onUserTyping(handler: (event: TypingEvent) => void): void;
    /** A message's reactions changed, outside a private chat (there they come as an edit). */
    onReactions(handler: (event: ReactionsEvent) => void): void;
    readHistory(chatId: number): Promise<unknown>;
    /** Tell Telegram the thread from `threadId` in the chat is read up to the message `upTo`. */
    readThread(chatId: number, threadId: number, upTo: number): Promise<void>;
    /** Where a post's comments are, and how far they are read; null when the post has none to open. */
    getDiscussion(post: Message): Promise<Discussion | null>;
    /** Send a text, as a reply to `replyTo` when given; with an attachment, the text is its caption. */
    sendMessage(
      chatId: number,
      text: string,
      params?: { replyTo?: number; attachment?: Attachment | null },
    ): Promise<Message>;
    /** Forward `messages`, from one chat or several, to `toChatId`, every part of an album; resolves
     * to the copies, in order. */
    forwardMessages(messages: readonly Message[], toChatId: number): Promise<Message[]>;
    /** Make `keys` the account's whole set of reactions to `message`; none takes them all back. The
     * store learns of it from the update Telegram answers with, as of anyone's reaction. */
    react(message: Message, keys: string[]): Promise<void>;
    /** What the chat lets the account react with; asked once a session. */
    getReactionRules(chatId: number): Promise<ReactionRules>;
    /** Delete `messages`, from one chat or several, every part of an album, for `scope`. */
    deleteMessages(messages: readonly Message[], scope: DeleteScope): Promise<void>;
    /** Whether a chat is a channel, whose message ids are its own rather than the account's. */
    isChannel(chatId: number): boolean;
    /** The newest message of a chat, or null when it is empty. */
    getLastMessage(chatId: number): Promise<Message | null>;
  };

  /** Where a page starts in Telegram's newest-first list of a place: at the first message older than
   * `id`, or the newest for 0, moved `addOffset` places toward the newest. */
  type PageOffset = { id: number; addOffset: number };

  /** The mtcute→domain conversions, private to this section — everywhere else only ever sees the
   * already-converted `Message`/`Dialog`/`Presence`/`Media` that `MessengerModule`'s methods return. */
  type MessengerSelf = MessengerModule & {
    /** The channel `watch` keeps open; null for none. */
    watched: number | null;
    /** Whether a message is in a chat the account is in: the chat list's, which `onNewMessage` has. */
    isInChats(message: MtCuteMessage): boolean;
    /** A raw answer's messages, newest first, as mtcute's own methods build them. */
    fromAnswer(answer: { messages: tl.TypeMessage[]; users: tl.TypeUser[]; chats: tl.TypeChat[] }): MtCuteMessage[];
    /** Telegram's messages of a chat from `offset`, newest first (see `getPage`). */
    fetchHistory(chatId: number, offset: PageOffset, limit: number): Promise<MtCuteMessage[]>;
    /** Telegram's messages of a thread from `offset`, newest first, never its root (see `getPage`). */
    fetchReplies(thread: Thread, offset: PageOffset, limit: number): Promise<MtCuteMessage[]>;
    /** News, newest first: the posts of every channel the account follows or moved to News, or those
     * below `before`. */
    fetchFeed(before: Message | null, limit: number): Promise<MtCuteMessage[]>;
    /** The group's copy of the post a thread starts from, or null when it is gone. */
    fetchRoot(thread: Thread): Promise<Message | null>;
    toMessage(message: MtCuteMessage): Message;
    /** One message from every Telegram message of an album: the captioned part's id and text,
     * every part's medium. */
    toAlbum(parts: MtCuteMessage[]): Message;
    /** `messages` as Telegram takes them for a forward or a delete: a batch per run of one chat's
     * messages, in order, with every part of an album. */
    batches(messages: readonly Message[]): { chatId: number; ids: number[] }[];
    /** Telegram's messages, newest first, as tuigram's: each album folded into one. An album at an end
     * `cut` names is held back: the page ran out of room there, and the album may go on past it. */
    foldAlbums(messages: Iterable<MtCuteMessage>, cut: { newest: boolean; oldest: boolean }): Message[];
    deleteScopesOf(message: MtCuteMessage): DeleteScope[];
    /** Empty for none; `mine` is null throughout for a `min` set. */
    toReactions(reactions: MessageReactions | null): Reaction[];
    /** Only the kinds the chat draws; a custom emoji's text already is its stand-in emoji. */
    toEntities(entities: ReadonlyArray<MtCuteMessageEntity>): Entity[];
    toMedia(message: MtCuteMessage): Media | null;
    toDialog(dialog: MtCuteDialog): Dialog;
    toFolder(filter: tl.TypeDialogFilter): Folder;
    /** `null` for the `'bot'` status — nothing to show for a bot. */
    toPresence(entity: MtCuteUser | UserStatusUpdate): Presence | null;
  };

  // ── keymap ────────────────────────────────────────────────────────────────────────────
  type KeymapEngine = InstanceType<typeof import('@opentui/keymap').Keymap<_opentui.Renderable, _opentui.KeyEvent>>;
  type KeymapBinding = import('@opentui/keymap').Binding<_opentui.Renderable, _opentui.KeyEvent>;
  /** What a `group()` in `keymap.bindings` is written as: command name to key, key list, or 'none'. */
  type KeymapBindingConfig = import('@opentui/keymap/extras').BindingConfig<_opentui.Renderable, _opentui.KeyEvent>;
  type KeymapActiveBinding = import('@opentui/keymap').ActiveBinding<_opentui.Renderable, _opentui.KeyEvent>;

  /** One named app action. `title` is what the pane labels and, later, a help screen read. */
  type Command = {
    title: Locale.TextLabel;
    /** A bar-sized label for the hint bar, which falls back to `title` when a command omits it;
     * `false` keeps the command off the bar, though the keys palette still lists it. */
    hint?: Locale.TextLabel | false;
    /** Which hints the bar keeps when it runs out of width; `'normal'` when omitted. */
    priority?: HintPriority;
    /** Folds the named partner into this command's hint, e.g. `j/k Move`. Set on the leading command
     * only; the partner keeps its own hint for when this one has no active binding. */
    pair?: { with: string; hint: Locale.TextLabel };
    /** `false` rejects the command, as if it weren't there: a key goes on to other bindings, and
     * the wheel to the section's next command (subscriptions.mouse). */
    run(): void | boolean | Promise<void>;
  };

  /** `essential` is what a first-time user could not guess; `obvious` is what anybody would. */
  type HintPriority = 'essential' | 'normal' | 'obvious';

  /** One entry of the hint bar: the keys to press, what pressing them does, and how much it matters. */
  type Hint = { keys: string; label: string; priority: HintPriority };

  /** A command the focused section can reach, with every binding that reaches it, best first. */
  type AvailableCommand = { name: string; command: Command; bindings: KeymapActiveBinding[] };

  namespace Binding {
    /** The binding to put in front of a reader who doesn't know vim: an arrow or named key over a
     * letter, the unmodified over the modified, else whatever came first. */
    const plainest: (bindings: readonly KeymapActiveBinding[]) => KeymapActiveBinding | undefined;
    /** A binding as the bar and the keys palette print it: `gg`, `esc`, `alt+/`. */
    const format: (binding: KeymapActiveBinding) => string;
    /** The plainest of `bindings`, formatted; '' when there are none. */
    const keys: (bindings: readonly KeymapActiveBinding[]) => string;
  }

  /** tuigram's own chrome in the configured language. Message text from Telegram itself is
   * never translated. */
  namespace Locale {
    /** Bahasa Melayu string table, keyed by the English label. The one list of labels:
     * `Label` is read from its keys. */
    const ms: typeof import('../src/(common)/Locale/ms.json');
    /** Every English label tuigram can show. Passing anything else to `t` or `plural` is a
     * type error, so a label can't exist without its Malay entry. */
    type Label = keyof typeof ms;
    /** The labels that count something: `%d` stands for the count, and each table gives them
     * one wording per plural category instead of a string. */
    type PluralLabel = { [K in Label]: (typeof ms)[K] extends string ? never : K }[Label];
    /** The labels with one wording whatever the numbers in them. */
    type TextLabel = Exclude<Label, PluralLabel>;
    /** A plural label's wordings, by the CLDR category `Intl.PluralRules` picks for the count.
     * Only `other` is in every language. */
    type Forms = { [C in Intl.LDMLPluralRule]?: string } & { other: string };
    /** `T`, checked to be a table with exactly the labels `Keys`, giving each plural label a
     * wording for every category in `C` (the ones `Intl.PluralRules` has for the language).
     * A missing, extra or misshapen entry is a type error here, naming the table. */
    type Table<
      C extends Intl.LDMLPluralRule,
      T extends { [K in Keys]: K extends PluralLabel ? Record<C | 'other', string> : string } & {
        [K in Exclude<keyof T, Keys>]: never;
      },
      Keys extends Label = Label,
    > = T;
    /** English plural wordings; every other label is its own English text. */
    const en: Table<'one', typeof import('../src/(common)/Locale/en.json'), PluralLabel>;
    const ru: Table<'one' | 'few' | 'many', typeof import('../src/(common)/Locale/ru.json')>;
    const uk: Table<'one' | 'few' | 'many', typeof import('../src/(common)/Locale/uk.json')>;
    const be: Table<'one' | 'few' | 'many', typeof import('../src/(common)/Locale/be.json')>;
    const pl: Table<'one' | 'few' | 'many', typeof import('../src/(common)/Locale/pl.json')>;
    const cs: Table<'one' | 'few' | 'many', typeof import('../src/(common)/Locale/cs.json')>;
    const de: Table<'one', typeof import('../src/(common)/Locale/de.json')>;
    const es: Table<'one' | 'many', typeof import('../src/(common)/Locale/es.json')>;
    const pt: Table<'one' | 'many', typeof import('../src/(common)/Locale/pt.json')>;
    const it: Table<'one' | 'many', typeof import('../src/(common)/Locale/it.json')>;
    const fr: Table<'one' | 'many', typeof import('../src/(common)/Locale/fr.json')>;
    const tr: Table<'one', typeof import('../src/(common)/Locale/tr.json')>;
    const uz: Table<'one', typeof import('../src/(common)/Locale/uz.json')>;
    const kk: Table<'one', typeof import('../src/(common)/Locale/kk.json')>;
    const id: Table<never, typeof import('../src/(common)/Locale/id.json')>;
    /** One argument per `%s` in `S`. */
    type Args<S extends string, A extends unknown[] = []> = S extends `${string}%s${infer Rest}`
      ? Args<Rest, [...A, unknown]>
      : A;
    /** `text` with `args` filling each `%s` in turn; a `%s` left without one stays as it is. */
    const fill: (text: string, args: readonly unknown[]) => string;
    /** `label` in the configured language (unchanged in English). Extra args fill each `%s`
     * in turn, one per `%s`. */
    const t: <L extends TextLabel>(label: L, ...args: Args<L>) => string;
    /** `label` in the configured language, in the plural form its rules pick for `count`, with
     * `count` for each `%d` and extra args for each `%s`, as in `t`. */
    const plural: <L extends PluralLabel>(label: L, count: number, ...args: Args<L>) => string;
  }

  /** Commands as they are written: keyed by the name the bindings point at. */
  type Commands = Record<string, Command>;

  /** A command on the selected message; `appliesTo` says whether it does anything for `message`,
   * which is what the actions menu lists it by. */
  type MessageCommand = Command & { appliesTo(message: Message | PendingMessage): boolean };
  type MessageCommands = Record<string, MessageCommand>;

  type KeymapModule = {
    engine: KeymapEngine;
    commands: Record<
      | 'app'
      | 'news'
      | 'dialogs'
      | 'folders'
      | 'openChat'
      | 'chat'
      | 'prompt'
      | 'picker'
      | 'choice'
      | 'filePicker'
      | 'viewer',
      Commands
    > & {
      /** On the message under the cursor, bound only while none is marked. */
      message: MessageCommands;
      /** On the selection, `ui.chat.selection`: always bound. */
      messages: MessageCommands;
    };
    /** Bindings by the layer that installs them; the seam a `keys` block in config.json would feed. */
    bindings: Record<
      | 'global'
      | 'panes'
      | 'news'
      | 'newsPanes'
      | 'dialogs'
      | 'folders'
      | 'openChat'
      | 'chat'
      | 'message'
      | 'messages'
      | 'prompt'
      | 'promptJumps'
      | 'picker'
      | 'choice'
      | 'filePickerBrowse'
      | 'filePickerFilter'
      | 'viewer',
      readonly KeymapBinding[]
    >;
    /** What `section` can reach — its own groups and the app's — in declared order. */
    available(section: SectionName): AvailableCommand[];
    /** What the hint bar should advertise with `section` focused, in the order to read them. */
    hints(section: SectionName): Hint[];
  };

  // ── Update ────────────────────────────────────────────────────────────────────────────
  /** 'git' and 'unknown' both mean "never check" — a checkout, or a shape check() doesn't know. */
  type UpdateChannel = 'brew' | 'npm' | 'mise' | 'aur' | 'script' | 'git' | 'unknown';
  type UpdateRelease = { version: string; minNode: string | null };
  /** What `actions.upgrade()` runs, in order (empty when there is
   * nothing this process can run itself: always for aur, whose files only the user's AUR helper
   * should touch, and for npm on a Windows Node with no npm-cli.js beside node.exe); the prefix to check for write access first (`null` for brew, aur and script,
   * which own their own permissions); and the channel-appropriate command to show the user, either
   * because that prefix isn't writable, or unconditionally when `steps` is empty (`null` only
   * when, as for brew and script, it never needs to be shown either way). */
  type UpgradePlan = {
    steps: { cmd: string; args: string[] }[];
    prefix: string | null;
    manualCommand: string | null;
  };

  namespace Update {
    /** Fetch the latest release for `Channel.detect(__rootDir)`, or `null` when there is nothing
     * newer to offer. Runs once per launch, with no caching between runs. Never rejects. */
    const check: () => Promise<UpdateRelease | null>;
    /** The per-channel upgrade plan for `release`, or `null` when there is nothing to run. */
    const upgradePlan: (release: UpdateRelease) => UpgradePlan | null;
    /** `false` when `release.minNode` is satisfied (or there is none); `true` when the running
     * Node is too old, in which case the notice row shows a message instead of the upgrade key,
     * and `upgrade()` refuses to proceed past. */
    const blockedByNode: (release: UpdateRelease) => boolean;
  }

  /** Visible only within Update at runtime (its own `(common)/` subdir), same as
   * `Binding` above is scoped to keymap — see the loader's Common-dir rule. */
  namespace Source {
    const npm: () => Promise<UpdateRelease | null>;
    const brew: () => Promise<UpdateRelease | null>;
    const mise: () => Promise<UpdateRelease | null>;
    const aur: () => Promise<UpdateRelease | null>;
    const script: () => Promise<UpdateRelease | null>;
  }

  // ── the sandbox ───────────────────────────────────────────────────────────────────────
  const screen: ScreenModule;
  const keymap: KeymapModule;
  const auth: AuthModule;
  const messenger: MessengerModule;

  /**
   * Members whose type differs between modules, so the intersection below would be unusable
   * (an intersection of two unrelated types cannot be assigned either one).
   */
  type SelfConflicts =
    | 'component'
    | 'focus'
    | 'blur'
    | 'on'
    | 'list'
    | 'select'
    | 'confirm'
    | 'first'
    | 'last'
    | 'up'
    | 'down'
    | 'moveUp'
    | 'moveDown'
    | 'render'
    | 'replace'
    | 'setAll';

  type AppSelf = Omit<
    ScreenSelf &
      ConfigSelf &
      AuthSelf &
      AuthUiSelf &
      MessengerSelf &
      DialogsStoreSelf &
      FoldersStoreSelf &
      ChatStoreSelf &
      PeersStoreSelf &
      DialogsSelf &
      ChatSelf &
      MessagePromptSelf &
      PickerSelf &
      ChoiceSelf &
      FilePickerSelf &
      ViewerSelf &
      HintsSelf &
      ErrorsSelf &
      UpdateSelf &
      Navigation &
      Actions,
    SelfConflicts
  > &
    Record<SelfConflicts, any>;

  const self: AppSelf;

  /** Injected by uncommonjs's `loadTree`: the resolved package root, i.e. `path.resolve(__dirname,
   * '..')` from `bin/tuigram.js`. Used by Update to read package.json and detect
   * the install channel, since src/ otherwise has no `__dirname`. */
  const __rootDir: string;

  namespace node {
    const timers: typeof _timers;
    const events: typeof _events;
    const crypto: typeof _crypto;
    const fs: typeof _fs;
    const os: typeof _os;
    const path: typeof _path;
    const url: typeof _url;
    const assert: typeof _assert;
    const buffer: typeof _buffer;
    const sqlite: typeof import('node:sqlite');
  }
}
