const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');

const html = readFileSync(join(__dirname, 'index.html'), 'utf8');
const cases = JSON.parse(readFileSync(join(__dirname, 'cases.json'), 'utf8'));

const checks = `
<script>
(() => {
  const check = (condition, label) => {
    if (!condition) throw new Error(label);
  };
  const rows = () => [...document.querySelectorAll('#list article')];
  const query = document.querySelector('#q');
  const category = document.querySelector('#c');

  try {
    check(rows().length === EXPECTED_COUNT, 'initial case count');
    query.value = ' ds-0001 ';
    query.dispatchEvent(new Event('input'));
    check(rows().length === 1 && rows()[0].id === 'DS-0001', 'case-insensitive ID search');
    query.value = 'no-such-design-library-case';
    query.dispatchEvent(new Event('input'));
    check(rows().length === 0, 'empty results');

    query.value = '';
    query.dispatchEvent(new Event('input'));
    category.selectedIndex = 1;
    category.dispatchEvent(new Event('change'));
    check(rows().length > 0 && rows().every(row =>
      row.querySelector('small').textContent.split(' / ')[1] === category.value
    ), 'category filter');

    category.selectedIndex = 0;
    category.dispatchEvent(new Event('change'));
    check(rows().length === EXPECTED_COUNT, 'clearing the filter');
    document.documentElement.dataset.testResult = 'PASS';
  } catch (error) {
    document.documentElement.dataset.testResult = 'FAIL: ' + error.message;
  }
})();
</script>
`.replaceAll('EXPECTED_COUNT', String(cases.length));

test('the offline library renders and filters cases in Chrome', () => {
  const directory = mkdtempSync(join(tmpdir(), 'vpl-design-library-'));
  try {
    const fixture = join(directory, 'index.html');
    assert.ok(html.includes('</html>'), 'missing closing HTML tag');
    writeFileSync(fixture, html.replace('</html>', checks + '</html>'));
    const result = spawnSync(process.env.CHROME_BIN || 'google-chrome', [
      '--headless',
      '--disable-gpu',
      '--disable-background-networking',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${join(directory, 'profile')}`,
      '--dump-dom',
      pathToFileURL(fixture).href,
    ], { encoding: 'utf8', timeout: 30_000 });

    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr);
    const outcome = result.stdout.match(/<html\b[^>]*data-test-result="([^"]+)"/);
    assert.equal(outcome?.[1], 'PASS');
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
