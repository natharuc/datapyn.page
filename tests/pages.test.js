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
