const { test } = require('node:test');
const assert = require('node:assert/strict');
const slugify = require('slugify');
const { loadModule } = require('./helpers.cjs');

const utils = {
  generateSlug: (text) => (text ? slugify(text, { lower: true, strict: true, remove: /[*+~.()'"!:@]/g }) : ''),
};
const icon = () => null;
const iconModule = new Proxy({}, { get: () => icon });

const { filterBlocks, EDITOR_BLOCKS } = loadModule('src/lib/editor/blocks.ts', {
  'lucide-react': iconModule,
  'react-icons/fa6': iconModule,
});
const { parseYouTubeId, parseTweetUrl } = loadModule('src/lib/editor/embeds.ts');
const { normalizeLinkHref } = loadModule('src/lib/editor/links.ts');
const { slugFollowsTitle, cleanSlug } = loadModule('src/lib/editor/slug.ts', { '@/src/utils': utils });
const { getPostUpdate } = loadModule('src/lib/content/post-update.ts');
const { isAuthorizedCronRequest } = loadModule('src/lib/cron/auth.ts');

test('slash menu ranks title matches first and finds blocks by keyword', () => {
  assert.equal(filterBlocks('').length, EDITOR_BLOCKS.length);
  assert.equal(filterBlocks('head')[0].id, 'heading-2');
  assert.deepEqual([...filterBlocks('h3').map((block) => block.id)], ['heading-3']);
  assert.ok(filterBlocks('photo').some((block) => block.id === 'media'));
  assert.ok(filterBlocks('twitter').some((block) => block.id === 'tweet'));
  assert.equal(filterBlocks('zzzz').length, 0);
  // Every block has a unique id, so menus can key on it.
  assert.equal(new Set(EDITOR_BLOCKS.map((block) => block.id)).size, EDITOR_BLOCKS.length);
});

test('YouTube links of every common shape give the video id', () => {
  for (const url of [
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42',
    'youtu.be/dQw4w9WgXcQ',
    'https://m.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    'dQw4w9WgXcQ',
  ]) {
    assert.equal(parseYouTubeId(url), 'dQw4w9WgXcQ', url);
  }
  assert.equal(parseYouTubeId('https://evil.example/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(parseYouTubeId('https://youtube.com/watch?v=short'), null);
});

test('posts on X or Twitter give their id and author', () => {
  assert.deepEqual({ ...parseTweetUrl('https://x.com/jack/status/20?s=1') }, { username: 'jack', tweetId: '20' });
  assert.deepEqual({ ...parseTweetUrl('twitter.com/a_b/statuses/123') }, { username: 'a_b', tweetId: '123' });
  assert.equal(parseTweetUrl('https://x.com/jack'), null);
  assert.equal(parseTweetUrl('https://notx.com/jack/status/1'), null);
});

test('links get a scheme when missing and unsafe schemes are refused', () => {
  assert.equal(normalizeLinkHref('example.com/page'), 'https://example.com/page');
  assert.equal(normalizeLinkHref('https://example.com'), 'https://example.com/');
  assert.equal(normalizeLinkHref('/about'), '/about');
  assert.equal(normalizeLinkHref('#intro'), '#intro');
  assert.equal(normalizeLinkHref('mailto:hi@example.com'), 'mailto:hi@example.com');
  assert.equal(normalizeLinkHref('hi@example.com'), 'mailto:hi@example.com');
  assert.equal(normalizeLinkHref('javascript:alert(1)'), null);
  assert.equal(normalizeLinkHref(' JavaScript:alert(1)'), null);
  assert.equal(normalizeLinkHref('data:text/html,hi'), null);
  assert.equal(normalizeLinkHref('//evil.example'), 'https://evil.example/');
  assert.equal(normalizeLinkHref('not a link'), null);
  assert.equal(normalizeLinkHref('   '), null);
});

test('the URL follows the title only until it is published or set by hand', () => {
  assert.equal(slugFollowsTitle({ status: 'draft', slug: 'untitled-1234567890', title: '' }), true);
  assert.equal(slugFollowsTitle({ status: 'draft', slug: 'my-post', title: 'My post' }), true);
  assert.equal(slugFollowsTitle({ status: 'draft', slug: 'custom-url', title: 'My post' }), false);
  assert.equal(slugFollowsTitle({ status: 'published', slug: 'my-post', title: 'My post' }), false);
  assert.equal(cleanSlug('  Hello, World!  '), 'hello-world');
  assert.equal(cleanSlug('---'), '');
});

test('post updates validate the URL and need publish rights to schedule', () => {
  const author = { permissions: ['posts:create', 'posts:edit'], currentStatus: 'draft' };
  const editor = { permissions: ['posts:create', 'posts:edit', 'posts:publish'], currentStatus: 'draft' };

  assert.match(getPostUpdate({ slug: '  ' }, editor).error, /can't be empty/);
  assert.match(getPostUpdate({ slug: 'has space' }, editor).error, /letters, numbers/);
  assert.equal(getPostUpdate({ slug: ' fine-slug ' }, editor).update.slug, 'fine-slug');

  assert.match(getPostUpdate({ scheduled_at: '2030-01-01T09:00:00Z' }, author).error, /permission to schedule/);
  assert.match(getPostUpdate({ scheduled_at: 'whenever' }, editor).error, /Invalid schedule/);
  assert.ok('update' in getPostUpdate({ scheduled_at: '2030-01-01T09:00:00Z' }, editor));
  // Clearing a schedule is always allowed.
  assert.ok('update' in getPostUpdate({ scheduled_at: null }, author));
});

test('cron endpoints need the exact secret, and nothing works without one', () => {
  assert.equal(isAuthorizedCronRequest('Bearer s3cret', 's3cret'), true);
  assert.equal(isAuthorizedCronRequest('Bearer s3cre', 's3cret'), false);
  assert.equal(isAuthorizedCronRequest('s3cret', 's3cret'), false);
  assert.equal(isAuthorizedCronRequest(null, 's3cret'), false);
  assert.equal(isAuthorizedCronRequest('Bearer ', ''), false);
  assert.equal(isAuthorizedCronRequest('Bearer undefined', undefined), false);
});

test('a clashing URL from the title gets the next free number', () => {
  const { pickAvailableSlug } = loadModule('src/lib/editor/slug.ts', { '@/src/utils': utils });
  assert.equal(pickAvailableSlug('post', []), 'post');
  assert.equal(pickAvailableSlug('post', ['post', 'post-2', 'post-4']), 'post-3');
  assert.equal(slugFollowsTitle({ status: 'draft', slug: 'my-post-3', title: 'My post' }), true);
  assert.equal(slugFollowsTitle({ status: 'draft', slug: 'my-post-x', title: 'My post' }), false);
});
