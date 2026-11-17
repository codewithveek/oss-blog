const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');

const { extractYouTubeId, parseTutorialVideos } = loadModule('src/lib/content/tutorials.ts');
const plain = (value) => JSON.parse(JSON.stringify(value));

test('YouTube ids are read from ids and every common URL form', () => {
  const id = 'aqz-KE-bpKQ';
  for (const input of [
    id, ` ${id} `,
    `https://www.youtube.com/watch?v=${id}&t=30s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}?si=abc`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
    `https://www.youtube.com/shorts/${id}`,
  ]) assert.equal(extractYouTubeId(input), id, input);
  for (const bad of ['', 'not a video', 'https://vimeo.com/123', 'https://evil.example/watch?v=aqz-KE-bpKQ', 'javascript:alert(1)']) {
    assert.equal(extractYouTubeId(bad), null, bad);
  }
});

test('stored tutorial lists drop invalid entries and survive bad JSON', () => {
  assert.deepEqual(plain(parseTutorialVideos('not json')), []);
  assert.deepEqual(plain(parseTutorialVideos('{"a":1}')), []);
  assert.deepEqual(
    plain(parseTutorialVideos(JSON.stringify([
      { title: ' Intro ', videoId: 'https://youtu.be/aqz-KE-bpKQ' },
      { title: 'Broken', videoId: 'nope' },
      { videoId: 'ZVnjOPwW4ZA' },
    ]))),
    [{ title: 'Intro', videoId: 'aqz-KE-bpKQ' }, { title: '', videoId: 'ZVnjOPwW4ZA' }]
  );
});
