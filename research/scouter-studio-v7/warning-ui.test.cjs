const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const html = readFileSync(join(__dirname, 'Scouter-Studio-V7.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];

function openDemo() {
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
  let stored = null;
  const controls = { failWrites: false, confirm: true };
  const localStorage = {
    getItem: () => stored,
    setItem(_key, value) {
      if (controls.failWrites) throw new Error('Storage unavailable');
      stored = value;
    },
  };
  const context = vm.createContext({ document, localStorage, Option: class {}, confirm: () => controls.confirm });
  for (const [, source] of scripts) vm.runInContext(source, context);
  return { controls, get, click: id => get(id).onclick() };
}

test('a failed warning write retains the warning and stops playback after reload', () => {
  const { controls, get, click } = openDemo();
  click('fresh');
  controls.failWrites = true;
  click('c');
  assert.match(get('alarm').textContent, /安全停止/);
  controls.failWrites = false;
  click('reload');
  click('play');
  assert.match(get('alarm').textContent, /安全停止/);
  assert.match(get('list').children[0].textContent, /重大警告/);
  assert.equal(get('motion').dataset.playing, false);
});

test('only a confirmed and persisted fresh trial clears warnings after a write failure', () => {
  const { controls, get, click } = openDemo();
  click('fresh');
  controls.failWrites = true;
  click('c');
  click('fresh');
  assert.match(get('list').children[0].textContent, /重大警告/);

  controls.failWrites = false;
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
