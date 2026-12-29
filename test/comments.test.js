'use strict';

const assert = require('node:assert');
const { describe, it, beforeEach, afterEach } = require('node:test');
const { createTelegram } = require('./telegram.js');
const { boot } = require('./app.js');

let telegram;
let app;

afterEach(async () => {
  // A crash midway exits on its own, with 1.
  assert.strictEqual(await app.stop(), 0);
  assert.deepStrictEqual(telegram.unanswered, []);
});

describe('comments on a post', () => {
  let tech;
  let ann;
  let group;
  let root;
  let lastComment;

  beforeEach(async () => {
    telegram = await createTelegram({ premium: true });
    ann = await telegram.user({ firstName: 'Ann' });
    tech = await telegram.channel({ title: 'Tech News' });
    group = await telegram.group({ title: 'Tech Chat' });
    telegram.post(tech, 'older post');
    telegram.post(tech, 'new release out');
    root = telegram.discuss(tech, group);
    const first = telegram.comment(group, root, ann, 'finally!');
    lastComment = telegram.comment(group, root, ann, 'me too', first);
    telegram.post(tech, 'patch notes');
    telegram.read(tech);
    app = await boot({ telegram, height: 40 });
    await app.openFirstChat({ selected: 'patch notes' });
  });

  const openComments = async () => {
    app.press('k');
    await app.waitForFocused('new release out');
    app.press('t');
    await app.waitForFocused('finally!');
  };

  it('opens them under the post, at the first unread one, and marks them read', async () => {
    await openComments();

    const frame = await app.frame();
    assert.match(frame, /💬 Comments · Tech News/);
    assert.match(frame, /new release out[\s\S]*2 new[\s\S]*finally![\s\S]*▎finally![\s\S]*me too/);
    // Every comment answers the post, so only an answer to another comment quotes what it answers.
    assert.doesNotMatch(frame, /▎new release out/);
    // The title names the channel the post is from, so the post itself doesn't.
    assert.doesNotMatch(frame, /Forwarded from|─ Tech News ─/);
    await app.waitFor(() => telegram.threadReads.length > 0);
    assert.deepStrictEqual(telegram.threadReads, [{ rootId: root, upTo: lastComment }]);
  });

  it('searches the comments, and shows the one picked among them', async () => {
    await openComments();

    app.press('/');
    await app.waitForText('Search messages…');
    await app.type('too');
    await app.waitForText('Found: 1');
    app.press('RETURN');
    // The answer's bubble quotes the comment it answers, above its own text.
    await app.waitForFocused('▎Ann\n▎finally!\nme too');
    app.press('ESCAPE');

    await app.waitForFocused('new release out');
  });

  it('opens nothing on a post without comments', async () => {
    app.press('t');
    app.press('k');

    await app.waitForFocused('new release out');
    assert.doesNotMatch(await app.frame(), /Comments ·/);
    assert.ok(!telegram.calls.includes('messages.getDiscussionMessage'));
  });

  it('shows a comment as it comes, in a group the account is not in, and leaves the list alone', async () => {
    await openComments();

    telegram.commentRemotely(group, root, ann, 'late to the party');

    const frame = await app.waitForFrame((shown) => shown.includes('│ late to the party '));
    assert.doesNotMatch(frame, /Tech Chat/);
  });

  it('shows the post with its new count back from the comments', async () => {
    assert.match(await app.frame(), /╰─ 💬 2 ─/);
    await openComments();
    telegram.commentRemotely(group, root, ann, 'late to the party');
    await app.waitForText('late to the party');

    app.press('ESCAPE');

    await app.waitForFocused('new release out');
    await app.waitForFrame((frame) => frame.includes('╰─ 💬 3 ─'));
  });

  it('goes back to the post with Esc, then closes the channel', async () => {
    await openComments();

    app.press('ESCAPE');
    await app.waitForFocused('new release out');
    assert.match(await app.frame(), /older post/);
    assert.doesNotMatch(await app.frame(), /Comments ·/);

    app.press('ESCAPE');
    await app.waitForText('No chat open');
  });

  it('goes back to News when opened from there', async () => {
    app.press('n');
    await app.waitForFocused('patch notes');
    await openComments();

    app.press('ESCAPE');

    await app.waitForFocused('new release out');
    assert.match(await app.frame(), /📰 News/);
  });
});

describe('a post whose comments are gone', () => {
  it('says the comments could not be loaded, and stays on the post', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    telegram.post(tech, 'orphaned post', { comments: 3 });
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'orphaned post' });

    app.press('t');

    await app.waitForText('Could not load the comments.');
    assert.strictEqual(await app.focused(), 'orphaned post');
  });
});

describe('writing comments', () => {
  let group;

  beforeEach(async () => {
    telegram = await createTelegram();
    const ann = await telegram.user({ firstName: 'Ann' });
    const tech = await telegram.channel({ title: 'Tech News' });
    group = await telegram.group({ title: 'Tech Chat' });
    telegram.post(tech, 'first post');
    telegram.discuss(tech, group);
    telegram.post(tech, 'second post');
    const root = telegram.discuss(tech, group);
    telegram.comment(group, root, ann, 'finally!');
    telegram.read(tech);
    app = await boot({ telegram, height: 40 });
    await app.openFirstChat({ selected: 'second post' });
    app.press('t');
    await app.waitForFocused('finally!');
  });

  const comment = async (text) => {
    app.press('3');
    await app.type(text);
    app.press('RETURN');
    await app.waitFor(() => telegram.history(group).at(-1).text === text);
  };

  it('sends a comment as an answer to the post, and leaves the group out of the chat list', async () => {
    await comment('nice');

    assert.strictEqual(telegram.history(group).at(-1).replyTo, 'second post');
    const frame = await app.waitForFrame((shown) => shown.includes('│ nice '));
    assert.doesNotMatch(frame, /▎second post/);
    assert.doesNotMatch(frame, /Tech Chat/);
  });

  it('answers a comment with r, quoting it', async () => {
    app.press('r');
    await app.type('agreed');
    app.press('RETURN');

    await app.waitFor(() => telegram.history(group).at(-1).text === 'agreed');
    assert.strictEqual(telegram.history(group).at(-1).replyTo, 'finally!');
    await app.waitForFrame((frame) => /▎finally![\s\S]*agreed/.test(frame));
  });

  it('does not reply to the post itself: every comment answers it', async () => {
    app.press('k');
    await app.waitForFocused('second post');
    app.press('r');

    assert.strictEqual(await app.focused(), 'second post');
    assert.doesNotMatch(await app.frame(), /▎second post/);
  });

  it('keeps the draft of each thread to itself', async () => {
    app.press('3');
    await app.type('half a thought');
    // Waited out in between: two escapes sent back to back read as one alt+escape.
    app.press('ESCAPE');
    await app.waitForFocused('finally!');
    app.press('ESCAPE');
    await app.waitForFocused('second post');

    app.press('k');
    await app.waitForFocused('first post');
    app.press('t');
    await app.waitForFrame((frame) => frame.includes('Comments ·'));
    assert.ok(!(await app.frame()).includes('half a thought'));

    app.press('ESCAPE');
    await app.waitForFrame((frame) => !frame.includes('Comments ·'));
    app.press('j');
    await app.waitForFocused('second post');
    app.press('t');
    await app.waitForText('half a thought');
  });

  it('edits your own comment in a group you have not joined', async () => {
    await comment('nice!');
    app.press('ESCAPE');
    await app.waitForFocused('nice!');

    app.press('e');
    await app.waitForText('Editing');
    app.press('BACKSPACE');
    app.press('RETURN');

    await app.waitFor(() => telegram.history(group).at(-1).text === 'nice');
    await app.waitForFrame((frame) => frame.includes('│ nice ') && !frame.includes('nice!'));
  });

  it('deletes your own comment in a group you have not joined', async () => {
    await comment('oops');
    app.press('ESCAPE');
    await app.waitForFocused('oops');

    app.press('d');
    await app.waitForText('Delete for everyone');
    app.press('RETURN');

    await app.waitFor(() => telegram.deleted(group).length > 0);
    assert.deepStrictEqual(telegram.deleted(group), [{ text: 'oops', forEveryone: true }]);
    await app.waitForFrame((frame) => !frame.includes('oops'));
    assert.strictEqual(await app.focused(), 'finally!');
  });
});

describe('a discussion group only its members write in', () => {
  it('says so, and sends nothing', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    const group = await telegram.group({ title: 'Tech Chat', joinToSend: true });
    telegram.post(tech, 'members only');
    telegram.discuss(tech, group);
    telegram.read(tech);
    app = await boot({ telegram });
    await app.openFirstChat({ selected: 'members only' });
    app.press('t');
    await app.waitForFrame((frame) => frame.includes('Comments ·'));

    app.press('3');
    await app.type('hello?');
    app.press('RETURN');

    await app.waitForText('Only members of the');
    assert.strictEqual(telegram.history(group).at(-1).text, 'members only');
  });
});

describe('a discussion group the account is in', () => {
  it('shows a comment written in the thread in the group as well', async () => {
    telegram = await createTelegram();
    const tech = await telegram.channel({ title: 'Tech News' });
    const group = await telegram.group({ title: 'Tech Chat', joined: true });
    telegram.post(tech, 'release out');
    telegram.discuss(tech, group);
    telegram.post(tech, 'later post');
    telegram.read(tech);
    telegram.read(group);
    app = await boot({ telegram, height: 40 });
    await app.openFirstChat({ selected: 'later post' });
    app.press('k');
    await app.waitForFocused('release out');
    app.press('t');
    await app.waitForFrame((frame) => frame.includes('Comments ·'));
    app.press('3');
    await app.type('hello');
    app.press('RETURN');
    await app.waitFor(() => telegram.history(group).at(-1).text === 'hello');

    app.press('ESCAPE');
    await app.waitForFocused('hello');
    app.press('ESCAPE');
    await app.waitForFocused('release out');
    app.press('ESCAPE');
    await app.waitForText('No chat open');
    // The comment moved the group to the top of the list.
    app.press('k');
    app.press('RETURN');

    await app.waitForFrame((frame) => frame.includes('Forwarded from') && frame.includes('│ hello '));
  });
});
