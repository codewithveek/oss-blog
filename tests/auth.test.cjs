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

function loadUserAdmin({ roleExists = true, taken = false } = {}) {
  return loadModule('src/lib/users/admin.ts', {
    '@/src/db': { db: { query: {
      roles: { findFirst: async () => (roleExists ? { id: 3 } : undefined) },
      users: { findFirst: async () => (taken ? { id: 9 } : undefined) },
    } } },
    '@/src/db/schemas': { roles: {}, users: {} },
    '@/src/lib/queries/create-user': { generateUniqueUsername: async (name) => name },
    'drizzle-orm': { and: (...a) => a, eq: (...a) => a, ne: (...a) => a },
  });
}

test('account updates: no self-promotion, managers only for others, sane passwords', async () => {
  const { buildUserUpdate } = loadUserAdmin();
  const target = { auth_id: 'u1', auth_type: 'local' };
  const self = { id: 'u1', permissions: [] };
  const admin = { id: 'a1', permissions: ['users:edit'] };
  const outsider = { id: 'x', permissions: [] };

  assert.equal((await buildUserUpdate(target, { name: 'Ada' }, self)).ok, true);
  assert.equal((await buildUserUpdate(target, { role_id: 1 }, self)).status, 403);
  assert.equal((await buildUserUpdate(target, { account_status: 'active' }, self)).status, 403);
  assert.equal((await buildUserUpdate(target, { email: 'new@example.com' }, self)).status, 403);
  assert.equal((await buildUserUpdate(target, { name: 'x' }, outsider)).status, 403);
  assert.equal((await buildUserUpdate(target, { password: 'short' }, self)).status, 400);
  assert.equal((await buildUserUpdate({ ...target, auth_type: 'google' }, { password: 'long enough pw' }, self)).status, 400);

  const promoted = await buildUserUpdate(target, { role_id: 3, account_status: 'banned' }, admin);
  assert.equal(promoted.ok, true);
  assert.equal(promoted.value.role_id, 3);
  assert.equal((await buildUserUpdate({ auth_id: 'a1', auth_type: 'local' }, { role_id: 3 }, admin)).status, 403);
});

test('dashboard-created accounts are verified, unique and validated', async () => {
  assert.equal((await loadUserAdmin().buildNewUser({ name: 'A', email: 'bad', password: 'longenough' })).status, 400);
  assert.equal((await loadUserAdmin({ taken: true }).buildNewUser({ name: 'A', email: 'a@b.co', password: 'longenough' })).status, 409);
  assert.equal((await loadUserAdmin({ roleExists: false }).buildNewUser({ name: 'A', email: 'a@b.co', password: 'longenough', role_id: 99 })).status, 400);
  const created = await loadUserAdmin().buildNewUser({ name: ' Ada ', email: 'Ada@B.co', password: 'longenough' });
  assert.equal(created.ok, true);
  assert.equal(created.value.email, 'ada@b.co');
  assert.equal(created.value.email_verified, true);
  assert.notEqual(created.value.password, 'longenough');
});
