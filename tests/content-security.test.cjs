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
