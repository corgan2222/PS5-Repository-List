'use strict';

// node scripts/latest-release.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { toLatestRelease } = require('./update-db');

const rel = (tag, extra) => Object.assign({ id: tag.length, tag_name: tag, assets: [] }, extra);
const list = [rel('v0.84', { prerelease: true }), rel('v0.84-draft', { draft: true }), rel('v0.83')];

// Every repository keeps what GitHub lists first, a pre-release included: the catalog never changes a foreign
// repository's choice.
assert.strictEqual(toLatestRelease(list).tagName, 'v0.84');
assert.strictEqual(toLatestRelease([rel('v0.2', { prerelease: true })]).tagName, 'v0.2');
// A repository marked stableOnly gets its newest release that is neither a pre-release nor a draft.
assert.strictEqual(toLatestRelease(list, true).tagName, 'v0.83');
assert.strictEqual(toLatestRelease([rel('v0.84'), rel('v0.83')], true).tagName, 'v0.84');
assert.strictEqual(toLatestRelease([rel('v0.1', { prerelease: true })], true), null);
assert.strictEqual(toLatestRelease([]), null);
assert.strictEqual(toLatestRelease(null, true), null);

// Only the owner's own repositories opt in.
const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../json/repos-config.json'), 'utf8'));
for (const r of config.repos.filter((x) => x.stableOnly !== undefined)) {
  assert.strictEqual(r.stableOnly, true, `${r.url}: stableOnly is true or absent`);
  assert.ok(/github\.com\/corgan2222\//i.test(r.url), `${r.url}: stableOnly belongs to the owner's own repositories only`);
}

console.log('latest-release ok');
