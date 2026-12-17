const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

const cases = JSON.parse(readFileSync(join(__dirname, 'cases.json'), 'utf8'));

test('offline library matches the canonical case list', () => {
  const html = readFileSync(join(__dirname, 'index.html'), 'utf8');
  const data = html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  assert.ok(data, 'index.html is missing its embedded case list');
  assert.deepEqual(JSON.parse(data[1]), cases);
});

test('case IDs are present and unique', () => {
  const ids = cases.map(entry => entry.id);
  for (const id of ids) assert.ok(typeof id === 'string' && id.trim(), 'missing case ID');
  assert.equal(new Set(ids).size, ids.length, 'duplicate case ID');
});
