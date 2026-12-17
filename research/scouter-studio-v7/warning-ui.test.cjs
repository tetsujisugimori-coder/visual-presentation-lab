const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const html = readFileSync(join(__dirname, 'Scouter-Studio-V7.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];

function openDemo(storage = { snapshot: null, failWrites: false }) {
  const nodes = new Map();
  const element = () => ({
    dataset: {},
    textContent: '',
    add() {},
    append() {},
    replaceChildren(...children) { this.children = children; },
  });
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const document = { getElementById: get, createElement: element, documentElement: element() };
  const listeners = new Map();
  const window = { addEventListener: (event, listener) => listeners.set(event, listener) };
  let confirmations = 0;
  const controls = { confirm: true };
  const localStorage = {
    getItem: () => storage.snapshot,
    setItem(_key, value) {
      if (storage.failWrites) throw new Error('Storage unavailable');
      storage.snapshot = value;
    },
  };
  const context = vm.createContext({ document, window, localStorage, Option: class {}, confirm: () => {
    confirmations++;
    return controls.confirm;
  } });
  for (const [, source] of scripts) vm.runInContext(source, context);
  return { controls, storage, get, click: id => get(id).onclick(), countConfirmations: () => confirmations,
    storageEvent: key => listeners.get('storage')?.({ key }),
  };
}

test('a failed warning write retains the warning and stops playback after reload', () => {
  const { storage, get, click } = openDemo();
  click('fresh');
  storage.failWrites = true;
  click('c');
  assert.match(get('alarm').textContent, /安全停止/);
  storage.failWrites = false;
  click('reload');
  click('play');
  assert.match(get('alarm').textContent, /安全停止/);
  assert.match(get('list').children[0].textContent, /重大警告/);
  assert.equal(get('motion').dataset.playing, false);
});

test('only a confirmed and persisted fresh trial clears warnings after a write failure', () => {
  const { controls, storage, get, click } = openDemo();
  click('fresh');
  storage.failWrites = true;
  click('c');
  click('fresh');
  assert.match(get('list').children[0].textContent, /重大警告/);

  storage.failWrites = false;
  controls.confirm = false;
  click('fresh');
  assert.match(get('list').children[0].textContent, /重大警告/);

  controls.confirm = true;
  click('fresh');
  click('reload');
  click('play');
  assert.equal(get('list').children.length, 0);
  assert.equal(get('motion').dataset.playing, true);
});

test('reopening after a failed critical-warning write cannot resume from an older clean snapshot', () => {
  const first = openDemo();
  first.click('fresh');
  first.click('play');
  const olderSnapshot = first.storage.snapshot;
  first.storage.failWrites = true;
  first.click('c');
  assert.match(first.get('list').children[0].textContent, /重大警告/);
  assert.equal(first.storage.snapshot, olderSnapshot);
  first.storage.failWrites = false;

  const reopened = openDemo(first.storage);
  reopened.click('reload');
  reopened.click('play');
  reopened.click('a');
  assert.match(reopened.get('alarm').textContent, /安全停止/);
  assert.match(reopened.get('info').textContent, /現在の警告状態は未確認/);
  assert.equal(reopened.get('motion').dataset.playing, false);
  assert.equal(first.storage.snapshot, olderSnapshot);

  reopened.controls.confirm = false;
  reopened.click('fresh');
  assert.equal(reopened.countConfirmations(), 1);
  assert.match(reopened.get('alarm').textContent, /安全停止/);
  reopened.controls.confirm = true;
  first.storage.failWrites = true;
  reopened.click('fresh');
  assert.match(reopened.get('alarm').textContent, /安全停止/);
  first.storage.failWrites = false;
  reopened.click('fresh');
  assert.equal(reopened.get('motion').dataset.playing, false);
  reopened.click('play');
  assert.equal(reopened.get('motion').dataset.playing, true);
});

test('reopening preserves a saved critical warning in the read-only record', () => {
  const first = openDemo();
  first.click('fresh');
  first.click('c');
  first.click('ack');
  const snapshot = first.storage.snapshot;

  const reopened = openDemo(first.storage);
  for (const action of ['reload', 'work', 'propose', 'verify', 'clear', 'play']) reopened.click(action);
  assert.match(reopened.get('alarm').textContent, /安全停止.*重大警告/);
  assert.match(reopened.get('list').children[0].textContent, /重大警告：確認済み（未解決）/);
  assert.equal(reopened.get('motion').dataset.playing, false);
  assert.equal(first.storage.snapshot, snapshot);
});

test('a same-page read of a replaced snapshot retains the current critical warning and stops', () => {
  const { storage, get, click } = openDemo();
  click('fresh');
  const olderSnapshot = storage.snapshot;
  click('c');
  storage.snapshot = olderSnapshot;

  for (const action of ['reload', 'ack', 'play']) click(action);
  assert.match(get('alarm').textContent, /安全停止.*重大警告/);
  assert.match(get('list').children[0].textContent, /重大警告：未確認/);
  assert.equal(get('motion').dataset.playing, false);
  assert.equal(storage.snapshot, olderSnapshot);
});

test('explicit playback requires the current saved journal after critical warning clearance', () => {
  const { storage, get, click } = openDemo();
  click('fresh');
  const olderSnapshot = storage.snapshot;
  click('play');
  for (const action of ['c', 'ack', 'work', 'propose', 'verify', 'clear']) click(action);
  assert.equal(get('list').children.length, 0);
  assert.match(get('history').textContent, /重大警告/);
  assert.equal(get('motion').dataset.playing, false);
  click('play');
  assert.equal(get('motion').dataset.playing, true);
  click('rewind');

  storage.snapshot = olderSnapshot;
  click('play');
  assert.match(get('alarm').textContent, /安全停止/);
  assert.match(get('history').textContent, /重大警告/);
  assert.equal(get('motion').dataset.playing, false);
});

test('a stale document cannot overwrite a warning newly saved by another document', () => {
  const first = openDemo();
  first.click('fresh');
  first.click('play');
  const second = openDemo(first.storage);
  second.click('fresh');
  second.click('c');
  const snapshot = first.storage.snapshot;

  first.click('a');
  first.click('fresh');
  assert.match(first.get('alarm').textContent, /安全停止/);
  assert.equal(first.get('motion').dataset.playing, false);
  assert.equal(first.storage.snapshot, snapshot);
  assert.match(second.get('list').children[0].textContent, /重大警告/);
});

test('a relevant browser storage event stops current playback on observed journal replacement', () => {
  const { storage, get, click, storageEvent } = openDemo();
  click('fresh');
  click('play');
  storage.snapshot = null;
  storageEvent('another-app');
  assert.equal(get('motion').dataset.playing, true);
  storageEvent('scouter-v7-warning-lab');
  assert.match(get('alarm').textContent, /安全停止/);
  assert.equal(get('motion').dataset.playing, false);
});

test('a malformed saved journal is reported as unknown with no recovered record', () => {
  const { get } = openDemo({ snapshot: '{', failWrites: false });
  assert.match(get('alarm').textContent, /安全停止/);
  assert.equal(get('info').textContent, '現在の警告状態は未確認です。');
});

test('failed critical clearance retains the verified warning as uncleared', () => {
  const { storage, get, click } = openDemo();
  click('fresh');
  for (const action of ['c', 'ack', 'work', 'propose', 'verify']) click(action);
  const snapshot = storage.snapshot;
  storage.failWrites = true;
  click('clear');

  assert.match(get('alarm').textContent, /安全停止.*重大警告/);
  assert.match(get('list').children[0].textContent, /重大警告：解決確認済み（未解除）/);
  assert.doesNotMatch(get('history').textContent, /重大警告/);
  assert.equal(storage.snapshot, snapshot);
  assert.equal(get('motion').dataset.playing, false);
});
