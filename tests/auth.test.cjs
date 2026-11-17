const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');

const { getSafeCallbackUrl } = loadModule('src/lib/auth/callback-url.ts');
const { describeAuthError, AUTH_MESSAGES } = loadModule('src/lib/auth/messages.ts');

test('sign-in only returns people to pages on this site', () => {
  const origin = 'https://example.com';
  assert.equal(getSafeCallbackUrl('/dashboard', origin), '/dashboard');
  assert.equal(getSafeCallbackUrl('https://example.com/careers/a?x=1#c', origin), '/careers/a?x=1#c');
  for (const hostile of ['https://evil.example/x', '//evil.example', String.raw`/\evil.example`,'javascript:alert(1)', '']) {
    assert.equal(getSafeCallbackUrl(hostile, origin), '/', hostile);
  }
});

test('sign-in errors from the URL are mapped, never echoed', () => {
  assert.equal(describeAuthError('CredentialsSignin'), "That email or password isn't right.");
  assert.equal(describeAuthError(AUTH_MESSAGES.usesGoogle), AUTH_MESSAGES.usesGoogle);
  assert.equal(describeAuthError('Call +1 555 0100 to unlock your account'), 'Something went wrong while signing in. Try again.');
  assert.equal(describeAuthError(null), null);
});

test('post updates keep to editable fields and need permission to publish', () => {
  const { getPostUpdate } = loadModule('src/lib/content/post-update.ts');
  const author = { permissions: ['posts:edit'], currentStatus: 'draft' };
  const result = getPostUpdate({ title: 'New', author_id: 'someone-else', post_id: 'x', created_at: 'y' }, author);
  assert.deepEqual(Object.keys(result.update), ['title']);
  assert.ok('error' in getPostUpdate({ status: 'published' }, author));
  assert.ok('update' in getPostUpdate({ status: 'published' }, { ...author, permissions: ['posts:edit', 'posts:publish'] }));
  // Already published posts can be edited without the publish permission.
  assert.ok('update' in getPostUpdate({ status: 'published', title: 'x' }, { ...author, currentStatus: 'published' }));
  assert.ok('error' in getPostUpdate({ status: 'hacked' }, author));
});
