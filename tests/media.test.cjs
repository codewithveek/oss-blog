const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');

const { parseMediaFilters, sanitizeFolder, parseMediaUpdate, isHttpUrl } = loadModule('src/lib/media/filters.ts');
const { mediaFromCloudinary, mediaTypeOf, mimeTypeOf } = loadModule('src/lib/media/cloudinary-record.ts');

test('media filters fall back to safe defaults for unknown values', () => {
  const filters = parseMediaFilters(new URLSearchParams('sortBy=password&sortOrder=sideways&limit=100000&page=-3&type=exe'));
  assert.equal(filters.sortBy, 'created_at');
  assert.equal(filters.sortOrder, 'desc');
  assert.equal(filters.limit, 60);
  assert.equal(filters.page, 1);
  assert.equal(filters.type, undefined);

  const kept = parseMediaFilters(new URLSearchParams('sortBy=size&sortOrder=asc&type=video&search=%20cat%20&folder=demo'));
  assert.deepEqual(JSON.parse(JSON.stringify(kept)), {
    page: 1, limit: 20, search: 'cat', type: 'video', folder: 'demo', sortBy: 'size', sortOrder: 'asc',
  });
});

test('upload folders are limited to plain path names', () => {
  assert.equal(sanitizeFolder('blog/2026'), 'blog/2026');
  assert.equal(sanitizeFolder('/covers/'), 'covers');
  assert.equal(sanitizeFolder('../secrets'), 'uploads');
  assert.equal(sanitizeFolder('a b'), 'uploads');
  assert.equal(sanitizeFolder(null), 'uploads');
});

test('media edits keep only name, alt text and caption', () => {
  assert.deepEqual(
    JSON.parse(JSON.stringify(parseMediaUpdate({ name: ' Cat ', alt_text: 'A cat', url: 'https://evil.example', size: 1 }))),
    { name: 'Cat', alt_text: 'A cat' }
  );
  assert.equal(parseMediaUpdate({ name: '' }), null);
  assert.equal(parseMediaUpdate({ caption: 'x'.repeat(256) }), null);
  assert.equal(parseMediaUpdate({ url: 'https://evil.example' }), null);
  assert.equal(parseMediaUpdate(null), null);
});

test('URL import accepts only http(s) addresses', () => {
  assert.equal(isHttpUrl('https://example.com/a.jpg'), true);
  assert.equal(isHttpUrl('file:///etc/passwd'), false);
  assert.equal(isHttpUrl('data:text/plain,hi'), false);
  assert.equal(isHttpUrl('not a url'), false);
});

test('Cloudinary uploads map to the right media type and MIME type', () => {
  assert.equal(mediaTypeOf({ resource_type: 'image', format: 'pdf' }), 'pdf');
  assert.equal(mediaTypeOf({ resource_type: 'video', format: 'mp4' }), 'video');
  assert.equal(mediaTypeOf({ resource_type: 'video', format: 'mp3' }), 'audio');
  assert.equal(mediaTypeOf({ resource_type: 'raw', public_id: 'a.docx' }), 'doc');
  assert.equal(mimeTypeOf({ resource_type: 'video', format: 'mp4', public_id: 'a' }), 'video/mp4');
  assert.equal(mimeTypeOf({ resource_type: 'image', format: 'jpg', public_id: 'a' }), 'image/jpeg');
  assert.equal(mimeTypeOf({ resource_type: 'video', format: 'mp3', public_id: 'a' }), 'audio/mpeg');
  assert.equal(mimeTypeOf({ resource_type: 'raw', public_id: 'docs/report.docx' }),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
});

test('library records come from Cloudinary data', () => {
  const record = mediaFromCloudinary({
    public_id: 'uploads/cat_x1y2', secure_url: 'https://res.cloudinary.com/demo/image/upload/cat.jpg',
    resource_type: 'image', format: 'jpg', bytes: 1234, width: 800, height: 600, original_filename: 'cat',
  }, '  ');
  assert.equal(record.name, 'cat');
  assert.equal(record.folder, 'uploads');
  assert.equal(record.mime_type, 'image/jpeg');
  assert.equal(record.size, 1234);
  assert.equal(mediaFromCloudinary({ public_id: 'x', secure_url: 'u', resource_type: 'image', bytes: 1 }, 'My photo').name, 'My photo');
});
