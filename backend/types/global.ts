import type {
  TelegramClient,
  Message as MtCuteMessage,
  MessageEntity as MtCuteMessageEntity,
  Dialog as MtCuteDialog,
  User as MtCuteUser,
  MessageReactions,
  UserStatusUpdate,
  tl,
} from '@mtcute/node';
import type { Dispatcher } from '@mtcute/dispatcher';
import type {
  Attachment as _Attachment,
  DeleteScope as _DeleteScope,
  Dialog as _Dialog,
  Entity,
  Folder as _Folder,
  Media,
  Message,
  Presence,
  Reaction,
  Thread,
} from './domain';
import type {
  Account,
  BackendConfig,
  CreateBackend,
  Credentials,
  Messenger,
  SignInPrompts as _Prompts,
} from './backend';

import type * as _fs from 'node:fs';
import type * as _path from 'node:path';
import type * as _timers from 'node:timers';
import type * as _url from 'node:url';
import type { Result as _Result } from 'metautil';

// What every file in backend/src sees: nothing of the frontend's, by design (docs/decisions/0003).
declare global {
  type Attachment = _Attachment;
  type DeleteScope = _DeleteScope;
  type Dialog = _Dialog;
  type Folder = _Folder;
  type SignInPrompts = _Prompts;

  /** What `createBackend` was given. `credentials` changes when signing in takes another app key. */
  const config: BackendConfig;
  const world: Parameters<CreateBackend>[0]['world'];

  /** The dependencies the backend may use; the frontend's are not among them. */
  const npm: {
    '@mtcute/node': typeof import('@mtcute/node');
    '@mtcute/dispatcher': typeof import('@mtcute/dispatcher');
    metautil: typeof import('metautil');
  };
  namespace node {
    const fs: typeof _fs;
    const path: typeof _path;
    const timers: typeof _timers;
    const url: typeof _url;
    const sqlite: typeof import('node:sqlite');
  }

  // ── common ────────────────────────────────────────────────────────────────────────────
  type Result<T = unknown> = _Result<T>;
  const Result: typeof _Result & {
    /** Wrap an already-created promise as a Result. */
    fromPromise<T>(promise: Promise<T>): Promise<_Result<T>>;
  };
  namespace Obj {
    function pick<T extends object, K extends keyof T>(obj: T, keys: K[]): Pick<T, K>;
  }
  namespace Cache {
    /** Writes `bytes` to `path` atomically (via a sibling `.part` file, renamed into place) and
     * resolves to `path`. Rejects, cleaning up the `.part` file, if the write fails. */
    const write: (path: string, bytes: Uint8Array) => Promise<string>;
    /** Refreshes `path`'s mtime, marking it used, and resolves to whether the file was there. */
    const touch: (path: string) => Promise<boolean>;
  }
  namespace Folder {
    /** "All chats": every chat outside the archive, in the main list's own order. */
    const ALL: _Folder;
  }
  namespace Link {
    /** The URL, normalized, when it is http(s) or mailto, else null. */
    const safe: (url: string) => string | null;
  }

  // ── account ───────────────────────────────────────────────────────────────────────────
  type AccountModule = Account & {
    client: TelegramClient;
    /** Where every update of the client's goes; it stays when the client is replaced. */
    dispatcher: Dispatcher;
  };
  type AccountSelf = AccountModule & {
    /** A client on `config.credentials` as they stand at call time. */
    createClient(): TelegramClient;
    /** A client on another app key, in place of the one Telegram would not have. */
    replaceClient(credentials: Credentials): void;
    /** The session file, as mtcute's storage. */
    openStorage(): import('@mtcute/node').BaseSqliteStorage;
    secureSession(): void;
    /** Whether Telegram did not accept the app key itself. */
    keyRejected(error: unknown): boolean;
  };

  // ── messenger ─────────────────────────────────────────────────────────────────────────
  type MessengerModule = Messenger & { tg: TelegramClient; dispatcher: Dispatcher };

  /** Where a page starts in Telegram's newest-first list of a place: at the first message older than
   * `id`, or the newest for 0, moved `addOffset` places toward the newest. */
  type PageOffset = { id: number; addOffset: number };

  /** The mtcute→domain conversions, private to the messenger — a frontend only ever sees the
   * already-converted `Message`/`Dialog`/`Presence`/`Media` that `Messenger`'s methods return. */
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
    /** Telegram's messages, newest first, as the model's: each album folded into one. An album at an end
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

  // ── the sandbox ───────────────────────────────────────────────────────────────────────
  const account: AccountModule;
  const messenger: MessengerModule;
  const self: AccountSelf & MessengerSelf;
}
