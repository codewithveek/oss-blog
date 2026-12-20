const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');

const { coverPalette, coverLayout, shortenTitle, COVER_PALETTES } = loadModule('src/lib/content/cover.ts');

test('covers are stable: the same text always gets the same colours and rings', () => {
  assert.equal(coverPalette('Careers').name, coverPalette('careers ').name);
  assert.deepEqual(coverLayout('A title'), coverLayout('A title'));
  assert.notDeepEqual(coverLayout('A title'), coverLayout('Another title'));
  // Every palette gets used by some text.
  const used = new Set(Array.from({ length: 200 }, (_, i) => coverPalette(`topic ${i}`).name));
  assert.equal(used.size, COVER_PALETTES.length);
});

test('rings stay on the right, leaving room for the text', () => {
  for (let i = 0; i < 100; i++) {
    const [inner] = coverLayout(`post ${i}`);
    // The accent ring's left edge (at 1200px wide) never reaches the text column.
    assert.ok(inner.x * 1200 - inner.w / 2 > 650, `post ${i}`);
  }
});

test('long titles are cut at a word, short ones are left alone', () => {
  assert.equal(shortenTitle('  Short   title '), 'Short title');
  const long = 'word '.repeat(40);
  const cut = shortenTitle(long);
  assert.ok(cut.length <= 110 && cut.endsWith('…'));
  assert.ok(!/\s…$/.test(cut));
});
