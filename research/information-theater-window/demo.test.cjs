const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');

const demo = readFileSync(join(__dirname, 'demo.html'), 'utf8');
const checks = `
<script>
(() => {
  const get = id => document.getElementById(id);
  const check = (condition, label) => {
    if (!condition) throw new Error(label);
  };
  const panel = get('win');
  const status = get('status');
  const visible = get('visible');

  try {
    get('states').lastElementChild.click();
    check(status.textContent.includes('不一致'), 'select mismatch');
    visible.click();
    check(getComputedStyle(panel).display === 'none', 'hide the panel');
    check(status.textContent.includes('不一致'), 'retain the warning while hidden');
    visible.click();

    const position = get('pos');
    for (const corner of ['tl', 'tr', 'bl', 'br']) {
      position.value = corner;
      position.dispatchEvent(new Event('change'));
      check(panel.classList.contains(corner), 'move to ' + corner);
    }

    const size = get('size');
    size.value = '140px';
    size.dispatchEvent(new Event('change'));
    const narrowPanel = panel.getBoundingClientRect().width;
    size.value = '300px';
    size.dispatchEvent(new Event('change'));
    check(panel.getBoundingClientRect().width > narrowPanel, 'resize panel');
    check(document.documentElement.scrollWidth <= innerWidth, 'no horizontal page overflow');

    const editor = document.querySelector('textarea');
    editor.focus();
    check(document.activeElement === editor, 'editor remains focusable');
    const oldWave = get('waveOld').getAttribute('points');
    const newWave = get('waveNew').getAttribute('points');
    check(oldWave && newWave && oldWave !== newWave, 'distinct waveforms with points');
    document.documentElement.dataset.testResult = 'PASS at ' + innerWidth;
  } catch (error) {
    document.documentElement.dataset.testResult = 'FAIL: ' + error.message;
  }
})();
</script>
`;
const page = demo.replace('</html>', checks + '</html>');
const srcdoc = page.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

test('warnings and the floating panel work at 320 and 1280 CSS pixels', () => {
  const directory = mkdtempSync(join(tmpdir(), 'vpl-information-theater-'));
  try {
    const path = join(directory, 'fixture.html');
    const widths = [320, 1280];
    const frames = widths.map(width => `
      <iframe width="${width}" height="900" srcdoc="${srcdoc}"
        onload="this.dataset.result = this.contentDocument.documentElement.dataset.testResult">
      </iframe>
    `).join('');
    writeFileSync(path, '<!doctype html><html lang="en"><body>' + frames + '</body></html>');
    const result = spawnSync(process.env.CHROME_BIN || 'google-chrome', [
      '--headless',
      '--disable-gpu',
      '--disable-background-networking',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${join(directory, 'profile')}`,
      '--dump-dom',
      pathToFileURL(path).href,
    ], { encoding: 'utf8', timeout: 30_000 });

    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr);
    const outcomes = [...result.stdout.matchAll(/data-result="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(outcomes, widths.map(width => 'PASS at ' + width));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
