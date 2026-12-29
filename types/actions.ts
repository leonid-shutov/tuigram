import * as _opentui from '@opentui/core';
import { InboxUnread, ListedPlace, Message, Page, PageRequest, Place, Presence, Stream } from './domain';

declare global {
  type SectionName = 'dialogs' | 'chat' | 'messagePrompt' | 'picker' | 'choice' | 'filePicker' | 'viewer';

  // ── navigation ────────────────────────────────────────────────────────────────────────
  type Navigation = {
    selected: SectionName;
    /** The section focused before `selected`, where `back` returns to. */
    previous: SectionName;
    cycle: SectionName[];
    cycleSection(step: 1 | -1): void;
    select(section: SectionName): void;
    /** Select the section whose element holds `renderable`, if any does. */
    selectContaining(renderable: import('@opentui/core').Renderable | null): void;
    back(): void;
  };

  // ── actions ───────────────────────────────────────────────────────────────────────────
  type Actions = {
    historyRead(event: HistoryReadEvent): void;
    /** Fetch the dialog list a page at a time, the main list and then the archive, landing each page
     * in the store as it comes; settles the dialogs UI's loading state once the main list is in. */
    loadDialogs(): Promise<void>;
    /** Fetch the account's folders into the store and repaint. Reruns whenever Telegram changes them. */
    loadFolders(): void;
    /** Put `folders` in the store, with the archive after "All chats" once it has a chat, and
     * repaint the hints for the folder keys that come with them. */
    placeFolders(folders: readonly Folder[]): void;
    /** Place the folders again when the archive gains its first chat or loses its last, so the
     * archive is a folder exactly while it has one. Runs on every dialogs change; cheap otherwise. */
    followArchive(): void;
    /** Fill a cached place, open or not, with its first page: its newest messages, the ones it opens
     * with, reaching back past its `unread` ones when Telegram gives that many at once. */
    loadFirstPage(place: Place, unread: number): Promise<void>;
    /** Make a place about to be shown ready: its first page, under a spinner, unless cached, and then
     * the thumbnails it was cached without. Reports a failure; answers whether it is ready. */
    fill(place: Place, unread: number): Promise<boolean>;
    /** Fetch a page of a place, under a spinner; null when it failed, which it has reported as
     * `failure`. */
    fetchPage(place: Place, request: Omit<PageRequest, 'limit'>, failure: Locale.TextLabel): Promise<Page | null>;
    /** Load what messages just landed show: thumbnails and the messages they answer. */
    loadDetails(messages: Message[]): void;
    /** Show the selected post's comments over the place it is in, once Telegram says where they are;
     * reports a failure. No-op on a message with no comments to open. */
    openComments(): Promise<void>;
    /** Show a place in the chat pane, with `inboxUnread` as its divider: its first page fetched unless
     * cached, the cursor on the first unread message or else the newest, and what it shows read.
     * Every way into a place ends here; the chat list's cursor and the focus are the caller's. */
    enter(place: Place, inboxUnread: InboxUnread | null): Promise<void>;
    /** Ask Telegram whether the account has News, and offer it if so. */
    checkNews(): Promise<void>;
    /** Cache the chats at the top of the chat list, as many as the cache holds, and fill them one
     * at a time, so opening one is instant. Stops at a flood wait. */
    preloadChats(): Promise<void>;
    /** Fetch the open place's next page of older messages, under a spinner; reports a failure. */
    loadOlder(): Promise<void>;
    /** `loadOlder` the other way, for a window that stops short of the place's newest message. */
    loadNewer(): Promise<void>;
    /** Put the cursor on the open place's newest message, putting its newest messages back on screen
     * first in place of a window far back. */
    selectNewest(): Promise<void>;
    /** Put the cursor on a message of `place`, by id, in the middle of the section: at once when it
     * is held, or once the page around it has landed. Only the open place can be shown so far. */
    goToMessage(place: Place, messageId: number): Promise<void>;
    /** Search the open chat or comments from the picker; false, refusing the key, anywhere else. */
    searchMessages(): boolean;
    /** Fetch a message's 320px thumbnail, if it has one, and push it into its bubble. */
    loadThumb(message: Message): void;
    /** Resolve the sender and text of what each message replies to, and push them into its bubble.
     * The messages may come from several chats, a stream's; those not cached are skipped. */
    loadReplies(messages: Message[]): void;
    /** Put the prompt in reply mode for the focused message and focus it. */
    replySelected(): void;
    /** Pick a chat and forward the selection there, each album whole; its marks go once it is done. */
    forwardSelected(): void;
    /** Pick a reaction the chat allows and give it to the focused message, or take it back if it is
     * already the account's. */
    react(): Promise<void>;
    /** Pick how to delete the selection (for everyone or just for us, as all of it allows) and delete
     * it. */
    deleteSelected(): void;
    /** Mark the focused message for an action on many, or unmark it; a pending one takes no mark. */
    toggleMark(): void;
    /** Take messages out of the open chat and refresh the dialog preview they may have been. */
    dropMessages(chatId: number, ids: number[]): void;
    /** Messages were deleted elsewhere. */
    messagesDeleted(event: DeleteEvent): void;
    /** Copy `text` to the system clipboard via OSC 52, saying so on the chat's border. */
    copy(text: string): void;
    /** Copy the focused message's text to the system clipboard via OSC 52. */
    copySelected(): void;
    /** Suspend the TUI and show the focused message's text, read-only, in $VISUAL/$EDITOR/vi. */
    viewSelected(): Promise<void>;
    /** Push a new text to the server for an already-sent message. */
    sendEdit(messageId: number, text: string): Promise<void>;
    /** Seed the message box with the focused message's text, when it is ours and editable. */
    editSelected(): void;
    notify(message: Message): void;
    /** Suspend the TUI and open config.json in $VISUAL/$EDITOR/vi; resume on exit. */
    openConfig(): Promise<void>;
    /** The medium's file in the cache, downloaded first unless already there, with "downloading…"
     * on the chat's border meanwhile. Rejects when the download fails. */
    cacheMedia(media: FileMedia): Promise<string>;
    /** Download a medium and open it in the system's viewer. */
    openMedia(media: FileMedia): Promise<void>;
    /** Play the sound or video message of the message `key` names (`Message.key`) in the app, its
     * position in its bubble; on the one playing, pause it or go on. It is opened in the system's
     * player instead when it can't play here. */
    play(key: string, media: FileMedia, kind: Playable): Promise<void>;
    /** Move what is playing `seconds` on, or back when negative. False, doing nothing, unless it
     * is the selected message's: the key is then the album's. */
    seekPlaying(seconds: number): boolean;
    /** End what is playing, or on its way. `enter` and `closeChat` call it: it plays only in the
     * place it was started in. */
    stopPlaying(): void;
    /** The position of what is playing, in its bubble. */
    repaintPlayer(): void;
    /** Save the focused message's file (an album's medium on screen) into the Downloads folder,
     * under the sender's file name, never over a file already there. */
    saveSelected(): Promise<void>;
    /** Enter on the focused message: its medium; else its text when that is nothing but an http(s)
     * link; else a link in it, confirmed first, or picked from a list when there are several. */
    openSelected(): void;
    /** Open the focused message's file (an album's medium on screen) in the system's default app. */
    openOutside(): void;
    /** Show the focused message's photo (an album's medium on screen) over the app: its thumbnail
     * at once, the photo itself once downloaded. */
    openViewer(): Promise<void>;
    /** Show the album's picture `step` away in the viewer, and in the bubble under it. */
    flipViewer(step: number): void;
    /** Back to the chat, its video stopped. */
    closeViewer(): void;
    /** Ask before opening `link`: where it goes, then open it or copy it. */
    confirmLink(link: { label: string; url: string }): void;
    /** Show a chat and focus it; one not open yet opens on its first unread message, under the
     * unread divider, or else its newest, with what that takes fetched unless cached. */
    openChat(chatId: number): Promise<void>;
    /** Close the open chat or stream and focus the chat list, its cursor still on the chat. No-op
     * with nothing open. */
    closeChat(): void;
    /** Show a stream in the chat pane and focus it, from its newest post, fetched afresh. */
    openStream(stream: Stream): Promise<void>;
    /** Open what a row of the chat list stands for: a chat, or a stream. */
    openPlace(place: ListedPlace): Promise<void>;
    /** Open the picker over every chat, archived ones too; a pick opens that chat, switching the
     * list to "All chats" or the archive first when the folder on screen has no row for it. */
    searchChats(): void;
    /** Open the picker on what the focused pane can do; picking a command runs it there. */
    showKeys(): void;
    /** Open a menu of the message commands that apply to the selection; a pick runs it on it. */
    showActions(): void;
    /** Open the picker over the folders; a pick shows that folder. */
    pickFolder(): void;
    /** Open the picker over the emoji catalog for the highlighted chat; a pick sets its glyph. */
    pickEmoji(): void;
    /** Show a folder in the dialogs pane and focus it. */
    openFolder(folderId: number): void;
    /** Show the folder `step` away from the current one, wrapping around. */
    stepFolder(step: number): void;
    /** Widen or narrow the dialogs pane by `delta` cells and redraw its rows to fit. */
    resizeDialogs(delta: number): void;
    /** A user's online/last-seen state changed; kept for every user, open chat or not. */
    presenceUpdate(userId: number, presence: Presence): void;
    /** Someone started or stopped typing in a chat; kept for every chat, open or not. */
    userTyping(event: TypingEvent): void;
    receiveMessage(message: Message): void;
    /** A new comment in a group the account isn't in: it lands in its thread, and no further. */
    receiveComment(message: Message): void;
    /** Have Telegram's changes for the group of the thread on screen, and only for it. */
    watchThread(): void;
    /** Ask Telegram how many comments a post has now, and show it. */
    recountComments(post: { chatId: number; id: number }): Promise<void>;
    /** A message was edited elsewhere: redraw it in the open chat and refresh the dialog preview. */
    messageEdited(message: Message, partIds: number[]): void;
    /** A cached message's reactions changed: store the new set, keeping which are ours where it
     * doesn't say. */
    reactionsChanged(event: ReactionsEvent): void;
    /** Shut down and have bin/tuigram.js start the app again from scratch: on wake from sleep
     * and on ctrl+r. */
    restart(): void;
    /** Push the open chat's messages to the pane as bubbles, with the run of ours its partner hasn't
     * read yet and the divider above the ones we hadn't when it came into view. Runs on every
     * `change` of store.chat (the messages, the divider) and store.dialogs (the read mark). */
    repaintChat(): void;
    /** Put the open chat's name on the pane's top border. Runs on every `change` of store.chat and
     * store.dialogs, and after a config reload. */
    repaintChatTitle(): void;
    /** Draw who is typing in the open chat, or else its partner's presence. Runs on every `change` of
     * store.chat (which chat is open, and who its typists are by name) and store.peers. */
    repaintPresence(): void;
    /** Push the current folder's dialogs to the pane. Runs on every `change` of store.dialogs and
     * store.folders. */
    repaintDialogs(): void;
    /** Redraw the hint bar for whichever section is focused. Follows every `navigation.select`. */
    repaintHints(): void;
    /** Send a message, its attachment uploaded with it: an optimistic pending bubble, then the real send. */
    send(outgoing: Outgoing): Promise<void>;
    /** Paste the clipboard into the message box: a picture as an attachment, text as typed. */
    paste(): Promise<void>;
    /** Mark the open chat read, here and on Telegram, when the window is focused and it has anything
     * unread. Runs whenever the open chat may have just been seen: it opened, a message landed in
     * it, or the window came back. */
    readOpenChat(): void;
    /** The window lost focus; what lands in the open chat from now on stays unread. */
    windowBlur(): void;
    /** The window came back: mark what landed in the open chat while it was away with the unread
     * divider, then read it. */
    windowFocus(): void;
    /** Fetch the latest release, if any, into `store.update.available` and draw its notice. */
    checkUpdate(): Promise<void>;
    /** Delete the cached thumbnails and media no hit has touched for `config.cache.maxAgeMs`. */
    pruneCache(): Promise<void>;
    /** Suspend the TUI and run the channel's upgrade command; exit cleanly on success. */
    upgrade(): Promise<void>;
    /** Remember the current update as dismissed and hide its notice. */
    dismissUpdate(): void;
  };

  const navigation: Navigation;
  const actions: Actions;
}

export {};
