import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const serviceWorker = readFileSync(new URL('../public/daily-verse-sw.js', import.meta.url), 'utf8');

test('a background push displays the verse and tapping it opens ReadBible', async () => {
  const handlers = new Map();
  const notifications = [];
  const opened = [];
  runInNewContext(serviceWorker, {
    URL,
    self: {
      addEventListener: (type, handler) => handlers.set(type, handler),
      registration: { showNotification: async (title, options) => notifications.push({ title, ...options }) },
      location: { origin: 'https://readbible.example' },
      clients: {
        matchAll: async () => [],
        openWindow: async url => opened.push(url),
      },
    },
  });

  let backgroundWork;
  const waitUntil = promise => { backgroundWork = promise; };
  const verse = { title: 'Daily Verse · Psalm 119:105', body: 'Your word is a lamp for my feet.', date: '2027-01-02' };
  handlers.get('push')({ data: { json: () => verse }, waitUntil });
  await backgroundWork;
  assert.deepEqual(notifications[0], {
    title: verse.title,
    body: verse.body,
    icon: '/favicon.png',
    tag: 'readbible-daily-verse-2027-01-02',
  });

  let closed = false;
  handlers.get('notificationclick')({ notification: { close: () => { closed = true; } }, waitUntil });
  await backgroundWork;
  assert.equal(closed, true);
  assert.deepEqual(opened, ['https://readbible.example/']);
});
