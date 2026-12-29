# ADR 0003: The Telegram backend is a tree of its own, in the same process

## Status

Accepted.

## Context

Something other than the TUI should be able to use the account: first of all a command-line tool that
agents search chats, channels and comments with. What it needs of tuigram is the Telegram part: the
session, signing in, and the calls to Telegram. That part was two layers of `src/`, `3-auth` and
`4-messenger`, and any file of theirs could reach the screens, the crash report or the stores by
name. `4-messenger` hardly did; `3-auth` was tangled with the screens it asks on and with leaving the
app.

## Options considered

- **A host process per account, with the TUI and the CLI as its clients over a socket.** One
  connection and one session file however many programs run, and a place for a policy on what an agent
  may send. It brings a protocol with versions, starting, finding, upgrading and stopping the host on
  three systems, pictures and files over a socket, and catching up after a lost connection: more code
  than the whole Telegram part has, and nothing in it for someone who only runs tuigram. Not now: it
  can be put in front of this backend when something needs it.
- **A package, in a repository of its own.** Every change to the model would be two releases, before
  there is a second program to say what the package should look like. Not now.
- **Leave it in `src/`, and agree not to reach across.** Nothing would notice when someone does.
- **A second tree in this repository, loaded by a second `loadTree`.** **Chosen.**

## Decision

1. The Telegram part lives in `backend/`. `createBackend({ world, config, console })` loads
   `backend/src/` into a sandbox of its own and resolves to `{ account, messenger }`. The frontend's
   globals don't exist there, so reaching for one fails in eslint, in tsc and at run time.
2. The backend has no screens, no texts for people and no say in when the program ends. Signing in
   takes `prompts`, functions that ask; a failure is rejected with, and the frontend decides what it
   means.
3. What crosses the border is typed in `backend/types/backend.ts` and `backend/types/domain.ts`: plain
   data, never an mtcute object, so that a socket could be put there without changing either side.
4. A few small helpers (`Result`, `Cache.write`, `Link.safe`, `Folder.ALL`) are in both trees. Sharing
   them would take a third one.
5. Two trees have two copies of any constant object, so things are told apart by id across the border,
   never with `===`.

## Consequences

- tuigram works as it did: one process, one session, the same files on disk.
- `src/4-messenger` is one line, and every layer above still says `messenger.getPage`.
- The app key can change while signing in, after everything in the backend has loaded. Backend files
  read the client when called, never while loading, and listen through the dispatcher, which moves to
  the new client.
- The model still has things in it only a chat window needs (`thumb`, an album folded into one
  message). An archive will want its own reading of mtcute's messages next to this one.
- `npm` in the backend's sandbox still loads every ESM dependency of tuigram's `package.json`, opentui
  too. A program without a screen will need the backend to have a `package.json` of its own.
