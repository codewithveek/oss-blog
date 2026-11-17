const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadModule } = require('./helpers.cjs');

process.env.ENCRYPTION_KEY ||= 'a'.repeat(64);

function loadSettings(rows) {
  const writes = [];
  const db = {
    select: () => ({ from: async () => rows }),
    insert: () => ({ values: (values) => ({ onDuplicateKeyUpdate: async ({ set }) => { writes.push({ values, set }); } }) }),
  };
  const mod = loadModule('src/lib/queries/settings/index.ts', { '@/src/db': { db }, '@/src/db/schemas': { siteSettings: {} } });
  return { ...mod, writes };
}

test('public settings never include secrets', async () => {
  const { getPublicSettings } = loadSettings([
    { key: 'siteName', value: 'Blog', enabled: true, encrypted: false },
    { key: 'resendApiKey', value: 'cipher', enabled: true, encrypted: true },
    { key: 'mixpanelToken', value: 'cipher2', enabled: true, encrypted: true },
  ]);
  const settings = await getPublicSettings();
  assert.equal(settings.siteName.value, 'Blog');
  assert.equal(settings.resendApiKey.value, '');
  assert.equal(settings.mixpanelToken.value, '');
});

test('saving encrypts new secrets once, keeps unchanged ones and stores toggles', async () => {
  const { updateSettings, writes } = loadSettings([
    { key: 'resendApiKey', value: 'existing-cipher', enabled: true, encrypted: true },
  ]);
  await updateSettings({
    resendApiKey: { value: 'existing-cipher', enabled: true, encrypted: true },
    mixpanelToken: { value: 'plain-token', enabled: true, encrypted: false },
    siteName: { value: 'New name', enabled: false, encrypted: false },
    notARealSetting: { value: 'x', enabled: true, encrypted: false },
  });
  const byKey = Object.fromEntries(writes.map((w) => [w.values.key, w]));
  assert.equal(byKey.resendApiKey.set.value, 'existing-cipher');
  assert.notEqual(byKey.mixpanelToken.set.value, 'plain-token');
  assert.equal(byKey.mixpanelToken.set.encrypted, true);
  assert.equal(byKey.siteName.set.enabled, false);
  assert.equal(byKey.notARealSetting, undefined);
});
