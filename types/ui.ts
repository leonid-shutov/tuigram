import * as _opentui from '@opentui/core';
import * as _events from 'node:events';
import { KeyedList as _KeyedList } from './collections';
import {
  Dialog,
  DialogOption as _DialogOption,
  Entity,
  ImageMedia,
  Media as _Media,
  Message,
  Place,
  ListedPlace,
  Presence,
  Typist,
} from './domain';

declare global {
  type DialogOption = _DialogOption;

  type ScreenModule = {
    renderer: _opentui.CliRenderer;
    wrapper: _opentui.BoxRenderable;
    /** The dialogs pane's current width in cells, changed by `ui.dialogs.resize` within `dialogsBounds`. */
    size: { dialogsWidth: number };
    /** The widths the dialogs pane may take on the terminal as it is now; read at resize time. */
    dialogsBounds: { min: number; max: number };
    /** The startup placeholder; `destroy()` is idempotent. */
    splash: _opentui.TextRenderable;
    /** True in a terminal known to draw `◖` / `◗` as round ends; read at paint time. */
    drawsHalfDiscs: boolean;
    /** Draw every cell on the next frame, over whatever else wrote to the terminal meanwhile. */
    repaint(): void;
  };

  type ScreenSelf = ScreenModule & {
    /** The width in cells the dialogs pane was last left at, read from disk; null when none is saved. */
    savedDialogsWidth: number | null;
  };

  /**
   * Everything outside a section may use: navigation moves focus between them, and the keymap's
   * commands call the named intents each section adds on top.
   */
  type Section = {
    focus(): void;
    blur(): void;
    setLabel(label: string): void;
  };

  /**
   * A section's own event source, created on first use. Both members live on the section, but
   * only `on` is public: a section reports its own intent, nothing above emits into it.
   */
  type Emitting = {
    emitter: _events.EventEmitter;
    emit(event: string, ...args: any[]): void;
  };

  namespace Option {
    /** A dialog as one row of the dialogs list, clipped to the panel width: its unread column, then
     * `glyph` unless it is null, then the name. */
    function from(dialog: Dialog, glyph: string | null): _DialogOption;
    /** A stream as a row above the chats: `glyph` unless it is null, then its title. */
    function ofStream(stream: Stream, glyph: string | null): _DialogOption;
    /** The cells before a row's name: its unread column. */
    const COLUMN: number;
    /** The cells a row's text has, the pane's width less its borders and gaps. */
    function width(): number;
    /** Everything `from` reads but the chat id, joined: an unchanged key means an unchanged row. */
    function key(dialog: Dialog, glyph: string | null): string;
  }

  // ── ui.dialogs ────────────────────────────────────────────────────────────────────────
  type DialogsSection = Section & {
    list: _opentui.SelectRenderable;
    component: PanelRenderable;
    on(event: 'open', handler: (place: ListedPlace) => void): void;
    /** Move the cursor, in rows. */
    moveDown(count?: number): void;
    moveUp(count?: number): void;
    first(): void;
    last(): void;
    /** Move the cursor to the first chat, past the streams above. */
    firstChat(): void;
    /** Report the highlighted row as the section's `open` intent. */
    open(): void;
    /** List `streams`, then `dialogs`. */
    render(streams: Stream[], dialogs: Dialog[]): void;
    select(place: ListedPlace): void;
    /** The highlighted row's place; null while the list is empty. */
    readonly selectedPlace: ListedPlace | null;
    /** Widen (or, negative, narrow) the pane by `delta` cells within the screen's bounds; false when already at the limit. */
    resize(delta: number): boolean;
    /** Name the shown folder in the top border. */
    setFolder(title: string): void;
    /** Leave the top border without a folder name. */
    clearFolder(): void;
    /** The list stopped loading: stop the spinner, and say why when it failed. */
    settle(error?: unknown): void;
  };

  type DialogsSelf = DialogsSection &
    Emitting & {
      /** True until the dialog list settles, either loaded or failed. */
      loading: boolean;
      /** The bottom-border spinner, started as the section loads; `settle` stops it. */
      spinner: { stop(): void };
      /** The rows `render` last built, by chat id, each with the key it was built from. */
      rows: Map<number, { key: string; option: _DialogOption }>;
    };

  // ── ui, shared ────────────────────────────────────────────────────────────────────────
  namespace Sender {
    /** A stable colour per sender, for names in group bubbles, forward lines and quotes. */
    const color: (key: string) => string;
  }

  /** The two quoted lines, as `Quote.paint` draws them: `head` in `color` (bold, or italic for a
   * line standing in for a sender), `body` muted under it, or a bare bar when null. */
  type QuoteLines = { color: string; head: string; body: string | null; italic: boolean };

  /** A bar-led two-line quote: of what a message answers, in its bubble and in the message box. */
  namespace Quote {
    const from: (replyTo: Omit<NonNullable<Message['replyTo']>, 'id'>) => QuoteLines;
    /** Each line ellipsized to `cells`, bar included. */
    const paint: (lines: QuoteLines, cells: number) => _opentui.StyledText;
    /** What an attachment shows above the message box: its label as the chat will show it, over
     * a photo's size or a file's folder. */
    const attachment: (attachment: Attachment) => QuoteLines;
  }

  namespace Clip {
    /** `video` as a Track once `file` has opened, or a rejection if it can't; it plays where the
     * caller put it, and `stop` takes it off. A failure once it plays ends it as its end does. */
    const play: (video: _opentui.VideoRenderable, file: string, onEnd: () => void, stop: () => void) => Promise<Track>;
  }

  /** Message text drawn with its formatting: overlapping spans combine, links carry their URL. */
  namespace Entities {
    const paint: (text: string, entities: Entity[]) => _opentui.StyledText;
  }

  // ── ui.chat ───────────────────────────────────────────────────────────────────────────
  /** A message drawn as a bordered box: album counter, picture and media label above the text. */
  namespace Bubble {
    /** Build a message's bubble, painted, for `place`, where it's drawn. Its picture exists only
     * when some medium is drawable. */
    const create: (message: ChatMessage, place: Place) => BubbleView;
    /** Redraw every node from `view.message` and `view.mediumIndex`; the other Bubble functions call it. */
    const paint: (view: BubbleView) => void;
    /** Draw a new copy of the message: an edit, or a thumbnail that finished downloading. */
    const update: (view: BubbleView, message: ChatMessage) => void;
    /** Flip an album by `step` media, wrapping around. No-op with fewer than two. */
    const flipAlbum: (view: BubbleView, step: number) => void;
    /** Draw the scrollbar on the right border of a bubble whose text the height cap cut off, with its
     * hint on the bottom border where it fits beside the comment count. */
    const drawScrollbar: (view: BubbleView, buffer: _opentui.OptimizedBuffer) => void;
    /** A comment count as a bubble's bottom border shows it: ` 💬 12 `. No comments yet is a bare
     * ` 💬 `, which says the post takes them without a `0` under every quiet post. */
    const commentsLabel: (count: number) => string;
    /** Draw the comment count on the left of a bubble's bottom border, muted. */
    const drawComments: (view: BubbleView, buffer: _opentui.OptimizedBuffer) => void;
    /** Mark the bubble for an action on many messages, or unmark it: a heavier border, the cursor
     * keeping its colour. */
    const mark: (view: BubbleView, marked: boolean) => void;
    /** An unmarked bubble's border colour away from the cursor: ours or theirs. */
    const borderColor: (message: ChatMessage) => string;
    /** Cells our bubbles in the outbox-unread run keep clear on their right for its bar. */
    const GUTTER: number;
    /** Bubble size in cells, or null when the medium has no drawable image. */
    const size: (media: ImageMedia) => { cols: number; rows: number } | null;
    /** The size of the first drawable medium among `media`, shared by every picture in the album. */
    const albumSize: (media: _Media[]) => { cols: number; rows: number } | null;
  }
  /** The row of reactions under a bubble's text. */
  namespace Reactions {
    /** One line, `👍 3  ❤ 1  +2`: ours highlighted, the first few shown and the rest counted. */
    const paint: (reactions: Message['reactions']) => _opentui.StyledText;
    /** A count as the row shows it: shortened past three digits (1.2K, 12K, 3.4M). */
    const count: (count: number) => string;
  }

  /** An empty thumbnail slot of `size` cells; `Bubble.paint` sets the source of the part on screen. */
  const Picture: (
    protocol: _opentui.ImageRenderProtocol,
    size: { cols: number; rows: number },
  ) => _opentui.ImageRenderable;

  /** One bubble, its nodes and what they draw. Only the Bubble functions write to it. */
  type BubbleView = {
    /** The scroll's child for this message: the bubble, under its day separator and the unread
     * divider when it has them, capped at the viewport's height. */
    slot: _opentui.BoxRenderable;
    /** The bordered bubble itself. */
    box: _opentui.BoxRenderable;
    /** The two-line quote of what the message answers; hidden when it answers nothing. */
    reply: _opentui.TextRenderable;
    /** The album's `‹ 2/4 ›`; hidden for a lone message. */
    counter: _opentui.TextRenderable;
    /** Null when no part was drawable when the bubble was built, or images are off. */
    picture: _opentui.ImageRenderable | null;
    /** The current part's media label; hidden when its picture says it all. */
    label: _opentui.TextRenderable;
    /** The message's text; hidden when empty. */
    text: _opentui.TextRenderable;
    /** One line of reactions under the text; hidden when there are none. */
    reactions: _opentui.TextRenderable;
    /** The cells the sender's name on the top border needs, frame included; 0 with no name. */
    titleWidth: number;
    /** What the bottom border shows of the post's comments, as `paint` last decided; null for nothing. */
    commentsLabel: string | null;
    /** Where the bubble is drawn, which decides what it leaves unsaid. */
    place: Place;
    /** The message this bubble draws, thumbnails included. */
    message: ChatMessage;
    /** Index into `message.media` of the medium on screen. */
    mediumIndex: number;
    /** What the label says while the bubble's sound or video plays; null for the label itself. */
    player: string | null;
    /** The video message playing over the picture, in its place. */
    video: _opentui.VideoRenderable | null;
    /** Marked for an action on many messages; only `mark` writes it. */
    marked: boolean;
  };

  /** Where the chat's two runs start, as indices into the messages `render` is given (their length
   * for none): `outboxUnreadFrom`, ours the partner hasn't read, beside the 🙈 bar;
   * `inboxUnreadFrom`, theirs we hadn't read when the chat came into view, under the divider that
   * counts `inboxUnreadCount`. */
  type ChatRuns = { outboxUnreadFrom: number; inboxUnreadFrom: number; inboxUnreadCount: number };

  /** What the chat pane draws: the open place's window of `messages`, null and empty while nothing is
   * open, with its `runs`, the messages `marked` by `Message.key`, and whether the window stops short
   * of the place's newest message. */
  type ChatView = {
    place: Place | null;
    messages: readonly ChatMessage[];
    runs: ChatRuns;
    marked: ReadonlySet<string>;
    hasNewer: boolean;
  };

  type ChatSection = Section & {
    /** The bordered pane around the messages. Its top border carries the label and the open chat's
     * name on the left and the partner's presence on the right; its bottom border the status, the
     * selected message's date and how many new messages are left below the cursor. */
    component: PanelRenderable;
    /** The messages alone — everything the cursor and the scroll position are about. */
    scroll: _opentui.ScrollBoxRenderable;
    /** Derived, recomputed on every read: the message at the cursor, `null` when the chat is empty. */
    readonly selectedMessage: ChatMessage | null;
    /** What the message commands act on: the marked messages, in order, or failing any the one
     * under the cursor; none with nothing there. */
    readonly selection: ChatMessage[];
    /** The cursor came near the oldest message drawn, or the newest. */
    on(event: 'reachTop' | 'reachBottom', handler: () => void): void;
    /** Move the cursor, in messages. */
    down(count?: number): void;
    up(count?: number): void;
    /** Scroll the selected message's text inside its bubble, in lines. Whether it moved: not when the
     * bubble fits, or the text is already at that end. */
    scrollMessage(lines: number): boolean;
    /** The oldest message loaded so far, which also asks for more history. */
    first(): void;
    /** Start over on another chat: drop the last chat's bubbles, forget the cursor and clear the
     * status. Its bubbles and border come with the repaints of the freshly opened store. */
    open(): void;
    /** Leave the pane empty, saying no chat is open: no name, no status, no spinner. The bubbles
     * go with the repaint of the closed store. */
    close(): void;
    /** Make the bubbles match `chat`: one per message, in order, reusing each bubble whose id is
     * still held, with the 🙈 bar and the unread divider where its runs put them, and a heavier
     * border on each marked message. */
    render(chat: ChatView): void;
    /** Put the place's glyph and name on the top border: a chat's emoji, or a stream's own. */
    paintName(place: Place, name: string): void;
    /** Draw who is typing on the top border, or failing that the partner's online/last-seen state;
     * blank for neither. */
    paintPresence(presence: Presence | null, typists: Typist[]): void;
    selectLast(): void;
    /** Put the cursor on the message with this `Message.key`, or on the newest when it isn't there. */
    selectMessage(key: string): void;
    /** Put the cursor on the message with this `Message.key`, in the middle of the section. */
    showMessage(key: string): void;
    /** Where a chat opens: the cursor on the first unread message with the divider at the top of
     * the section, or, with nothing unread, on the newest. */
    resume(): void;
    /** Show `status` at the bottom border's left until `clearStatus`. */
    setStatus(status: string): void;
    clearStatus(): void;
    /** What the bubble of the message `key` names (`Message.key`) shows over its label while its
     * sound plays; null puts the label back. */
    paintPlayer(key: string, text: string | null): void;
    /** Play the video message `file` over the picture of the bubble of the message `key` names,
     * with its sound when `audio`; `onEnd` once it has played to the end. Rejects when the bubble
     * has no picture, or the video can't be opened. */
    playVideo(key: string, file: string, audio: boolean, onEnd: () => void): Promise<Track>;
    /** Show a transient word over the status for `ms`; the status comes back after. */
    flashStatus(status: string, ms?: number): void;
    /** Spin over the status while the open chat loads, after a short delay, until the returned
     * spinner is stopped. Opening another chat stops it too. */
    spin(): { stop(): void };
    /** Flip the selected album by `step` media, wrapping around. No-op with fewer than two. */
    flipSelectedAlbum(step: number): void;
    /** Derived, recomputed on every read: the medium on screen in the selected message. */
    readonly selectedMedium: _Media | null;
  };

  type ChatSelf = ChatSection &
    Emitting & {
      /** True only while the chat is the selected section — gates whether the cursor takes opentui focus. */
      focused: boolean;
      /** The bubbles in display order, by `Message.key`, as `render` last left them. */
      views: _KeyedList<BubbleView, string>;
      /** Day key (see `Day.key`) to the separator on top of the slot of that day's earliest bubble. */
      days: Map<string, _opentui.TextRenderable>;
      /** The message under the cursor, by `Message.key`, so the cursor survives messages landing
       * above it; `null` when nothing is selected. */
      selectedMessageKey: string | null;
      /** The spinner `spin` last started; stopping it again is a no-op. */
      spinner: { stop(): void };
      /** Where the outbox-unread run `render` last laid out the gutter for starts in `views`, which
       * line up with its messages one for one; `views.length` for none. */
      outboxUnreadFrom: number;
      /** Draw the bar beside the bubbles from `outboxUnreadFrom` on, in the gutter right of them.
       * Runs as the scroll content's `renderAfter`. */
      drawOutboxUnread(buffer: _opentui.OptimizedBuffer): void;
      /** Where the run of new messages `render` last placed the divider above starts in `views`;
       * `views.length` for none. */
      inboxUnreadFrom: number;
      /** Whether the window drawn stops short of the place's newest message, as `render` was last
       * told. */
      hasNewer: boolean;
      /** The rule across the section above the first new bubble, counting the new ones; out of the
       * scroll while there are none. */
      divider: _opentui.BoxRenderable;
      /** "No chat open", over the empty pane; shown from `close` until `open`. */
      empty: _opentui.BoxRenderable;
      /** Put the divider in the slot of the bubble at `inboxUnreadFrom`, above the bubble, saying
       * `count` new; or take it out when there is no such bubble. */
      placeDivider(count: number): void;
      /** The newest message id the cursor has reached this visit, album parts included; 0 before it
       * has reached any. Only grows until `open` resets it. */
      readUpTo: number;
      /** Draw how many messages from `inboxUnreadFrom` on are someone else's and past `readUpTo`
       * on the bottom border's right, as `Message.inboxUnreadCount` counts them; blank for none. */
      paintUnreadLeft(): void;
      /** Derived, recomputed on every read: the cursor's position in `views`, -1 when unset. */
      readonly selectedIndex: number;
      /** Give every day one separator, on top of its earliest bubble's slot, and drop the rest. */
      redate(): void;
      /** Put the cursor on the bubble at `index`, clamped, and bring it into view: as `bring` does,
       * `ScrollBox.reveal` unless given. */
      selectAt(index: number, bring?: (scroll: _opentui.ScrollBoxRenderable, child: _opentui.Renderable) => void): void;
      /** Ask for the next page at either end of the window the cursor is near. */
      prefetch(): void;
      /** Draw the selected message's day and time on the bottom border; blank with no selection. */
      paintDate(): void;
      /** Derived, recomputed on every read: the TextRenderable under the cursor — the bubble's
       * scroll window — or `null` when the chat is empty. */
      readonly selectedText: _opentui.TextRenderable | null;
    };

  // ── ui.messagePrompt ──────────────────────────────────────────────────────────────────
  type MessagePromptSection = Section & {
    component: _opentui.BoxRenderable;
    input: _opentui.TextareaRenderable;
    /** The message being edited and its text as it was, or `null` outside edit mode. */
    readonly editing: { id: number; text: string } | null;
    on<K extends keyof MessagePromptEventMap>(event: K, handler: (...args: MessagePromptEventMap[K]) => void): void;
    /** Report the typed text as the `send` (with what it replies to and what is attached) or, while
     * editing, `edit` intent, and empty the box. */
    send(): void;
    /** Stash the current draft, seed the box with a message's text, and enter edit mode, dropping
     * any reply or attachment. */
    edit(messageId: number, text: string): void;
    /** Enter reply mode for `messageId`, keeping the draft; `quote` is drawn above the input. */
    reply(messageId: number, quote: Omit<NonNullable<Message['replyTo']>, 'id'>): void;
    /** Send `attachment` with the next message, the box's text its caption, in place of any other;
     * leaves edit mode. */
    attach(attachment: Attachment): void;
    /** Write in the place `entering` from now on, `null` for none: the box's text is put away as the
     * draft of the place being left, and `entering`'s comes back. A reply, an attachment or an edit
     * belongs to the place being left, so it is dropped first. */
    swap(entering: Place | null): void;
    /** Drop the attachment, else leave reply mode, else edit mode, else the box. */
    exit(): void;
  };

  type MessagePromptSelf = MessagePromptSection &
    Emitting & {
      editing: { id: number; text: string } | null;
      /** The message the next send answers and what its quote shows, or `null` outside reply mode. */
      replying: { id: number; quote: Omit<NonNullable<Message['replyTo']>, 'id'> } | null;
      /** What the next send carries, or `null` for none. */
      attached: Attachment | null;
      /** The draft that was in the box before `edit` was called, restored when the edit is cancelled. */
      draft: string;
      /** Leave edit mode and restore the draft, without reporting any intent. */
      clearEdit(): void;
      /** Each place's unsent text, by `Place.key`; `null` for the box with nowhere to write. Only
       * text that isn't empty is kept. */
      drafts: Map<string | null, string>;
      /** The key of the place the box writes in, whose draft is in it; `null` while there is nowhere
       * to write. */
      draftKey: string | null;
      /** Leave edit and reply mode, and drop the attachment. */
      reset(): void;
      /** The lines over the input: the message being answered or edited, then the attachment. */
      quote: _opentui.TextRenderable;
      /** The border-joined line between the quote and the input, shown with the quote. */
      rule: _opentui.TextRenderable;
      /** Draw what is edited, answered and attached at the box's current width, or hide the quote. */
      paintQuote(): void;
    };

  // ── ui.picker ─────────────────────────────────────────────────────────────────────────
  type PickerSection = Section & {
    search: SearchListRenderable;
    component: _opentui.BoxRenderable;
    /** Serve `request` on the next focus: its title, placeholder and items, and what a pick means. */
    open<T>(request: PickerRequest<T>): void;
    on(event: 'close', handler: () => void): void;
    moveDown(): void;
    moveUp(): void;
    pageDown(): void;
    pageUp(): void;
    first(): void;
    last(): void;
    /** Hand the highlighted result to the open request. */
    pick(): void;
    /** What the hint bar calls a pick: the open request's `pickHint`, else 'Open'. */
    readonly pickHint: string;
    close(): void;
  };

  /** One row to search: `value` is what `onPick` receives. `aliases` match like `name` but are never
   * shown. */
  type PickerItem<T = unknown> = { name: string; description: string; value: T; aliases?: string[] };

  /** One use of the picker: its `items`, a snapshot taken at open and never a source of truth, or
   * what to `find` them with. */
  type PickerRequest<T = unknown> = {
    title: string;
    placeholder: string;
    /** What the hint bar calls a pick; 'Open' when omitted. */
    pickHint?: string;
    onPick(value: T): void;
  } & ({ items: PickerItem<T>[] } | { find: PickerFinder<T> });

  /** Items too many to hold, found for each query a page at a time. The picker keeps the last
   * search's results: a request with its `key` opens on them, the cursor where it was left. */
  type PickerFinder<T = unknown, N = any> = {
    key: string;
    /** The page after the one that gave `next`, or the first for null; null when it failed, which
     * it has reported. */
    fetch(query: string, next: N | null): Promise<PickerPage<T, N> | null>;
  };

  /** `count` is how many were found in all; `next` names the page after this one, null after the
   * last. */
  type PickerPage<T = unknown, N = any> = { items: PickerItem<T>[]; count: number; next: N | null };

  /** A finder's results so far, as of its last answer. `selected` is where the cursor was left. */
  type PickerFound = { key: string; query: string; selected: number } & PickerPage;

  type PickerSelf = PickerSection &
    Emitting & {
      request: PickerRequest<any> | null;
      /** The open request's finder; null for one with items. */
      readonly finder: PickerFinder | null;
      /** The finder's results, or the last finder's while a request with items is open. */
      found: PickerFound | null;
      /** The pause after a key, before the query typed goes to the finder; kept while the finder
       * looks, to tell the last search by: only its answer is shown. */
      pause: ReturnType<typeof setTimeout> | undefined;
      /** Whether a page past the last result is being fetched. */
      fetching: boolean;
      /** Show the request's items that match `query`, or what its finder finds for it, as kept or once
       * found. */
      find(query: string): void;
      /** Fetch the page after the last result once the cursor nears it. */
      fetchMore(): Promise<void>;
      showFound(found: PickerFound): void;
      /** Write `text` on the bottom border, or clear it with ''. */
      paintStatus(text: string): void;
    };

  // ── ui.choice ─────────────────────────────────────────────────────────────────────────
  /** A few options to read and pick between, with no query: the picker without its search. */
  type ChoiceSection = Section & {
    list: _opentui.SelectRenderable;
    message: _opentui.TextRenderable;
    body: _opentui.TextRenderable;
    component: _opentui.BoxRenderable;
    /** Serve `request` on the next focus. */
    open<T>(request: ChoiceRequest<T>): void;
    on(event: 'close', handler: () => void): void;
    moveDown(): void;
    moveUp(): void;
    /** Hand the highlighted option to the open request. */
    pick(): void;
    /** Highlight the option holding `value` and pick it; nothing when no option holds it. */
    pickValue(value: unknown): void;
    /** What the hint bar calls a pick: the open request's `pickHint`, else 'Choose'. */
    readonly pickHint: string;
    close(): void;
  };

  /** One use of the choice dialog. `message` is the line above the options, left out when empty;
   * `body` is wrapped text under it, for what the line can't hold. */
  type ChoiceRequest<T = unknown> = {
    title: string;
    message: string;
    body?: string | _opentui.StyledText;
    /** `keys` is what picks the option besides moving to it, shown dimmed in a column after the names. */
    options: { name: string; value: T; keys?: string }[];
    /** What the hint bar calls a pick; 'Choose' when omitted. */
    pickHint?: string;
    onPick(value: T): void;
  };

  type ChoiceSelf = ChoiceSection & Emitting & { choosing: ChoiceRequest<any> | null };

  // ── ui.viewer ─────────────────────────────────────────────────────────────────────────
  /** A photo in a card over the dimmed app, its place in the album below. */
  type ViewerSection = Omit<Section, 'setLabel'> & {
    image: _opentui.ImageRenderable;
    /** The photo's border, shaped like the photo. */
    card: _opentui.BoxRenderable;
    /** The shade over the app, the card in its middle. */
    component: _opentui.BoxRenderable;
    /** Draw `medium` of `message`, from `source`, the file or bytes of its picture; with no source
     * yet, an empty card. */
    show(message: ChatMessage, medium: ImageMedia, source: string | Uint8Array | null): void;
    /** Play `file` in the picture's place, with its sound or without; see `Clip.play`. */
    playVideo(file: string, audio: boolean, onEnd: () => void): Promise<Track>;
    /** Show `text` as the player of the video playing here. */
    paintPlayer(text: string): void;
  };

  type ViewerSelf = ViewerSection & {
    /** The album place, "‹ 2/5 ›", or '' for a single medium. */
    albumPlace: string;
    /** The player of the video playing here, or '' with none. */
    player: string;
    video: _opentui.VideoRenderable | null;
    paintBottom(): void;
  };

  // ── ui.filePicker ─────────────────────────────────────────────────────────────────────
  type FilePickerSection = Section & {
    list: FilePickerRenderable;
    component: _opentui.BoxRenderable;
    on(event: 'select', handler: (filePath: string) => void): void;
    on(event: 'cancel', handler: () => void): void;
    on(event: 'mode', handler: () => void): void;
    on(event: 'error', handler: (error: unknown) => void): void;
    /** Whether the live filter is being edited right now, as opposed to merely applied. */
    readonly filtering: boolean;
    moveUp(): void;
    moveDown(): void;
    first(): void;
    last(): void;
    /** Open the highlighted folder, or report the highlighted file as the `select` intent. */
    open(): void;
    goUp(): void;
    /** Clear an applied filter, or — with none applied — go up a folder. */
    backspace(): void;
    /** Enter filter mode, keeping any already-applied filter text so it can be refined. */
    startFilter(): void;
    /** Leave filter mode, keeping the filter text applied so the narrowing stays. */
    acceptFilter(): void;
    cancel(): void;
  };

  type FilePickerSelf = FilePickerSection & Emitting;

  /**
   * `on` is declared as overloads on the sections so callers get per-event handler types;
   * an overloaded member cannot be indexed with `['on']`, so the implementations type
   * themselves against these instead.
   */
  type FilePickerOnImpl = (event: 'select' | 'cancel' | 'mode' | 'error', handler: (...args: any[]) => void) => void;
  type MessagePromptOnImpl = (event: keyof MessagePromptEventMap, handler: (...args: any[]) => void) => void;

  // ── ui.hints ──────────────────────────────────────────────────────────────────────────
  /**
   * The bar under everything. Not a `Section` and not a `SectionName`: nothing focuses it, it
   * only reports what the focused section can do.
   */
  type HintsSection = {
    component: _opentui.BoxRenderable;
    /** Draw the hints that fit, left to right, and mark it when some had to be dropped. */
    render(hints: Hint[]): void;
  };

  type HintsSelf = HintsSection & { text: _opentui.TextRenderable };

  // ── ui.errors ─────────────────────────────────────────────────────────────────────────
  /**
   * The one error toast, bottom-right. Not a `Section` and not a `SectionName`: nothing focuses
   * it, it only reacts to `ui.errors.report` and the `app.errors` command.
   */
  type ErrorsSection = {
    component: _opentui.BoxRenderable;
    /** Log `error` and show `notice` in a toast, replacing whatever toast is already showing. */
    report(notice: string, error: unknown): void;
    /** `app.errors`'s handler: reveal the toast's detail line, then dismiss on the next press. */
    advance(): void;
  };

  type ErrorsSelf = ErrorsSection & {
    notice: _opentui.TextRenderable;
    /** The one-line technical summary, shown once the toast is expanded. */
    detail: _opentui.TextRenderable;
    /** Whether the detail line is showing — while true, the toast does not auto-dismiss. */
    expanded: boolean;
    /** Auto-dismiss timer; cleared while expanded so nothing vanishes mid-read. */
    timer: NodeJS.Timeout | undefined;
    /** Sync the detail line's visibility and the bottom-title hint to `expanded`. */
    paint(): void;
    /** Clear the timer, collapse, and hide the toast. */
    dismiss(): void;
  };

  // ── ui.updateNotification ─────────────────────────────────────────────────────────────
  /**
   * The row above the hint bar. Not a `Section` and not a `SectionName`: nothing focuses it,
   * it only reflects `store.update.available`.
   */
  type UpdateSection = {
    component: _opentui.BoxRenderable;
    /** Draw the notice for `release`. */
    display(release: UpdateRelease): void;
    /** Hide the row — there is nothing to show, or the notice was dismissed. */
    hide(): void;
  };

  type UpdateSelf = UpdateSection & { text: _opentui.TextRenderable };

  namespace ui {
    const dialogs: DialogsSection;
    const chat: ChatSection;
    const messagePrompt: MessagePromptSection;
    const picker: PickerSection;
    const choice: ChoiceSection;
    const filePicker: FilePickerSection;
    const viewer: ViewerSection;
    const hints: HintsSection;
    const errors: ErrorsSection;
    const updateNotification: UpdateSection;
  }
}

export {};
