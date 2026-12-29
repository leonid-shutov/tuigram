import type { TelegramClient } from '@mtcute/node';
import type {
  Attachment,
  DeleteScope,
  Dialog,
  Discussion,
  Folder,
  Message,
  Page,
  PageRequest,
  Place,
  Presence,
  Reaction,
  ReactionRules,
  TypingStatus,
} from './domain';

/** The app key a client is built with, from https://my.telegram.org. */
export type Credentials = { apiId: string; apiHash: string };

/** What signing in asks of whoever is at the other end. */
export type SignInPrompts = {
  /** Telegram did not accept the app key, for `error`: another one to try, or null when there is
   * none, which ends the sign-in with that error. */
  credentials(error: unknown): Promise<Credentials | null>;
  /** The way in to start with: returns what to show each new QR code's link with. `usePhone` gives
   * the QR code up for `phone` and `code`. */
  qrCode(usePhone: () => void): (url: string) => void;
  phone(): Promise<string>;
  /** The code Telegram sent, over `sentVia` (`app`, `sms`…); `invalid` when the last one was wrong. */
  code(state: { invalid: boolean; sentVia: string | null }): Promise<string>;
  /** The two-step verification password; `invalid` when the last one was wrong. */
  password(state: { invalid: boolean }): Promise<string>;
};

export type Account = {
  /**
   * Resolves once there is an account to go on with, and rejects when there is none to be had. A
   * session that has signed in before goes on at once, with no prompts, while Telegram is asked
   * whether it still stands: `ready` settles with the answer, and what needs Telegram waits on it.
   * It rejects when a prompt would be needed; `forget` then has the next `signIn` ask.
   */
  signIn(prompts: SignInPrompts): Promise<{ ready: Promise<void> }>;
  /** Drop the stored account: the next run signs in from the start. */
  forget(): Promise<void>;
  /** Sign out and delete the session file; resolves to whether Telegram was told, too. */
  logOut(): Promise<boolean>;
  /** Close the connection and the session file. */
  close(): Promise<void>;
};

export type DeleteEvent = { channelId: number | null; messageIds: number[] };
export type HistoryReadEvent = { chatId: number; isOutbox: boolean; maxReadId: number; unreadCount: number };
/** A message's whole current reaction set; `messageId` may be any part of an album. */
export type ReactionsEvent = { chatId: number; messageId: number; reactions: Reaction[] };

/** A user started or stopped doing something toward a message in a chat; `status` null when they
 * stopped. In a private chat `chatId` is the user's. */
export type TypingEvent = { chatId: number; userId: number; status: TypingStatus | null };

/** Everything asked of Telegram and told by it, once signed in, in the model of `domain`. */
export type Messenger = {
  /** What went wrong in a handler of the updates below, or in receiving them. */
  onError(handler: (error: unknown) => void): void;
  /** A page of a place's messages, as `request` names it. Telegram gives at most 100. */
  getPage(place: Place, request: PageRequest): Promise<Page>;
  /** A chat's or a thread's messages that match `query`, newest first: `limit` of them, older than
   * the message `below` (from the newest when null), and how many match in all. An album's
   * match is its captioned part alone, unfolded. */
  searchMessages(
    place: Exclude<Place, { kind: 'stream' }>,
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

export type BackendConfig = {
  /** The session file, and the folder downloaded thumbnails are cached under. */
  paths: { session: string; cache: string };
  credentials: Credentials;
  /** A proxy link, as mtcute's `proxyTransportFromUrl` takes it. */
  proxy: string | undefined;
};

export type Backend = { account: Account; messenger: Messenger };

export type CreateBackend = (options: {
  /** The way to Telegram: mtcute's client, or a fake's. */
  world: { telegram: { Client: typeof TelegramClient } };
  config: BackendConfig;
  console: Pick<Console, 'log' | 'error'>;
}) => Promise<Backend>;
