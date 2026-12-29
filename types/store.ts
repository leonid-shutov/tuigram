import {
  Dialog,
  Folder,
  Message,
  PendingMessage,
  LinkedDialogsHandle,
  Presence,
  TypingStatus,
  InboxUnread,
  Place,
  ListedPlace,
  Stream,
  Page,
  Span,
} from './domain';

declare global {
  /** A message in a cached chat — ours before the server confirms it, or theirs. */
  type ChatMessage = Message | PendingMessage;

  /**
   * A store's change event: every mutator emits `change` once it returns, by way of `Mutation`,
   * so `on('change')` hears about every change made through the store, though not what changed: a
   * listener reads that back from the state (docs/decisions/0002-coarse-store-events.md).
   */
  type StoreEvents = {
    emitter: import('node:events').EventEmitter;
    emit(event: 'change'): void;
    on(event: 'change', handler: () => void): void;
  };

  /**
   * Wrap a store mutator so the store emits `change` once it returns: synchronously, so a
   * listener sees the new state before the caller's next line, and not at all if it throws.
   */
  const Mutation: <F extends (...args: any[]) => unknown>(store: Pick<StoreEvents, 'emit'>, mutate: F) => F;

  /**
   * A chat store mutator of one timeline as written: handed the timeline instead of its place.
   * `TimelineMutation` turns it back into the mutator callers see, `(place, ...args)`.
   */
  type TimelineMutator<F> = F extends (place: Place, ...args: infer A) => infer R
    ? (timeline: Timeline, ...args: A) => Exclude<R, null>
    : never;

  /**
   * Wrap a mutator of one timeline (visible only inside store.chat): look it up by its place, do
   * nothing and answer null when it isn't cached, and emit `change` as `Mutation` does.
   */
  const TimelineMutation: <A extends any[], R>(
    mutate: (timeline: Timeline, ...args: A) => R,
  ) => (place: Place, ...args: A) => R | null;

  /**
   * A dialogs store mutator as written: handed the dialog instead of its chat's id. `DialogMutation`
   * turns it back into the mutator callers see, `(chatId, ...args)`.
   */
  type DialogMutator<F> = F extends (chatId: number, ...args: infer A) => void
    ? (dialog: Dialog, ...args: A) => void
    : never;

  /**
   * Wrap a dialogs store mutator (visible only inside store.dialogs): look its dialog up by
   * chat id in the main list or the archive, do nothing when there is none, and emit `change` as
   * `Mutation` does.
   */
  const DialogMutation: <A extends any[]>(
    mutate: (dialog: Dialog, ...args: A) => void,
  ) => (chatId: number, ...args: A) => void;

  /** The dialogs store as its own files see it through `self`: everything, writable. */
  type DialogsStoreSelf = StoreEvents & {
    list: LinkedDialogsHandle;
    /** The archive folder's dialogs; empty until its pages land. */
    archive: LinkedDialogsHandle;
    /** The main list, archive aside: what "All chats" shows and the chat search reads. */
    all(): Dialog[];
    /** The archive's own list, in the order it arrived: pinned chats first, then the newest. */
    archived(): Dialog[];
    /** Whether the archive has a chat in it, without copying the archive as `archived()` does. */
    readonly hasArchived: boolean;
    /** What a folder shows; "All chats" is `all()`, the archive `archived()`, any other folder
     * also reaches into the archive. */
    inFolder(folder: Folder): Dialog[];
    /** A dialog in either the main list or the archive. */
    find(chatId: number): Dialog | null;
    isArchived(chatId: number): boolean;
    /** Ids of the chats, archive included, whose last message is one of `messageIds`. */
    withLast(messageIds: number[]): number[];
    /** Whether the chat's dialog previews the message `messageId` as its last. */
    previews(chatId: number, messageId: number): boolean;
    isMuted(chatId: number): boolean;
    /** We read the whole chat: no unread count, no unread mark, the inbox read mark at its last message. */
    markRead(chatId: number): void;
    /** Take a new message in: it becomes the dialog's last and moves the dialog up, a chat the list
     * hasn't reached gets a dialog made from it, and one no newer than the last changes nothing. */
    receive(message: Message): Dialog;
    /** Set the dialog's last message after a delete, without moving it or touching unread counts. */
    setLast(chatId: number, message: Message | null): void;
    /** Lay a page of the fetched list, newest first, at the end of the main list or the archive,
     * each dialog where its `isArchived` says. A chat the store already has stays as it is, but
     * for who it is: its name, kind and mute. */
    land(dialogs: Dialog[]): void;
    /** We read the chat up to `maxReadId` (here or elsewhere), leaving `unreadCount`: move the inbox
     * read mark up to it, never back. */
    readInbox(chatId: number, maxReadId: number, unreadCount: number): void;
    /** The peer read our messages up to `maxReadId`: move the outbox read mark up to it, never back. */
    readOutbox(chatId: number, maxReadId: number): void;
  };

  /**
   * The dialogs store as the rest of the app sees it: the dialogs it hands out are read-only, so
   * the only way to change one is a mutator, and every mutator emits `change`.
   */
  type DialogsStore = Omit<
    DialogsStoreSelf,
    'list' | 'archive' | 'emitter' | 'emit' | 'all' | 'archived' | 'inFolder' | 'find' | 'receive'
  > & {
    all(): Readonly<Dialog>[];
    archived(): Readonly<Dialog>[];
    inFolder(folder: Folder): Readonly<Dialog>[];
    find(chatId: number): Readonly<Dialog> | null;
    receive(message: Message): Readonly<Dialog>;
  };

  /** The folders store as its own files see it through `self`: everything, writable. */
  type FoldersStoreSelf = StoreEvents & {
    /** In the user's order, "All chats" among them and the archive when it has chats; just "All
     * chats" until the folders load. */
    list: Folder[];
    selectedId: number;
    setAll(folders: Folder[]): void;
    readonly selected: Folder;
    select(folderId: number): void;
    /** Select the folder `step` away from the current one, wrapping around. */
    step(step: number): void;
    /** Whether there is another folder to move between: the archive, or the user's own. */
    readonly hasOthers: boolean;
  };

  /** The folders store as the rest of the app sees it: read-only but for its mutators. */
  type FoldersStore = Omit<FoldersStoreSelf, 'list' | 'selectedId' | 'emitter' | 'emit'> & {
    readonly list: readonly Folder[];
  };

  /** A place as store.chat caches it (see store.chat). `newest` is the span that reaches its newest
   * message: what arrives lands there. `window` is the span on screen: `newest` itself, or, once a
   * message far back is asked for, the one around it, until it grows to meet `newest`. A chat's
   * outbox read mark is its dialog's; its partner's presence is store.peers'. */
  type Timeline = { place: Place; newest: Span; window: Span };

  type SpanView = Readonly<Omit<Span, 'messages'>> & { readonly messages: readonly Readonly<ChatMessage>[] };
  /** A timeline as the rest of the app sees it: read-only, and handed back to land a page in it. */
  type TimelineView = { readonly place: Place; readonly newest: SpanView; readonly window: SpanView };

  /** A place being shown. `inboxUnread` is its unread divider: where its unread messages began when it
   * came into view, held for the whole visit however they get read meanwhile; null for no divider.
   * `marked` are the held messages picked for an action on many, by `Message.key`; a new set on
   * every change, never mutated. */
  type Visit = { place: Place; inboxUnread: InboxUnread | null; marked: ReadonlySet<string> };

  /**
   * The chat store as its own files see it through `self`: everything, writable. It caches a timeline
   * per recently opened or preloaded place. What concerns a timeline names its place, and does nothing
   * when that isn't cached; what concerns a message names its chat and id, and reaches every timeline
   * that has it.
   */
  type ChatStoreSelf = StoreEvents & {
    /** What the chat pane has shown, oldest first: the last is on screen, the ones under it are what
     * Esc goes back to. The app's single source of truth for what is open. */
    visits: Visit[];
    /** The visit on screen; null when nothing is open. */
    readonly visit: Visit | null;
    /** The base of the stack: the place the visits started from, under any comments opened over it,
     * and the one the chat list shows as open. Null when nothing is open. */
    readonly base: ListedPlace | null;
    /** Whether the place is on screen, or under it for Esc to go back to. */
    isVisited(place: Place): boolean;
    /** The cached timelines by `Place.key`, in order of caching: the first is the next to evict. */
    timelines: Map<string, Timeline>;
    /** Every span held, of every timeline. */
    readonly spans: Span[];
    /** The open place; null when nothing is open. */
    readonly place: Place | null;
    /** The open place's unread divider; null for none. */
    readonly inboxUnread: InboxUnread | null;
    /** The open place's marked messages, by `Message.key`; none with nothing open. */
    readonly marked: ReadonlySet<string>;
    /** The open chat's id: null when nothing is open, or something other than a chat. */
    readonly openChatId: number | null;
    /** The open place's timeline; null when nothing is open. */
    readonly opened: Timeline | null;
    timelineOf(place: Place): Timeline | null;
    /** Make the window one with the newest messages once the two have met. */
    meet(timeline: Timeline): void;
    /** Drop a timeline's oldest messages beyond `config.history.firstPageSize`, in a new timeline. */
    trim(timeline: Timeline): void;
    /** Drop the marks of messages no longer held, in every visit. */
    forgetMarks(): void;
    /** Drop the timelines cached longest ago beyond `config.history.maxCachedChats`, never a visited one. */
    evict(): void;
    /** End the visit on screen, uncovering the one under it: a chat left keeps its newest
     * messages, trimmed, anything else is dropped. No-op with nothing open. */
    leave(): void;
    isOpen(place: Place): boolean;
    /** Whether `message` is already where it belongs when it arrives (see `Place.takes`). A post a
     * stream was fetched with doesn't count, since its chat hasn't seen it. */
    isHeld(message: Message): boolean;
    /** Whether `message` is in the open place's timeline. */
    isInOpened(message: Message): boolean;
    /** The server's copy of a message, wherever it's held. Null when no timeline has it, or it is still
     * pending. */
    findConfirmed(chatId: number, messageId: number): Message | null;
    /** Like `findConfirmed`, but by any of the message's `partIds`: the album an update names one
     * picture of. */
    findPart(chatId: number, partId: number): Message | null;
    /** The chats the server's copy of any of `messageIds` is held from. */
    holding(messageIds: number[]): number[];
    /** The messages in the place's window, oldest first; none when it isn't cached. */
    messagesOf(place: Place): ChatMessage[];
    /** The message in the place's window that `id` is a part of, or failing one the nearest older,
     * where a message deleted would have been, or else the oldest. Null for an empty window. Ids
     * order only one chat's messages, so not a stream's. */
    findNearest(place: Place, id: number): Message | null;
    /** The place's newest confirmed message, or null when it has none. */
    newest(place: Place): Message | null;
    /** Whether the place is cached and nothing from the server has landed in it, so it needs its first
     * page: it was just cached, or holds only our pending sends. */
    needsFirstPage(place: Place): boolean;
    /** Cache `place`, empty until something lands in it, and move it to the back of the eviction line. */
    cache(place: Place): void;
    /** Show `place`, cached from now on, with `inboxUnread` as its divider: a thread over what is
     * open, anything else instead of every visit. */
    open(place: Place, inboxUnread: InboxUnread | null): void;
    /** Leave the place on screen for the one under it, or for none. No-op with nothing open. */
    close(): void;
    /** The open place came back into view with `inboxUnread` unread: it becomes the divider unless one
     * is held already, which stays. */
    holdInboxUnread(inboxUnread: InboxUnread | null): void;
    /** Drop the open place's divider, as when we write to it. */
    dismissInboxUnread(): void;
    /** Mark a message of the open place, or unmark it. Its marks go when the visit does. */
    toggleMark(message: Message): void;
    /** Unmark the messages, in every visit. */
    unmark(messages: readonly Message[]): void;
    /** Put a message of ours, still pending, at the place's newest end. */
    append(place: Place, message: ChatMessage): void;
    /** Put a message that arrived in every timeline it belongs to and that doesn't have it yet, at
     * the newest end. */
    land(message: Message): void;
    /** Swap a pending message for the server's copy, or drop it when that copy is already there. */
    confirm(place: Place, tempId: number, message: Message): void;
    /** Take a pending message back out — the store half of undoing a failed send. */
    drop(place: Place, tempId: number): void;
    /** Lay a page in the timeline it was asked for, at an end of whichever of its spans it joins.
     * Answers what landed: nothing when it joins neither, as there may be a gap between them. */
    extend(timeline: Timeline, page: Page): Message[];
    /** Put a page on screen: what is there takes it in when they join, and gives way to it when not.
     * Answers what landed. */
    show(timeline: Timeline, page: Page): Message[];
    /** Put the newest messages back on screen, in place of a window far back. */
    showNewest(timeline: Timeline): void;
    /** Swap a held message for the server's copy, wherever it's held; throws when nothing has it. The
     * copy replaces the message held under `id`, which is its own unless an album's caption moved to
     * another part. */
    replace(chatId: number, message: Message, id?: number): void;
    /** Take deleted messages out, wherever they're held, with their marks; a reply to one then reads
     * as a deleted original. */
    remove(chatId: number, ids: number[]): void;
  };

  /**
   * The chat store as the rest of the app sees it: read-only but for its mutators, so a held message
   * can only be swapped through one (see store.chat), and every mutator emits `change`.
   */
  type ChatStore = Omit<
    ChatStoreSelf,
    | 'visits'
    | 'visit'
    | 'isVisited'
    | 'timelines'
    | 'place'
    | 'inboxUnread'
    | 'emitter'
    | 'emit'
    | 'spans'
    | 'opened'
    | 'timelineOf'
    | 'extend'
    | 'show'
    | 'showNewest'
    | 'meet'
    | 'trim'
    | 'forgetMarks'
    | 'evict'
    | 'leave'
    | 'messagesOf'
  > & {
    readonly opened: TimelineView | null;
    timelineOf(place: Place): TimelineView | null;
    extend(timeline: TimelineView, page: Page): Message[];
    show(timeline: TimelineView, page: Page): Message[];
    showNewest(timeline: TimelineView): void;
    messagesOf(place: Place): readonly Readonly<ChatMessage>[];
    readonly place: Readonly<Place> | null;
    readonly inboxUnread: Readonly<InboxUnread> | null;
  };

  /**
   * The peers store as its own files see it through `self`: what other people are doing right now,
   * as the stream reports it, for every user it reports on. A status that says how long it holds
   * lapses on its own: the store keeps a timer per user and emits `change` when one runs out.
   */
  type PeersStoreSelf = StoreEvents & {
    /** The last presence heard of, by user id. */
    presence: Map<number, Presence>;
    /** The timer that ends a user's `online` at its `until`, by user id. */
    timers: Map<number, ReturnType<typeof setTimeout>>;
    /** Who is typing in each chat, by chat id and then user id, with the timer that ends it. */
    typing: Map<number, Map<number, { status: TypingStatus; timer: ReturnType<typeof setTimeout> }>>;
    /** The user's presence, or null when none was heard of; in a private chat the user id is the chat's. */
    presenceOf(userId: number): Presence | null;
    /** Who is typing in the chat right now, in the order they started. */
    typingIn(chatId: number): { userId: number; status: TypingStatus }[];
    /** Take a user's latest typing status in a chat; null ends it. Each runs out on its own, unless
     * renewed, after the 6 seconds Telegram holds it for. */
    setTyping(chatId: number, userId: number, status: TypingStatus | null): void;
    /** Take the user's latest presence; null forgets it. */
    setPresence(userId: number, presence: Presence | null): void;
    /** The user's `online` ran out with no word since: they went offline at its `until`. */
    lapse(userId: number): void;
  };

  /** The peers store as the rest of the app sees it: read-only but for its mutators. */
  type PeersStore = Omit<PeersStoreSelf, 'presence' | 'timers' | 'typing' | 'lapse' | 'emitter' | 'emit'>;

  /** A sound or video message being played, by its message's `Message.key`, and its track once it
   * is downloaded and opened. */
  type Playing = { key: string; media: FileMedia; track: Track | null };

  /** What is playing or paused, or on its way. */
  type PlayerStore = { playing: Playing | null };

  /** Terminal window focus, as reported by the terminal — see store.window. */
  type WindowStore = { focused: boolean };

  /** Whether the account has Telegram's News: false until the feed has answered. */
  /** The streams the account has: none until Telegram has answered. */
  type StreamsStore = { available: Stream[] };

  /** The release the last check found, or null once dismissed/upgraded; see
   * Update and store.update. */
  type UpdateStore = { available: UpdateRelease | null };

  namespace store {
    const dialogs: DialogsStore;
    const folders: FoldersStore;
    const chat: ChatStore;
    const peers: PeersStore;
    const window: WindowStore;
    const player: PlayerStore;
    const streams: StreamsStore;
    const update: UpdateStore;
  }
}

export {};
