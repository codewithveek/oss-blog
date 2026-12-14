const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');

const { parseMediaFilters, parseMediaUpdate } = loadModule('src/lib/media/filters.ts');
const { isUploadKey, mediaTypeForMime, parseDimension, uploadFolder } = loadModule('src/lib/media/upload-rules.ts');
const { mediaFromStoredFile } = loadModule('src/lib/media/upload-record.ts');
const { isPublicAddress, isAllowedPort } = loadModule('src/lib/media/network.ts');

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

test('only the allowed file types can be uploaded, SVG excluded', () => {
  assert.equal(mediaTypeForMime('image/png'), 'image');
  assert.equal(mediaTypeForMime('video/mp4; codecs=avc1'), 'video');
  assert.equal(mediaTypeForMime('audio/mpeg'), 'audio');
  assert.equal(mediaTypeForMime('application/pdf'), 'pdf');
  assert.equal(mediaTypeForMime('image/svg+xml'), null);
  assert.equal(mediaTypeForMime('text/html'), null);
  assert.equal(mediaTypeForMime(undefined), null);
});

test('only keys handed out for uploads can be added to the library', () => {
  assert.match(uploadFolder(new Date(Date.UTC(2026, 0, 5))), /^uploads\/2026\/01$/);
  assert.equal(isUploadKey('uploads/2026/12/photo-a1b2c3d4.jpg'), true);
  assert.equal(isUploadKey('uploads/2026/12/café-a1b2c3d4.png'), true);
  assert.equal(isUploadKey('private/backup.sql'), false);
  assert.equal(isUploadKey('uploads/2026/12/../../secrets.txt'), false);
  assert.equal(isUploadKey('uploads/2026/12/a/b.jpg'), false);
  assert.equal(isUploadKey(42), false);
  assert.equal(parseDimension('1600'), 1600);
  assert.equal(parseDimension(-1), null);
  assert.equal(parseDimension('1e9'), null);
});

test('library records use the type and size storage reports', () => {
  const record = mediaFromStoredFile(
    { id: 'uploads/2026/12/cat-a1b2c3d4.jpg', storageKey: 'uploads/2026/12/cat-a1b2c3d4.jpg', url: 'https://media.example.com/uploads/2026/12/cat-a1b2c3d4.jpg', publicUrl: 'https://media.example.com/uploads/2026/12/cat-a1b2c3d4.jpg', size: 1234, contentType: 'image/jpeg' },
    { width: 800, height: 600 }
  );
  assert.equal(record.name, 'cat.jpg');
  assert.equal(record.type, 'image');
  assert.equal(record.mime_type, 'image/jpeg');
  assert.equal(record.folder, 'uploads/2026/12');
  assert.equal(record.width, 800);
  assert.equal(record.url, 'https://media.example.com/uploads/2026/12/cat-a1b2c3d4.jpg');
  const pdf = mediaFromStoredFile({ id: 'uploads/2026/12/r.pdf', url: 'u', size: 9, contentType: 'application/pdf' }, { name: 'Report', width: 5, height: 5 });
  assert.equal(pdf.name, 'Report');
  assert.equal(pdf.width, null);
  assert.equal(mediaFromStoredFile({ id: 'x', url: 'u', size: 1, contentType: 'text/html' }), null);
});

test('link imports refuse private, local and metadata addresses', () => {
  for (const address of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1']) {
    assert.equal(isPublicAddress(address), false, address);
  }
  for (const address of ['93.184.216.34', '1.1.1.1', '2606:4700:4700::1111']) {
    assert.equal(isPublicAddress(address), true, address);
  }
  assert.equal(isPublicAddress('not-an-ip'), false);
  assert.equal(isAllowedPort(new URL('https://example.com/a.jpg')), true);
  assert.equal(isAllowedPort(new URL('http://example.com:8080/a.jpg')), false);
});
