'use strict';

// The GIF's scene: what the family does (`play`) and what the recorder does (SETUP, SCENE).
// demo/record.js plays the keys in a real kitty; test/demo.test.js plays the same keys in the test
// world, so a change to the app's keys or the fake breaks the test and not the next recording.
//
// The Family chat's news happens live: its last five lines are held back. On the first cue, Sis,
// Mom and Dad send the first three, a moment apart; the recorder types the account's one; and on
// the second, as it sends that, Dad types for a moment and answers with the last.

const fixtures = require('./fixtures.js');

const CHAT = 'Family';
const family = fixtures.chats.find((chat) => chat.title === CHAT);
const held = family.lines.slice(-5);
const news = held.slice(0, 3);
const [[, typed], [answerFrom, answer]] = held.slice(3);

/** The lines left out of the account, by chat. */
const withhold = { [CHAT]: held.length };

const NEWS_GAP = 1200;
const TYPES_AFTER = 700;
const ANSWERS_AFTER = 2400;

// A step: `wait` ms, a kitty key name to press, text to type (`speed` ms a key), a `cue` for the
// family's next beat, or `dismiss` to clear the notifications. `shows` is what the screen has once
// the step is done: the test waits for each, the recorder checks the last before it keeps the film.
// Off camera: Hanna's chat is open when filming starts.
const SETUP = [
  { key: 'j' },
  { wait: 400 },
  { key: 'enter', shows: 'it kept coming back to the glass' },
  { wait: 2500 },
];
// On camera.
const SCENE = [
  { wait: 2500 }, // Hanna's aquarium photo
  { cue: true, shows: news.at(-1)[1] }, // Sis, Mom and Dad, a notification each; Family jumps up the list
  { wait: 4200 },
  { key: 'ctrl+p' }, // over to Family
  { wait: 500 },
  { type: 'fam', speed: 160 },
  { wait: 600 },
  { key: 'enter', dismiss: true, shows: news[0][1] }, // Sis passed her driving test; the notifications are read
  { wait: 3000 },
  { key: '3' }, // the message box
  { wait: 400 },
  { type: typed },
  { wait: 500 },
  { key: 'enter', cue: true, shows: answer }, // Dad types, and answers
  { wait: 5000 },
];

/**
 * The family, on the account demo/account.js built with `withhold`. Resolves to `next`, which plays
 * the next beat: the news on the first cue, Dad's answer on the second. `pace` scales every delay:
 * the test plays fast.
 * @param {{ telegram: any, people: Map<string, number>, chats: Map<string, number>, pace?: number }} account
 */
const play = ({ telegram, people, chats, pace = 1 }) => {
  const chatId = chats.get(CHAT);
  const later = (ms, action) => setTimeout(action, ms * pace).unref();
  const say = (from, text) => telegram.receive(chatId, text, { from: people.get(from) });
  const beats = [
    () => news.forEach(([from, text], index) => later(index * NEWS_GAP, () => say(from, text))),
    () => {
      later(TYPES_AFTER, () => telegram.typing(chatId, { from: people.get(answerFrom) }));
      later(ANSWERS_AFTER, () => say(answerFrom, answer));
    },
  ];
  return () => beats.shift()?.();
};

module.exports = { CHAT, withhold, play, SETUP, SCENE };
