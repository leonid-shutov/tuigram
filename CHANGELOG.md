# Changelog

## [Unreleased]

### Added

- `/` in the messages searches the chat, or the comments open: the matches are listed newest
  first as you type, with who sent each and when, and `Enter` shows the one picked in the chat,
  with what was said around it, however far back it is. `/` again opens on the same matches.
  Scrolling down from there loads the newer messages until the chat is back at its newest; `G` or
  sending a message goes straight there.

### Changed

- `/` in the messages searches them now; `ctrl+p`, or `/` in the chat list, still finds a chat.

### Fixed

- An album at the very start of a chat or a thread shows at its top; it never came before.

## [1.12.0] - 2026-12-27

### Added

- `m` marks messages to forward or delete several at once: a marked message has a heavier border, and
  the chat's bottom border counts them. While any is marked, `f` and `d` (and the `space` menu) act on
  all of them; forwarding unmarks them. `m` again unmarks one, and leaving the chat unmarks them all.
  In News, posts of several channels can be marked and forwarded together.
- `a` reacts to the selected message: pick a reaction by its name from those the chat takes, and
  pick one of yours again to take it back. Without Premium a new reaction replaces your old one;
  with it, a message takes up to three of yours.
- `"promptJumps": true` in `config.json` lets `1` and `2` jump to the chat list and the messages
  from the message box too, even mid-message; `alt+1` and `alt+2` type the digits there instead.
- `ctrl+v` in the message box pastes a copied picture, to send as a photo (`alt+v` on Windows, where Windows Terminal
  keeps `ctrl+v` for its own paste; `ctrl+v` works there too once that binding is off). It
  shows above the box, under the reply if there is one; `Enter` sends it with what you typed as its
  caption, and `Esc` drops it. Copied text is pasted as text. Over SSH it reads the clipboard of
  the machine tuigram runs on.

### Changed

- A file picked with `ctrl+o` no longer goes at once: it waits above the message box like a pasted
  picture, so it can have a caption, and `Esc` drops it.
- An album that arrived in two parts shows as two messages; forwarding or deleting one now takes only
  its own pictures, not the other part's too.
- Files and thumbnails download with one request each: Telegram's file size now goes with the
  download, so no extra requests ask for parts past the end.
- The session is kept with Node.js's own SQLite, so nothing has to be compiled or downloaded by an
  install script. The session file stays as it is: no new sign-in.

### Fixed

- tuigram starts when installed with npm 12, or with mise's defaults, which don't run install scripts.
- tuigram starts on Alpine and other musl systems, installed with npm.
- With a Node.js older than it needs, tuigram says so instead of `bad option: --experimental-ffi`.
- The installer names the package to install when Node.js can't run for lack of `libatomic`.

## [1.11.0] - 2026-12-21

### Added

- A channel post shows how many comments it has, as `💬 12` on its bottom border; a bare `💬` means
  it takes comments but has none yet.
- `t` on a channel post opens its comments, at the first one you haven't read, and marks them read.
  `Esc` goes back to the post, in its channel or in News.
- Comments can be written there too: `Enter` comments on the post, `r` answers a comment, and each
  thread keeps its own draft. Your own comments can be edited and deleted.
- New comments show up in an open thread, even in a discussion group you haven't joined, and the
  post's count is fresh when you go back to it.
- Voice messages play inside tuigram: `Enter` starts one, with a progress bar and its position in
  its bubble, and `Enter` on it again pauses it or goes on; `h` / `l` skip 5 seconds back or
  forward. It stops when you leave the chat. Where there is no sound device, it opens in your
  system's player as before.
- Audio files in MP3 or FLAC play inside tuigram too, the same way, with the player under the
  song's name. Others, such as M4A, still open in your system's player.
- Video messages play inside tuigram too, in their bubble, with the same player and keys. With no
  sound device, they play without sound.
- GIFs play in their bubble the same way, once through, with `Enter`.
- `Enter` on a photo opens it large, in a card over the dimmed app; `h` / `l` flip an album there,
  and `Esc` goes back to the chat. It shows the chat's thumbnail at once and the full photo once it
  is in.
- `Enter` on an MP4 video plays it there, with its sound and the player below it: `Enter` or
  `Space` pauses, `h` / `l` skip 5 seconds, and `Esc` stops it. Other formats, and photos and videos
  with pictures off, open in your system's player or viewer as before.
- `o` opens a message's file in your default app, from the chat or the viewer: for a sharper look
  than a terminal draws, such as in one without pictures, where they are a mosaic of cells. What
  plays in tuigram stops.
- The README says which terminals draw pictures sharp and which as a mosaic, and how to get them
  through tmux; the log names the terminal and what it offers, on a `[terminal]` line.
- In kitty, pictures and video frames go to the terminal through temporary files, so a playing
  video takes about a third of the CPU it did.

### Fixed

- A post deleted while News is open disappears from it, as it does from its channel.

## [1.10.0] - 2026-12-13

### Added

- `s` on a message saves its file — a document, photo, video or voice message — to your Downloads
  folder (`XDG_DOWNLOAD_DIR` on Linux, `~/Downloads` elsewhere) under the name it was sent with.
  A file already there is never replaced: the new copy becomes `name (1).ext`. It's in the `space`
  menu too.

### Fixed

- In any language but English, the key hints no longer stop updating when a menu opens (`space`,
  forwarding, deleting, picking an emoji, the key list or a link), and the link prompt is translated.

## [1.9.0] - 2026-12-13

### Added

- `n` (`alt+n` while typing) opens Telegram's News feed in the messages pane: the posts of every
  channel you follow, newest last, each under its channel's name. Scrolling up loads older ones.
  It's also the first row of the chat list, above your chats, and `/` finds it. It needs Telegram
  Premium: without it, News isn't offered.

### Fixed

- A channel moved to News in Telegram's apps no longer turns up in the chat list each time it
  posts.

## [1.8.0] - 2026-12-06

### Added

- New interface languages: `"language": "ru"`, `"uk"`, `"be"`, `"pl"`, `"cs"`, `"de"`, `"es"`,
  `"pt"`, `"it"`, `"fr"`, `"tr"`, `"uz"`, `"kk"` or `"id"` in `config.json`.
- Counts are worded in the plural form each language needs: the unread divider reads `1 новое`,
  `3 новых` in Russian, and the typing line `3 людини друкують…`, `5 людей друкують…` in
  Ukrainian.
- Archived chats: the archive is its own folder after "All chats", and the chat search finds its
  chats.
- The mouse: a click on a pane moves the keys there, a click on a chat row opens it, a click on
  the folder name opens the folder list, and a click on a row there picks it. A click selects a
  message, a double-click opens it and a right-click shows its actions, which a click then picks
  from. A click in the message box or a search puts the text cursor there. A click outside a
  pop-up closes it, as Escape does, and in the file picker a click selects and a double-click
  opens. The wheel moves through the chat list, the messages and the pickers, and reads through
  a long message's text before moving on. Text dragged across, in messages or the message box, is
  copied to the clipboard as you let go. Thanks to @jotenakis2. `"mouse": false` in `config.json`
  leaves the mouse to the terminal, for its own text selection without holding shift.

### Changed

- The chat list shows unread counts in a column of their own at the start of each row, before
  the chat's emoji, so names and counts line up down the list. Muted chats show their count too,
  dimmed, instead of a dot. Counts above 99 read `99+`.

### Fixed

- A click no longer sends the keys somewhere the screen doesn't show as selected.
- The file picker shows what is in the folder now, not what was there when it was first opened.
- Scrolled up in a chat, the message you're reading stays put when older messages finish loading
  or a message above it is edited, gets a reaction or is deleted. In chats of messages taller than
  the screen it used to slip two rows down on every page of older messages.
- The unread divider (`── 3 new ──`) is translated; it stayed in English in Bahasa Melayu.
- The coarse last-seen statuses (`last seen recently` and the like) follow a `language` change
  without a restart.
- A chat picked from the chat search is highlighted in the chat list: when the folder on screen
  leaves it out, the list switches to "All chats", or to the archive for an archived chat.
- "All chats" is translated; it stayed in English in every language.
- A multi-line last message in the chat list no longer runs its lines together.

## [1.7.0] - 2026-11-20

### Added

- A Windows installer, the PowerShell twin of `install.sh`:
  `irm https://raw.githubusercontent.com/leonid-shutov/tuigram/master/install.ps1 | iex`. It
  needs no admin rights and nothing preinstalled: it brings its own Node.js into
  `%LOCALAPPDATA%\Programs\tuigram` and adds it to your PATH. `tuigram upgrade` and `shift+u`
  update it in place, and `-Uninstall` removes it.

## [1.6.1] - 2026-11-20

### Fixed

- On Windows, `shift+u` upgrades an npm install instead of failing to start npm, and
  `tuigram upgrade` works when the npm folder's path has a space in it, as it does under a
  user name like `John Smith`.
- On Windows, an upgrade with `shift+u` no longer leaves the old copy behind in npm's folder
  (`node_modules\.tuigram-…`). tuigram now closes first and then upgrades, so nothing it has
  open stands in the way. A failed upgrade ends at the terminal with the installer's error,
  instead of returning to the app. Upgrading to this version still leaves one behind, since the
  version being replaced does the upgrade; delete `node_modules\.tuigram-*` once tuigram is
  closed.

## [1.6.0] - 2026-11-18

### Added

- Bahasa Melayu interface: `"language": "ms"` in `config.json` translates the key hint
  bar, the `?` key list, pickers, sign-in screens, status flashes and the update notice.
  Message text from Telegram itself stays untranslated; unknown values fall back to English.
- `Esc` in the messages or the chat list closes the open chat, so new messages in it stay
  unread and notify again. The chat list's cursor stays on it: `Enter` opens it back up.

### Changed

- The app fills the terminal instead of a centered box of at most 140×48, and follows it
  when the window is resized. A message bubble is at most 100 columns wide, so long text
  still wraps at a readable width; the chat pickers and choice dialogs stop growing past
  their old size. The chat list keeps its width in columns, so a wider terminal goes to the
  chat; a chat list you resized before starts at its default width once. Thanks to
  @9M2PJU for raising it.
- Unsent text stays with its chat: it is put away when you open another chat or close this
  one, and comes back when you return. It is kept only until tuigram quits.

### Fixed

- `Enter` in the message box with no chat open no longer throws away what was typed.
- A saved session Telegram no longer accepts (signed out elsewhere, or now asking for the 2FA
  password) brings up the sign-in screens again. tuigram used to print `phone >` over the screen
  and stop responding, filling it with stray characters as the mouse moved.

## [1.5.1] - 2026-11-15

### Changed

- tuigram uses about 40 MB less memory once you've been switching between chats for a while.

## [1.5.0] - 2026-11-15

### Changed

- The update notice's keys are now `shift+u` to upgrade and `shift+x` to dismiss, from the chat
  list or the messages, in place of `alt+u` and `alt+shift+u`. Those never reached tuigram on most
  macOS terminals, or under a window manager such as AeroSpace that keeps Option+letter for itself.

### Added

- `!` expands or dismisses the error on screen from the chat list or the messages, so errors can be
  read on macOS too. `alt+e` still works, including while typing.
- The README says how to make the `alt+` keys work in macOS terminals.

## [1.4.1] - 2026-11-15

### Changed

- tuigram starts in about half the time and with about a quarter of the memory it took before.

## [1.4.0] - 2026-11-15

### Changed

- The bar beside your messages the other side hasn't seen is now headed by a plain ✓ instead of
  the 🙈. `"receipt": "monkey"` in `config.json` brings the monkey back.

## [1.3.0] - 2026-11-14

### Added

- A chat opens where you left off: on the first message you haven't read, under a line across the
  pane that says how many are new. The line stays put while you read, so you can always find where
  the new messages began; it goes once you write in the chat or leave it. Messages that arrive
  while the terminal is in the background get the line too.
- While you read through new messages, the chat's bottom border counts how many are still below
  you (`↓ 12 new`). Scrolling back up to re-read doesn't bring the count back.
- `"receipt": "tick"` in `config.json` swaps the 🙈 on the unseen bar for a plain ✓.
- `e` in the chat list picks the chat's emoji from a searchable list, in place of the one it was
  given at random; the first entry goes back to that one. The choice is kept on this machine, and
  `tuigram logout` forgets it.
- `v` opens the selected message in `$VISUAL` / `$EDITOR`, read-only, to read a long one or copy a
  part of it; tuigram comes back when the editor closes.
- `space` on a message opens a menu of what you can do with it — only what applies to that message,
  each with its key beside it. Pick one with `j` / `k` and `Enter`, or press its key right there.
- A message too long for the pane shows a scrollbar on its right border: how much there is and
  where you are in it.
- An installer that needs nothing but `curl`, on Linux and macOS:
  `curl -fsSL https://raw.githubusercontent.com/leonid-shutov/tuigram/master/install.sh | bash`.
  It brings its own Node.js, kept apart from any other, in `~/.local/lib/tuigram`. `tuigram upgrade`
  and the in-app update both work on it, and they update that Node.js too when a release needs a
  newer one.

### Changed

- `y` on a message with no text, like a photo without a caption, says "no text" instead of copying
  nothing.
- The 🙈 on the unseen bar now sits on top of the line instead of hanging off a corner.
- The emoji a chat is given at random comes from a larger set, so most chats show a different one
  once, after this update.
- Key hints show arrows (`↑` `↓` `←` `→`) where a command has them, rather than the vim letter, so
  they read without knowing vim. `j` / `k` / `h` / `l` work as before.
- A message too tall for the pane says "shift+↓/↑ scroll" on its border only while it is selected,
  in place of "hold shift to scroll" on every such message.
- Moving back to a long message you scrolled through keeps your place in it instead of jumping to
  its first line.

### Fixed

- Reading a thread or a forum topic on another device no longer changes the group's unread count.
- The search line in chat search and in "Forward message" stays inside its box; at some terminal
  widths it ran over the right border.

## [1.2.0] - 2026-10-25

### Added

- One-line install for Linux and macOS: sets up mise and tuigram in one go.
- `Shift+H` / `Shift+L` narrow and widen the chat list, up to half the screen; the width is remembered.
- The pickers (chat search, the `?` key list, folders) move with `ctrl+n` / `ctrl+p` and `ctrl+j` / `ctrl+k`
  as well as the arrows, like fzf and Telescope, so your hands stay on the keyboard while you type.
  `PageUp` / `PageDown` move a page at a time, and `ctrl+Home` / `ctrl+End` jump to the first or last result.
- A reply shows what it answers: the original's sender and a line of its text, quoted at the top of
  the bubble.
- `r` on a message replies to it: the message box quotes what you are answering above your text, the
  way the bubble will, `esc` drops the reply and keeps what you typed, and a file attached meanwhile
  goes out as the reply too.
- `f` on a message forwards it: pick a chat and it goes out at once, with its "Forwarded from"
  header, an album whole; you stay in the chat you were reading.
- `d` on a message deletes it: choose for everyone or just for you where Telegram allows it, and
  messages deleted elsewhere disappear from the chat live.
- Messages show their formatting: bold, italic, underline, strikethrough, code, spoilers (dimmed),
  and highlighted mentions and hashtags. Links are underlined and, in a terminal with hyperlinks
  (kitty, ghostty, WezTerm, iTerm2…), clickable.
- Reactions show under a message: up to five, then `+N` for the rest, with your own filled in.
- The chat pane's border says when someone is typing, or recording a voice message, sending a
  photo and so on: "Anna is typing…", "3 people are typing…". It goes back to their last seen once
  they stop.
- The chat pane's border shows the selected message's day and time, so a message still says when it
  was sent after its day's separator has scrolled away.
- A spinner on the chat pane while a chat opens or older messages load.

### Changed

- Editing a message quotes the original above the message box, under an "Editing" heading, instead
  of a label on its border.
- Opening a chat is instant for the 20 at the top of your list, loaded in the background at start,
  and for the last 20 you opened. Each stays in memory as it would look freshly opened, and new,
  edited and deleted messages keep landing in it while it is closed.
- The read/unread receipt on the chat pane's border is gone. Your messages the other side hasn't seen
  yet get a 🙈 bar beside them instead, which shortens as they read and goes once they've read it all.
- Startup shows "Connecting to Telegram…" straight away, and an account that has signed in before
  goes straight to its chats while its session is checked in the background.
- Messages one person sends within five minutes of each other sit closer together, as one group.
- Cached thumbnails and media that haven't been used for a week are deleted at startup, so the cache
  no longer grows forever.
- The link confirmation keeps the address on one line, its host in bold.

## [1.1.0] - 2026-10-10

### Added

- `?` (or `alt+k` while typing) opens a searchable list of everything the focused pane can do, with
  every key bound to it; picking an entry runs it.
- The key hint bar now leads with the keys nobody would guess — edit, copy, search, attach, folders —
  and puts the obvious ones (`j/k`, `enter`, `tab`) last, so a narrow terminal drops those first.
  Opposite pairs share one hint (`j/k Move`, `gg/G Ends`, `h/l Album`), and Shift on a letter is written
  as its capital (`G`, not `shift+g`). Message scrolling is left to the bubble's own "hold shift to
  scroll" border.
- After the machine wakes from sleep, tuigram restarts itself to reconnect and reload your chats;
  `ctrl+r` does the same on demand.
- A check for a newer release at startup (registry.npmjs.org for npm installs, the Homebrew tap's formula
  for brew installs; never on a git checkout). A notice appears above the key hint bar when one is found:
  `alt+u` runs the upgrade and exits so you can restart into it, `alt+shift+u` dismisses it for the rest
  of the session. `tuigram upgrade` runs the same upgrade from the command line. Off with
  `"updateCheck": false` in `config.json`.
- Install from the Homebrew tap: `brew install leonid-shutov/tap/tuigram`. Every release bumps the formula
  right after it lands on npm; prereleases stay off Homebrew.
- `gg` and `G` jump to the ends: the first or last chat in the list, the oldest loaded or newest message
  in a chat. A long list no longer has to be walked with `j` and `k`.
- `J` and `K` (`Shift+j`, `Shift+k`) scroll a message that's too tall for the chat pane, line by line, instead of
  leaving the rest of it permanently hidden. Its border reads "hold shift to scroll" whenever there's
  more to see. A photo or video thumbnail shrinks first, down to a minimum, so a caption below a tall
  one keeps its own lines instead of being squeezed to a single scrollable one on a small screen.
- `Enter` on a message opens its media in the system viewer, and opens the message in the default browser
  when its text is nothing but an `http(s)` link.
- `e` on one of your own text messages reopens it in the message box for editing; `Enter` pushes the new
  text to Telegram, `Esc` cancels and restores whatever you were typing before.
- `Shift+Enter` starts a new line in the message box, and the box grows with it.
- Typing a search query into the chat picker now filters as you paste, not only as you type.
- Keys are handled by `@opentui/keymap`: bindings are declared once, per pane, and a pane's keys are
  live only while that pane has focus. Every binding is matched on the Latin key it sits on, so the
  whole keymap — not just `j` and `k` — works on a Cyrillic layout. `/` now reaches the chat search
  from the messages as well as the chat list.
- A forwarded message shows `↪ Forwarded from <name>` above its content, with the original sender's
  name colored the same way a group's sender names are.
- Chat folders: when your account has Telegram folders, `h` / `l` step between them in the chat list and
  `f` picks one from a searchable list.
- Albums show as one message; `h` / `l` flip through its pictures.
- `ctrl+o` in the message box attaches a file, picked from a netrw-style browser: `j` / `k` to move, `l` or
  `Enter` to open a folder or send the file, `h` or `-` to go up, `/` to filter.
- `y` (or `c`) copies the selected message's text to the clipboard, on terminals that support OSC 52.
- `ctrl+e` opens `config.json` in `$VISUAL` / `$EDITOR` (`vi` by default), pre-filled with the defaults
  if you don't have one yet. Saved changes apply as soon as the editor closes; `proxy` and
  `updateCheck` take effect on the next start.
- Errors show up on screen for a few seconds instead of only in the log; `alt+e` expands one to its
  detail, and dismisses it.
- The message list is split by day: `Today`, `Yesterday`, then the date.
- Unread counts in the chat list.
- The open chat's name and online status / last seen sit on the chat pane's top border.
- Calls render as messages instead of being skipped.
- `proxy` in `config.json`: `socks5://`, `socks4://`, `http(s)://`, or a `t.me/proxy?...` MTProxy link.
- `"hints": false` in `config.json` hides the key hint bar.
- Install with mise: `mise use -g node@26 npm:tuigram`.
- npm installs on Windows are recognized, so the update check and `alt+u` work there.
- Chat search finds chats typed on the wrong keyboard layout: `ghbdtn` matches `привет`, and the other way
  round.
- The 2FA password field accepts paste.

### Changed

- Installed copies sign in without any setup: no more registering an app at my.telegram.org first,
  the first launch goes straight to the QR code. If tuigram ever needs an API key of your own, it asks
  during sign-in — with step-by-step instructions — and carries on, no restart. A key you already set (in
  `credentials.json` or `TUIGRAM_API_ID` / `TUIGRAM_API_HASH`) keeps taking priority.
- A notification from a group now names the sender: the body reads `Timur: pushed the v9 tag` instead of
  just the message. Private chats and channels are unchanged — there the chat name is already the sender.
- Photo and video thumbnails download at up to 800px (was 320px), and are cached on disk under
  `$XDG_CACHE_HOME/tuigram` (default `~/.cache`) together with media opened in the system viewer, which
  used to go to the temp directory.
- The read receipt and status messages moved from the chat pane footer to its bottom border.
- History loads in pages of 50 messages and starts fetching the next one earlier, so holding `k` no
  longer stalls at the top; the chat list's first screen loads 25 chats at once.

### Fixed

- Sending a message scrolls the chat to the very bottom, so the message you just sent is visible even when
  you had scrolled up into history. The cursor moves to it, and the message box keeps its own cursor while
  you keep typing.

## [1.0.0] - 2026-09-12

First public release.

### Added

- Install from npm (`npm install -g tuigram`, Node.js 26.4 or newer) and run with `tuigram`;
  `tuigram logout` revokes the session and deletes it locally.
- QR sign-in in the terminal, with phone number + code and a 2FA password as fallbacks. Credentials are
  your own `api_id`/`api_hash`, asked for once in the TUI or taken from `TUIGRAM_API_ID` /
  `TUIGRAM_API_HASH`, and later launches reuse the stored session.
- Three panes — chat list, messages, message box — with Vim-flavored navigation: `Tab` / `Shift+Tab` to
  cycle, `1` `2` `3` (and `alt+1` `alt+2` `alt+3`, which work while typing) to jump, `j` / `k` to move.
  `о` and `л` are bound alongside `j` and `k`, so navigation keeps working on a Cyrillic layout.
- Live incoming messages, sending plain text, and read-state sync in both directions.
- A read/unread receipt for your own last message, in the chat pane footer.
- Inline photo and video thumbnails — the stripped thumbnail travels inside the message and draws
  instantly, then the 320px version downloads in the background.
- Rich previews for ~18 media types, in the chat list and in the message pane.
- Fuzzy chat search: `ctrl+p` from anywhere, including mid-message, or `/` from the chat list.
- Desktop notifications for chats you are not looking at; muted chats stay quiet.
- Per-sender name colors in groups, and a stable per-chat emoji glyph.
- Endless upward history paging.
- 15 themes that paint their own background, so they look the same on any terminal — `daylight` is the
  light one, `ascii-terminal` draws its borders out of `+`, `-` and `|`.
- Optional `$XDG_CONFIG_HOME/tuigram/config.json` with `theme`, `imageProtocol` (`auto`, `kitty`, `sixel`,
  `blocks`, `off`) and `dialogEmoji`. Unknown keys are ignored, and a file that fails to parse falls back
  to the defaults.

Supersedes the `1.0.0-alpha.*` series, which is not itemized here.

[unreleased]: https://github.com/leonid-shutov/tuigram/compare/v1.12.0...HEAD
[1.12.0]: https://github.com/leonid-shutov/tuigram/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/leonid-shutov/tuigram/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/leonid-shutov/tuigram/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/leonid-shutov/tuigram/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/leonid-shutov/tuigram/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/leonid-shutov/tuigram/compare/v1.6.1...v1.7.0
[1.6.1]: https://github.com/leonid-shutov/tuigram/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/leonid-shutov/tuigram/compare/v1.5.1...v1.6.0
[1.5.1]: https://github.com/leonid-shutov/tuigram/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/leonid-shutov/tuigram/compare/v1.4.1...v1.5.0
[1.4.1]: https://github.com/leonid-shutov/tuigram/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/leonid-shutov/tuigram/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/leonid-shutov/tuigram/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/leonid-shutov/tuigram/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/leonid-shutov/tuigram/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/leonid-shutov/tuigram/releases/tag/v1.0.0
