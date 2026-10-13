const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isEqual } = require('lodash');
const { loadModule } = require('./helpers.cjs');

const initialDraft = {
  id: 1, post_id: 'first-post', title: 'First draft', slug: 'first-draft',
  summary: 'Opening thought', featured_image_id: 12, updated_at: '2026-10-12',
};

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function editorWith(put) {
  let queuedSave;
  const { useEditorPostManagerStore: store } = loadModule('src/state/editor-post-manager.ts', {
    axios: { put },
    '../utils': { generateSlug: (title) => title.toLowerCase().replaceAll(' ', '-') },
    lodash: { isEqual, debounce: (save) => {
      const queue = () => { queuedSave = save; };
      queue.cancel = () => { queuedSave = undefined; };
      return queue;
    } },
  });
  store.getState().setPost({ ...initialDraft });
  return {
    state: () => store.getState(),
    flushAutosave: () => {
      const save = queuedSave;
      queuedSave = undefined;
      return save?.();
    },
  };
}

function saved(draft) {
  return { status: 200, data: { data: draft, lastUpdate: '2026-10-12T12:00:00Z' } };
}

test('reverting one field keeps another edit dirty', () => {
  const { state } = editorWith(() => assert.fail('unexpected save'));
  state().updateField('title', 'New title', false);
  state().updateField('summary', 'New summary', false);
  state().updateField('title', initialDraft.title, false);
  assert.equal(state().isDirty, true);
  state().updateField('summary', initialDraft.summary, false);
  assert.equal(state().isDirty, false);
});

test('manual save starts immediately, awaits the response and sends nullable edits', async () => {
  const request = deferred();
  let calls = 0;
  const { state, flushAutosave } = editorWith((url, changes) => {
    calls++;
    assert.equal(url, '/api/posts/first-post');
    assert.deepEqual({ ...changes }, { featured_image_id: null });
    return request.promise;
  });
  state().updateField('featured_image_id', null);
  let finished = false;
  const saving = state().savePost().then(() => { finished = true; });
  assert.equal(calls, 1);
  assert.equal(state().isSaving, true);
  await Promise.resolve();
  assert.equal(finished, false);
  assert.equal(flushAutosave(), undefined);
  request.resolve(saved({ ...initialDraft, featured_image_id: null }));
  await saving;
  assert.equal(finished, true);
  assert.equal(state().isDirty, false);
  assert.equal(state().isSaving, false);
});

test('save response preserves writing done while the request was running', async () => {
  const request = deferred();
  const { state } = editorWith(() => request.promise);
  state().updateField('title', 'Sent title', false);
  const saving = state().savePost();
  state().updateField('title', 'Still writing', false);
  request.resolve(saved({ ...initialDraft, title: 'Sent title' }));
  await saving;
  assert.equal(state().activePost.title, 'Still writing');
  assert.equal(state().isDirty, true);
});

test('overlapping saves run in order and persist the latest edits', async () => {
  const first = deferred();
  const second = deferred();
  const requests = [];
  const { state } = editorWith((url, changes) => {
    requests.push({ url, changes: { ...changes } });
    return requests.length === 1 ? first.promise : second.promise;
  });
  state().updateField('title', 'First save', false);
  const firstSave = state().savePost();
  state().updateField('title', 'Second save', false);
  const secondSave = state().savePost();
  const duplicateSave = state().savePost();
  assert.equal(requests.length, 1);
  first.resolve(saved({ ...initialDraft, title: 'First save' }));
  await firstSave;
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1].changes, { title: 'Second save' });
  second.resolve(saved({ ...initialDraft, title: 'Second save' }));
  await Promise.all([secondSave, duplicateSave]);
  assert.equal(requests.length, 2);
  assert.equal(state().isDirty, false);
});

test('reverting a field during a save queues the correction', async () => {
  const request = deferred();
  const changes = [];
  const { state, flushAutosave } = editorWith((url, patch) => {
    changes.push({ ...patch });
    return changes.length === 1 ? request.promise : Promise.resolve(saved(initialDraft));
  });
  state().updateField('title', 'Temporary title');
  const saving = state().savePost();
  state().updateField('title', initialDraft.title);
  request.resolve(saved({ ...initialDraft, title: 'Temporary title' }));
  await saving;
  assert.equal(state().isDirty, true);
  await flushAutosave();
  assert.deepEqual(changes, [{ title: 'Temporary title' }, { title: initialDraft.title }]);
  assert.equal(state().isDirty, false);
});

test('a stale response cannot replace another open post, even with the same post ID', async () => {
  const request = deferred();
  const { state } = editorWith(() => request.promise);
  state().updateField('title', 'Old session title', false);
  const saving = state().savePost();
  state().setPost({ ...initialDraft, title: 'Reopened draft', updated_at: '2026-10-13' });
  request.resolve(saved({ ...initialDraft, title: 'Old session title' }));
  await saving;
  assert.equal(state().activePost.title, 'Reopened draft');
  assert.equal(state().isSaving, false);
  assert.equal(state().lastUpdate, '2026-10-13');
});

test('switching posts cancels queued autosave and clears save status', () => {
  const { state, flushAutosave } = editorWith(() => assert.fail('unexpected save'));
  state().updateField('title', 'Queued title');
  state().setPost(null);
  assert.equal(flushAutosave(), undefined);
  assert.equal(state().activePost, null);
  assert.equal(state().isSaving, false);
  assert.equal(state().lastUpdate, null);
});

test('a failed save preserves the draft for an explicit retry', async () => {
  let calls = 0;
  const { state } = editorWith(() => {
    calls++;
    return calls === 1 ? Promise.reject(new Error('Offline'))
      : Promise.resolve(saved({ ...initialDraft, title: 'Keep this thought' }));
  });
  state().updateField('title', 'Keep this thought', false);
  await state().savePost();
  assert.equal(state().hasError, true);
  assert.equal(state().isDirty, true);
  assert.equal(state().activePost.title, 'Keep this thought');
  await state().savePost();
  assert.equal(calls, 2);
  assert.equal(state().hasError, false);
  assert.equal(state().isDirty, false);
});

test('an unchanged draft never sends a request', async () => {
  const { state } = editorWith(() => assert.fail('unexpected save'));
  await state().savePost();
  assert.equal(state().isDirty, false);
});

test('title and generated slug are saved together', async () => {
  const { state } = editorWith((url, changes) => {
    assert.deepEqual({ ...changes }, { title: 'A Better Draft', slug: 'a-better-draft' });
    return Promise.resolve(saved({ ...initialDraft, ...changes }));
  });
  state().updateField('title', 'A Better Draft', false, true);
  await state().savePost();
  assert.equal(state().activePost.slug, 'a-better-draft');
  assert.equal(state().isDirty, false);
});
