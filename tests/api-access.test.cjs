const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { loadModule } = require('./helpers.cjs');

const crypto = loadModule('src/lib/api-access/crypto.ts');
const scopes = loadModule('src/lib/api-access/scopes.ts');
const rules = loadModule('src/lib/api-access/oauth-rules.ts');
const urls = loadModule('src/lib/api-access/urls.ts', { '@/src/lib/base-path': { basePath: '/blog' } });

const challengeFor = (verifier) => createHash('sha256').update(verifier).digest('base64url');

test('secrets carry their kind, are random, and are stored only as a hash', () => {
  const a = crypto.generateSecret('personal');
  const b = crypto.generateSecret('personal');
  assert.match(a, /^pst_[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a, b);
  assert.match(crypto.generateSecret('oauth_access'), /^pso_/);
  assert.match(crypto.generateSecret('oauth_refresh'), /^psr_/);
  assert.equal(crypto.hashSecret(a), createHash('sha256').update(a).digest('hex'));
  assert.equal(crypto.displayPrefix(a).length, 12);
  assert.match(crypto.generateClientId(), /^psk_[0-9a-f]{32}$/);
});

test('PKCE accepts the matching verifier only', () => {
  const verifier = 'a'.repeat(20) + '-._~' + 'Z9'.repeat(10);
  const challenge = challengeFor(verifier);
  assert.ok(crypto.isValidCodeChallenge(challenge));
  assert.ok(crypto.verifyPkce(verifier, challenge));
  assert.equal(crypto.verifyPkce(verifier + 'x', challenge), false);
  // Too short, wrong characters, wrong type.
  assert.equal(crypto.verifyPkce('short', challengeFor('short')), false);
  assert.equal(crypto.verifyPkce('a'.repeat(42) + '!', challenge), false);
  assert.equal(crypto.verifyPkce(undefined, challenge), false);
  // The plain method (challenge = verifier) is not accepted.
  assert.equal(crypto.isValidCodeChallenge(verifier), false);
});

test('scopes are parsed strictly and write always includes read', () => {
  assert.deepEqual([...scopes.parseScopes('write read admin')], ['read', 'write']);
  assert.deepEqual([...scopes.parseScopes(42)], []);
  assert.deepEqual([...scopes.normalizeScopes(['write'])], ['read', 'write']);
  assert.deepEqual([...scopes.normalizeScopes(['read'])], ['read']);
  assert.equal(scopes.formatScopes(['write', 'read']), 'read write');
});

test('a key never does more than its scope or its owner allows', () => {
  const author = { scopes: ['read', 'write'], permissions: ['posts:create'] };
  assert.ok(scopes.actorCan(author, 'write', 'posts:create'));
  assert.equal(scopes.actorCan(author, 'write', 'posts:publish'), false);
  const readOnly = { scopes: ['read'], permissions: ['posts:create', 'posts:publish'] };
  assert.equal(scopes.actorCan(readOnly, 'write', 'posts:create'), false);
  assert.ok(scopes.actorCan(readOnly, 'read'));
});

test('redirect URIs: https, loopback http, or an app scheme; never script or fragments', () => {
  for (const uri of [
    'https://claude.ai/api/mcp/auth_callback',
    'http://localhost:33418/callback',
    'http://127.0.0.1:5000/cb',
    'cursor://anysphere.cursor-mcp/oauth/callback',
    'vscode://vscode.github-authentication/did-authenticate',
  ]) {
    assert.ok(rules.isAllowedRedirectUri(uri), uri);
  }
  for (const uri of [
    'http://evil.example/callback',
    'javascript:alert(1)',
    'data:text/html,hi',
    'file:///etc/passwd',
    'https://claude.ai/cb#frag',
    'not a url',
    42,
  ]) {
    assert.equal(rules.isAllowedRedirectUri(uri), false, String(uri));
  }
});

test('redirects must match exactly, except a loopback port', () => {
  const registered = ['https://app.example/cb', 'http://127.0.0.1:1234/callback'];
  assert.ok(rules.redirectUriMatches('https://app.example/cb', registered));
  assert.equal(rules.redirectUriMatches('https://app.example/cb2', registered), false);
  assert.equal(rules.redirectUriMatches('https://app.example/cb?x=1', registered), false);
  assert.ok(rules.redirectUriMatches('http://127.0.0.1:5555/callback', registered));
  assert.equal(rules.redirectUriMatches('http://127.0.0.1:5555/other', registered), false);
  assert.equal(rules.redirectUriMatches('http://localhost:1234/callback', registered), false);
});

test('client registration accepts public clients and refuses the rest', () => {
  const ok = rules.parseClientRegistration({
    client_name: 'Claude',
    redirect_uris: ['https://claude.ai/api/mcp/auth_callback', 'https://claude.ai/api/mcp/auth_callback'],
    grant_types: ['authorization_code', 'refresh_token'],
    token_endpoint_auth_method: 'none',
    client_uri: 'https://claude.ai',
  });
  assert.equal(ok.name, 'Claude');
  assert.deepEqual([...ok.redirect_uris], ['https://claude.ai/api/mcp/auth_callback']);
  assert.equal(ok.client_uri, 'https://claude.ai');

  assert.equal(rules.parseClientRegistration({ redirect_uris: [] }).error, 'invalid_redirect_uri');
  assert.equal(rules.parseClientRegistration({ redirect_uris: ['http://evil.example/cb'] }).error, 'invalid_redirect_uri');
  assert.equal(
    rules.parseClientRegistration({ redirect_uris: ['https://a.example/cb'], token_endpoint_auth_method: 'client_secret_basic' }).error,
    'invalid_client_metadata'
  );
  assert.equal(
    rules.parseClientRegistration({ redirect_uris: ['https://a.example/cb'], grant_types: ['client_credentials'] }).error,
    'invalid_client_metadata'
  );
  assert.equal(rules.parseClientRegistration({ redirect_uris: ['https://a.example/cb'] }).name, 'Unnamed app');
  assert.equal(rules.parseClientRegistration({ redirect_uris: ['https://a.example/cb'], client_uri: 'javascript:x' }).client_uri, null);
});

test('discovery URLs follow the request host and the base path', () => {
  const request = new Request('http://internal:3000/blog/api/mcp', {
    headers: { host: 'internal:3000', 'x-forwarded-host': 'example.com', 'x-forwarded-proto': 'https' },
  });
  const base = urls.publicBaseUrl(request);
  assert.equal(base, 'https://example.com/blog');
  assert.equal(urls.mcpUrl(base), 'https://example.com/blog/api/mcp');

  const resource = urls.protectedResourceMetadata(base, 'My blog');
  assert.equal(resource.resource, 'https://example.com/blog/api/mcp');
  assert.deepEqual([...resource.authorization_servers], ['https://example.com/blog']);

  const server = urls.authorizationServerMetadata(base);
  assert.equal(server.issuer, base);
  assert.equal(server.token_endpoint, 'https://example.com/blog/api/oauth/token');
  assert.deepEqual([...server.code_challenge_methods_supported], ['S256']);

  assert.equal(
    urls.bearerChallenge(base, 'invalid_token'),
    'Bearer resource_metadata="https://example.com/blog/.well-known/oauth-protected-resource", error="invalid_token"'
  );
  // A server component on localhost without forwarded headers.
  assert.equal(urls.publicBaseUrlFromHeaders(new Headers({ host: 'localhost:3100' })), 'http://localhost:3100/blog');
  assert.ok(rules.sameResource('https://example.com/blog/api/mcp/', 'https://example.com/blog/api/mcp'));
});
