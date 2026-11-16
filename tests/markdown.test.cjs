const { test } = require('node:test');
const assert = require('node:assert/strict');
const { encode } = require('html-entities');
const { loadModule } = require('./helpers.cjs');

const sanitize = loadModule('src/lib/content/sanitize.ts');
const markdown = loadModule('src/lib/content/markdown.ts', {
  './sanitize': sanitize,
  '@/src/utils': { generatePostUrl: (post) => `https://example.com/blog/${post.slug}` },
  '@/src/utils/url': { getSiteUrl: () => 'https://example.com/blog' },
});

const post = (content, extra = {}) => ({
  title: 'A "quoted" title', slug: 'a-post', summary: 'Short summary.', content: encode(content),
  author: { name: 'Olivia' }, category: { name: 'Careers' }, tags: [{ name: 'Interviews' }],
  reading_time: 3, created_at: new Date('2026-01-02T00:00:00Z'), updated_at: new Date('2026-01-03T00:00:00Z'),
  ...extra,
});

test('articles get front matter with escaped strings and canonical URL', () => {
  const md = markdown.postToMarkdown(post('<p>Body</p>'));
  assert.match(md, /^---\ntitle: "A \\"quoted\\" title"\n/);
  assert.match(md, /url: "https:\/\/example\.com\/blog\/a-post"/);
  assert.match(md, /tags: \["Interviews"\]/);
  assert.match(md, /\n# A "quoted" title\n\n> Short summary\.\n\nBody\n$/);
});

test('summary is not repeated when the body opens with it', () => {
  const md = markdown.postToMarkdown(post('<p>Short summary.</p><p>More.</p>'));
  assert.equal(md.match(/Short summary\./g).length, 2); // front matter + body only
});

test('code, callouts, lists and tables convert to clean Markdown', () => {
  const md = markdown.postToMarkdown(post(
    '<pre language="ts"><code class="language-ts">const a = 1;</code></pre>' +
    '<blockquote variant="warning"><p>Careful</p></blockquote>' +
    '<ul><li><p>One</p></li><li><p>Two</p></li></ul>' +
    '<ol><li><p>First</p></li><li><p>Second</p></li></ol>' +
    '<table><tr><th>A</th><th>B</th></tr><tr><td>1 | 2</td><td>3</td></tr></table>'
  ));
  assert.match(md, /```ts\nconst a = 1;\n```/);
  assert.match(md, /> \*\*Warning:\*\* Careful/);
  assert.match(md, /- One\n- Two/);
  assert.match(md, /1\. First\n2\. Second/);
  assert.match(md, /\| A \| B \|\n\| --- \| --- \|\n\| 1 \\| 2 \| 3 \|/);
});

test('embeds become links and relative URLs become absolute', () => {
  const linked = new Map([['p2', { title: 'Next read', url: 'https://example.com/blog/next' }]]);
  const md = markdown.postToMarkdown(post(
    '<div data-type="penstack-youtube-embed" videoid="abc" title="Demo"></div>' +
    '<div data-type="penstack-twitter-embed" tweetid="42" username="jack"></div>' +
    '<div data-type="post-card" postids="p2,missing"></div>' +
    '<p><a href="/blog/careers/x">rel</a> <img src="/blog/api/og?x=1" alt="cover"></p>'
  ), linked);
  assert.match(md, /\[Video: Demo\]\(https:\/\/www\.youtube\.com\/watch\?v=abc\)/);
  assert.match(md, /\[Post on X by @jack\]\(https:\/\/x\.com\/jack\/status\/42\)/);
  assert.match(md, /- \[Next read\]\(https:\/\/example\.com\/blog\/next\.md\)/);
  assert.doesNotMatch(md, /missing/);
  assert.match(md, /\[rel\]\(https:\/\/example\.com\/blog\/careers\/x\)/);
  assert.match(md, /!\[cover\]\(https:\/\/example\.com\/blog\/api\/og\?x=1\)/);
});

test('rendered pages keep main content and drop chrome', () => {
  const md = markdown.htmlPageToMarkdown(
    '<html><head><title>Contact &amp; help</title></head><body><nav>Menu</nav><main><h1>Contact</h1>' +
    '<script>x()</script><form><input></form><p>Write to us.</p></main></body></html>',
    'https://example.com/blog/contact'
  );
  assert.match(md, /title: "Contact & help"/);
  assert.match(md, /# Contact\n\nWrite to us\./);
  assert.doesNotMatch(md, /Menu|x\(\)|input/);
});
