const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');

const { publishedAtFor } = loadModule('src/lib/content/post-update.ts');
const now = new Date('2026-12-16T10:00:00Z');

test('the publish date is set when a post goes live', () => {
  assert.equal(publishedAtFor('draft', 'published', now), now);
  assert.equal(publishedAtFor('deleted', 'published', now), now);
  assert.equal(publishedAtFor(null, 'published', now), now);
});

test('editing a published post keeps its publish date', () => {
  // No status sent (an autosave), or the same status again.
  assert.equal(publishedAtFor('published', undefined, now), undefined);
  assert.equal(publishedAtFor('published', 'published', now), undefined);
});

test('unpublishing clears the date; draft changes leave it alone', () => {
  assert.equal(publishedAtFor('published', 'draft', now), null);
  assert.equal(publishedAtFor('published', 'deleted', now), null);
  assert.equal(publishedAtFor('draft', 'deleted', now), undefined);
  assert.equal(publishedAtFor('draft', undefined, now), undefined);
});

test('scheduled posts go out dated for when they were scheduled', async () => {
  const scheduledAt = new Date('2026-12-16T09:00:00Z');
  const updates = [];
  const chain = (result) => ({ from: () => chain(result), where: async () => result });
  const { publishDuePosts } = loadModule('src/lib/queries/scheduled-posts.ts', {
    '@/src/db': {
      db: {
        select: () => chain([{ id: 1, post_id: 'p1', scheduled_at: scheduledAt }]),
        update: () => ({ set: (values) => ({ where: async () => updates.push(values) }) }),
      },
    },
    '@/src/db/schemas': { posts: {} },
    'drizzle-orm': { and: () => 0, eq: () => 0, isNotNull: () => 0, lte: () => 0 },
  });
  assert.deepEqual([...(await publishDuePosts(now))], ['p1']);
  assert.equal(updates[0].status, 'published');
  assert.equal(updates[0].published_at, scheduledAt);
  assert.equal(updates[0].scheduled_at, null);
});
