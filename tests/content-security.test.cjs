const { test } = require('node:test');
const assert = require('node:assert/strict');
const { encode } = require('html-entities');
const { loadModule } = require('./helpers.cjs');

const { decodePostHtml, sanitizeStoredPostHtml } = loadModule('src/lib/content/sanitize.ts');

test('post HTML loses scripts, event handlers and javascript: links', () => {
  const html = decodePostHtml(encode(
    '<p onclick="steal()">Hi</p><script>alert(1)</script>' +
    '<a href="javascript:alert(1)">x</a><img src="x" onerror="alert(1)">' +
    '<iframe src="https://evil.example"></iframe>'
  ));
  assert.doesNotMatch(html, /script|onclick|onerror|javascript:|iframe/i);
  assert.match(html, /<p>Hi<\/p>/);
});

test('post HTML keeps editor blocks and their attributes', () => {
  const source =
    '<h2 id="intro">Intro</h2>' +
    '<blockquote variant="info" data-variant="info"><p>Note</p></blockquote>' +
    '<div data-type="post-card" postids="abc" customtitle="Read next"></div>' +
    '<div data-type="penstack-youtube-embed" videoid="xyz" title="Demo"></div>' +
    '<pre language="ts"><code class="language-ts">const a = 1;</code></pre>' +
    '<p style="text-align: center">Centered</p>';
  const html = decodePostHtml(encode(source));
  for (const fragment of ['id="intro"', 'variant="info"', 'postids="abc"', 'videoid="xyz"',
    'language="ts"', 'class="language-ts"', 'text-align:center']) {
    assert.ok(html.includes(fragment), `expected ${fragment} in ${html}`);
  }
});

test('new-tab links are forced to noopener', () => {
  const html = decodePostHtml('<a href="https://a.example" target="_blank" rel="opener">a</a>');
  assert.match(html, /rel="noopener noreferrer"/);
});

test('saved content stays encoded for the editor', () => {
  const stored = sanitizeStoredPostHtml(encode('<p>Safe</p><script>x</script>'));
  assert.equal(stored, encode('<p>Safe</p>'));
});

test('search helpers escape LIKE wildcards in user input', () => {
  const calls = [];
  const sql = (strings, ...values) => { calls.push(values); return { strings, values }; };
  const search = loadModule('src/db/helpers/search.ts', {
    'drizzle-orm': { sql, or: (...a) => a },
    '../schemas': { categories: {}, posts: {} },
  });
  search.containsText('col', ' 100%_Off ');
  assert.equal(calls[0][1], String.raw`%100\%\_off%`);
});

function loadVisibility(session, post) {
  return loadModule('src/lib/queries/post-by-path.ts', {
    '@/src/lib/auth/next-auth': { getSession: async () => session },
    '@/src/lib/queries/post': { getPostBySlug: async () => post },
    '@/src/utils': { generatePostUrl: () => 'https://example.com/blog/careers/a' },
  });
}

test('drafts and private posts are hidden from anonymous visitors', async () => {
  for (const post of [
    { status: 'draft', visibility: 'public', author_id: 'a1' },
    { status: 'published', visibility: 'private', author_id: 'a1' },
  ]) {
    const { canViewPost, isPubliclyVisible } = loadVisibility(null, post);
    assert.equal(isPubliclyVisible(post), false);
    assert.equal(await canViewPost(post), false);
  }
});

test('drafts are visible to their author and to dashboard users only', async () => {
  const draft = { status: 'draft', visibility: 'public', author_id: 'a1' };
  const asUser = (user) => loadVisibility({ user }, draft).canViewPost(draft);
  assert.equal(await asUser({ id: 'a1', permissions: [] }), true);
  assert.equal(await asUser({ id: 'x', permissions: ['dashboard:access'] }), true);
  assert.equal(await asUser({ id: 'x', permissions: ['posts:read'] }), false);
});

test('deleted posts never resolve, published ones do', async () => {
  const path = ['careers', 'a'];
  assert.equal(await loadVisibility(null, { status: 'deleted' }).findPostByPath(path), null);
  const live = { status: 'published', slug: 'a' };
  assert.equal(await loadVisibility(null, live).findPostByPath(path), live);
});

test('unsubscribe links are signed per address and cannot be forged', () => {
  process.env.NEXTAUTH_SECRET ||= 'test-secret';
  const mod = loadModule('src/lib/newsletter/unsubscribe.ts', {
    '@/src/utils/url': { getSiteUrl: () => 'https://example.com/blog' },
  });
  const token = mod.createUnsubscribeToken('Ada@Example.com');
  assert.equal(mod.verifyUnsubscribeToken('ada@example.com', token), true);
  assert.equal(mod.verifyUnsubscribeToken('eve@example.com', token), false);
  assert.equal(mod.verifyUnsubscribeToken('ada@example.com', token.slice(0, -1) + 'x'), false);
  assert.equal(mod.verifyUnsubscribeToken('ada@example.com', ''), false);
  const headers = mod.getUnsubscribeHeaders('ada@example.com');
  assert.match(headers['List-Unsubscribe'], /^<https:\/\/example\.com\/blog\/api\/newsletters\/unsubscribe\?email=ada%40example\.com&token=/);
  assert.equal(headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
});
