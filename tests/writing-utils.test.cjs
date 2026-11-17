const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');
const urls = loadModule('src/utils/url.ts');
const utils = loadModule('src/utils/index.ts', {
  './url': urls,
  './permalink': loadModule('src/utils/permalink.ts'),
});

test('query parameters retain nesting, arrays, false and zero', () => {
  assert.equal(utils.objectToQueryParams({
    q: 'pen & paper', filters: { active: false, page: 0, tags: ['ink', 'a/b'] },
    missing: null, absent: undefined, empty: [], nestedEmpty: {},
  }), 'q=pen%20%26%20paper&filters%5Bactive%5D=false&filters%5Bpage%5D=0&filters%5Btags%5D[]=ink&filters%5Btags%5D[]=a%2Fb');
  assert.equal(utils.objectToQueryParams({ q: 'draft' }, 'search'), 'search%5Bq%5D=draft');
});

test('reading time counts actual words, including empty drafts', () => {
  assert.equal(utils.calculateReadingTime(' \n\t'), 0);
  assert.equal(utils.calculateReadingTime('  A short draft  '), 1);
  assert.equal(utils.calculateReadingTime(Array(238).fill('word').join(' ')), 1);
  assert.equal(utils.calculateReadingTime(Array(239).fill('word').join(' ')), 2);
});

test('byte labels handle large files, fractions and invalid sizes', () => {
  for (const size of [0, -1, NaN, Infinity]) assert.equal(utils.formatBytes(size), '0 Bytes');
  assert.equal(utils.formatBytes(0.5), '0.5 Bytes');
  assert.equal(utils.formatBytes(1024), '1 KB');
  assert.equal(utils.formatBytes(1536), '1.5 KB');
  assert.equal(utils.formatBytes(1024 ** 4), '1 TB');
});

test('growth formatting preserves the dashboard convention and rejects nonfinite values', () => {
  assert.equal(utils.calculatePercentageDifference(100, 120).formatted, '+20%');
  assert.equal(utils.calculatePercentageDifference(100, 80).formatted, '-20%');
  assert.equal(utils.calculatePercentageDifference(0, 0).formatted, '0%');
  assert.equal(utils.calculatePercentageDifference(0, 3).formatted, '+300%');
  assert.equal(utils.calculatePercentageDifference(3, 4, 2).raw, 33.33);
  for (const number of [NaN, Infinity, -Infinity]) {
    assert.throws(() => utils.calculatePercentageDifference(number, 1), /valid numerical values/);
  }
});

test('URL helpers normalize paths and retain local development ports', () => {
  assert.equal(urls.cleanUrl(' /blog// ', undefined, ' /draft/ '), 'blog/draft');
  assert.equal(urls.resolveUrl(' penstack.dev/// ', '/blog//', 'draft/'), 'https://penstack.dev/blog/draft');
  assert.equal(urls.resolveUrl('http://localhost:3000/', undefined), 'http://localhost:3000');
  assert.equal(urls.getBaseUrl('http://localhost:3000/blog/draft?q=ink'), 'http://localhost:3000');
  assert.equal(urls.isValidUrl('https://penstack.dev'), true);
  assert.equal(urls.isValidUrl('a draft'), false);
  assert.throws(() => urls.getBaseUrl('a draft'), /Invalid URL/);
});

test('inline content extraction finds the first link and handles an empty draft', () => {
  const link = { type: 'link', attrs: { href: '/blog/ink' } };
  const content = [{ type: 'text', text: 'Ink', marks: [{ type: 'bold' }, link] }];
  const result = utils.extractContentAndLinkMark([{ type: 'paragraph', content }]);
  assert.equal(result.firstContent, content);
  assert.equal(result.text, 'Ink');
  assert.equal(result.linkMark, link);
  assert.equal(utils.extractContentAndLinkMark([]).text, null);
});

test('pagination shows first, last, neighbours and gaps', () => {
  const { getPageItems } = loadModule('src/lib/pagination.ts');
  // Arrays from the module sandbox have another prototype; compare values.
  const pages = (...args) => JSON.parse(JSON.stringify(getPageItems(...args)));
  assert.deepEqual(pages(1, 1), [1]);
  assert.deepEqual(pages(1, 0), []);
  assert.deepEqual(pages(1, 3), [1, 2, 3]);
  assert.deepEqual(pages(6, 10), [1, 'gap', 5, 6, 7, 'gap', 10]);
  assert.deepEqual(pages(3, 10), [1, 2, 3, 4, 'gap', 10]);
  assert.deepEqual(pages(99, 5), [1, 'gap', 4, 5]);
});
