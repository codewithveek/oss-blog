const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Execute the real TypeScript modules with isolated database/auth boundaries.
function loadModule(file, mocks = {}) {
  const filename = path.join(__dirname, '..', file);
  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, console, URL, process,
    require(name) {
      if (Object.hasOwn(mocks, name)) return mocks[name];
      if (name === 'server-only') return {};
      if (name === 'next/cache') return { unstable_cache: (fn) => fn };
      return require(name);
    },
  }, { filename });
  return module.exports;
}

const schemas = { posts: { id: 'id' }, users: {}, roles: {}, comments: { post_id: 'post_id' } };
const operators = { eq: (...args) => args, or: (...args) => args, sql: () => 'count' };

test('post creation returns the permission denial response', async () => {
  const denial = new Response('Unauthorized', { status: 401 });
  const route = loadModule('src/app/api/posts/route.ts', {
    '@/src/db': {}, '@/src/db/schemas': schemas,
    '@/src/lib/auth/check-permission': { checkPermission: async () => denial },
    '@/src/utils': {}, '@/src/lib/queries/posts': {},
    'drizzle-orm': operators,
  });
  assert.equal(await route.POST({ json: () => assert.fail('must not parse denied request') }), denial);
});

test('post creation returns the inserted post response', async () => {
  const post = { id: 7, title: 'A post' };
  const route = loadModule('src/app/api/posts/route.ts', {
    '@/src/db': { db: { transaction: (fn) => fn({
      insert: () => ({ values: () => ({ $returningId: async () => [{ id: 7 }] }) }),
      query: { posts: { findFirst: async () => post } },
    }) } },
    '@/src/db/schemas': schemas,
    '@/src/lib/auth/check-permission': { checkPermission: async (_, handler) => handler() },
    '@/src/utils': { calculateReadingTime: () => 1, stripHtml: (s) => s, decodeAndSanitizeHtml: (s) => s },
    '@/src/lib/queries/posts': {}, 'drizzle-orm': operators,
  });
  const response = await route.POST({ json: async () => ({ title: post.title, content: 'Text' }) });
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, post);
});

test('dashboard middleware denies legacy tokens without permissions', () => {
  const middleware = loadModule('src/middleware.ts', {
    'next-auth/middleware': { withAuth: (options) => options },
  });
  const authorized = middleware.default.callbacks.authorized;
  assert.equal(authorized({ token: null }), false);
  assert.equal(authorized({ token: {} }), false);
  assert.equal(authorized({ token: { permissions: 'dashboard:access' } }), false);
  assert.equal(authorized({ token: { permissions: [] } }), false);
  assert.equal(authorized({ token: { permissions: ['dashboard:access'] } }), true);
});

test('user lookup handles a missing account and a missing role', async () => {
  let user;
  const { getUserWithPermissions } = loadModule('src/lib/queries/get-user.ts', {
    '@/src/db': { db: { query: { users: { findFirst: async () => user } } } },
    '@/src/db/schemas': schemas, 'drizzle-orm': operators,
  });
  assert.equal(await getUserWithPermissions('missing@example.com'), undefined);
  user = { email: 'reader@example.com', role: null };
  assert.equal((await getUserWithPermissions(user.email)).permissions.length, 0);
});

test('OAuth JWT uses the existing database identity and permissions', async () => {
  const storedUser = { auth_id: 'existing-id', role_id: 1, permissions: ['dashboard:access'], auth_type: 'google' };
  const provider = (options) => options;
  const { authOptions } = loadModule('src/lib/auth/next-auth.ts', {
    '@/src/db': {}, '@/src/db/schemas': schemas,
    '../queries/get-user': { getUserWithPermissions: async (email, withPassword) => {
      assert.equal(email, 'editor@example.com');
      assert.equal(withPassword, false);
      return storedUser;
    } },
    'next-auth/providers/credentials': provider,
    'next-auth/providers/google': provider,
    'next-auth/providers/github': provider,
  });
  const token = await authOptions.callbacks.jwt({
    token: { sub: 'provider-id' }, user: { id: 'provider-id', email: 'editor@example.com', role_id: 4 },
  });
  assert.equal(token.id, storedUser.auth_id);
  assert.equal(token.role_id, 1);
  assert.deepEqual(token.permissions, storedUser.permissions);
});

test('owner permission bypass passes the authenticated user to the handler', async () => {
  const user = { id: 'owner-id', email: 'owner@example.com' };
  const { checkPermission } = loadModule('src/lib/auth/check-permission.ts', {
    '@/src/lib/auth/permissions': { getUserPermissions: async () => [] },
    '@/src/lib/auth/next-auth': { getSession: async () => ({ user }) },
    './public-permissions': { getPublicPermissions: async () => [] },
  });
  assert.equal(await checkPermission({ requiredPermission: 'posts:edit', isOwner: true }, async (u) => u), user);
});

test('comment pagination returns distinct pages and rejects invalid bounds', async () => {
  const comments = Array.from({ length: 25 }, (_, id) => ({ id }));
  let queryCount = 0;
  const route = loadModule('src/app/api/posts/[slugOrPostId]/comments/route.ts', {
    '@/src/db': { db: {
      query: {
        posts: { findFirst: async () => { queryCount++; return { id: 1 }; } },
        comments: { findMany: async ({ limit, offset }) => comments.slice(offset, offset + limit) },
      },
      select: () => ({ from: () => ({ where: async () => [{ count: comments.length }] }) }),
    } },
    '@/src/db/schemas/posts.sql': schemas,
    '@/src/lib/auth/next-auth': {}, 'drizzle-orm': operators,
  });
  const request = (query) => ({ url: `http://localhost/api/posts/example/comments?${query}` });
  const params = { params: { slugOrPostId: 'example' } };
  const first = await (await route.GET(request('page=1&limit=10'), params)).json();
  const second = await (await route.GET(request('page=2&limit=10'), params)).json();
  assert.equal(first.data[0].id, 0);
  assert.equal(second.data[0].id, 10);
  assert.equal(second.meta.totalPages, 3);
  const count = queryCount;
  for (const query of ['page=-1', 'page=1.5', 'limit=-10', 'limit=101', 'page=Infinity', 'page=0', 'limit=0', 'page=abc']) {
    assert.equal((await route.GET(request(query), params)).status, 400);
  }
  assert.equal(queryCount, count);
});

test('deleting a post invalidates both caches used by public post reads', async () => {
  const invalidated = [];
  const route = loadModule('src/app/api/posts/[slugOrPostId]/route.ts', {
    '@/src/db': { db: { update: () => ({ set: () => ({ where: async () => {} }) }) } },
    '@/src/db/schemas': schemas,
    '@/src/lib/auth/check-permission': { checkPermission: async (_, handler) => handler() },
    '@/src/lib/queries/post': { getPlainPost: async () => ({ id: 1 }) },
    '@/src/lib/auth/next-auth': {},
    '@/src/utils': {}, 'drizzle-orm': operators,
    'next/cache': { revalidateTag: (tag) => invalidated.push(tag) },
  });
  const response = await route.DELETE({}, { params: { slugOrPostId: 'example' } });
  assert.equal(response.status, 200);
  assert.deepEqual(invalidated, ['getPostWithCache', 'getPlainPostWithCache']);
});


test('signup uses the server session to redirect authenticated visitors', async () => {
  const redirected = new Error('Redirected');
  const page = loadModule('src/app/(pages)/auth/signup/page.tsx', {
    '@/src/app/components/Auth/SignUp': () => null,
    '@/src/lib/auth/next-auth': { getSession: async () => ({ user: { id: 'existing-id' } }) },
    'next-auth/react': { getSession: () => assert.fail('must use the server session helper') },
    'next/navigation': { redirect: (url) => {
      assert.equal(url, '/');
      throw redirected;
    } },
  });
  await assert.rejects(page.default(), (error) => error === redirected);
});
