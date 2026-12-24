'use strict';

// The pages carry the links and sizes of the current release in the HTML, so
// they work without JavaScript. They have to match the verified snapshot.

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const snapshot = JSON.parse(read('assets/releases/tauri-stable.json'));
const release = Array.isArray(snapshot) ? snapshot[0] : snapshot;
const assets = new Map(release.assets.map((asset) => [asset.browser_download_url, asset]));
const pages = ['index.html', 'downloads.html', 'docs.html', 'bmc/index.html'];
const idsOf = (html) => new Set([...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id));

for (const page of pages) {
  test(`${page} points to files and sections that exist`, () => {
    const html = read(page);
    for (const [, target] of html.matchAll(/ (?:href|src|srcset|poster)="([^"]+)"/g)) {
      if (/^(?:https?:|mailto:|data:)/.test(target)) continue;
      const [file, hash] = target.replace(/\?[^#]*/, '').split('#');
      const place = path.join(root, path.dirname(page), file || path.basename(page));
      const entry = fs.existsSync(place) && fs.statSync(place).isDirectory() ? path.join(place, 'index.html') : place;
      assert.ok(fs.existsSync(entry), target);
      if (hash) assert.ok(idsOf(fs.readFileSync(entry, 'utf8')).has(hash), target);
    }
  });

  // js/site.js only refreshes marked elements. An unmarked version would stay old after the next release.
  test(`${page} marks every version for the script to refresh`, () => {
    const html = read(page);
    const unmarked = html.replace(/ data-(?:version|file="\w+")>[^<]*</g, '><').replace(/<[^>]+>/g, ' ');
    assert.ok(!unmarked.includes(release.tag_name.replace('tauri-v', '')));
    for (const [link] of html.matchAll(/<a [^>]*releases\/(?:download|tag)\/tauri-v[^>]*>/g)) assert.match(link, / data-(?:asset|cta|release-link)\b/);
  });
}

test('the docs index lists every section, in the order of the page', () => {
  const html = read('docs.html');
  const index = html.slice(html.indexOf('id="index"'), html.indexOf('<article class="doc">'));
  const listed = [...index.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id);
  const sections = [...html.slice(html.indexOf('<article class="doc">')).matchAll(/<section id="([^"]+)"/g)].map(([, id]) => id);
  assert.deepEqual(listed, sections);
});

for (const page of ['index.html', 'downloads.html']) {
  test(`${page} links to files of the snapshot`, () => {
    const links = read(page).match(/https:\/\/github\.com\/natharuc\/datapyn\/releases\/download\/[^"]+/g) || [];
    assert.ok(links.length > 0);
    links.forEach((link) => assert.ok(assets.has(link), link));
  });

  test(`${page} shows the version and the sizes of the snapshot`, () => {
    const html = read(page);
    const version = release.tag_name.replace('tauri-v', '');
    for (const [, shown] of html.matchAll(/data-version>([^<]+)</g)) assert.equal(shown, version);

    const links = new Map([...html.matchAll(/data-asset="(\w+)"[^>]*href="([^"]+)"/g)].map(([, key, url]) => [key, url]));
    const sizes = [...html.matchAll(/data-size="(\w+)">([^<]+)</g)];
    assert.ok(sizes.length > 0);
    for (const [, key, shown] of sizes) {
      assert.equal(shown, `${Math.round(assets.get(links.get(key)).size / 1048576)} MB`, key);
    }
  });
}
