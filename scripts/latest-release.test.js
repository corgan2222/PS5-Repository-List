'use strict';

// node scripts/latest-release.test.js
const assert = require('assert');
const { toLatestRelease } = require('./update-db');

const rel = (tag, extra) => Object.assign({ id: tag.length, tag_name: tag, assets: [] }, extra);

// A pre-release and a draft newer than the last release: the catalog keeps offering the release.
assert.strictEqual(toLatestRelease([rel('v0.84', { prerelease: true }), rel('v0.84-draft', { draft: true }), rel('v0.83')]).tagName, 'v0.83');
// The newest release when nothing newer is a test version.
assert.strictEqual(toLatestRelease([rel('v0.84'), rel('v0.83')]).tagName, 'v0.84');
// A repository that publishes everything as a pre-release keeps its newest one; drafts never count.
assert.strictEqual(toLatestRelease([rel('v0.2', { prerelease: true }), rel('v0.1', { prerelease: true })]).tagName, 'v0.2');
assert.strictEqual(toLatestRelease([rel('v0.3', { draft: true })]), null);
assert.strictEqual(toLatestRelease([]), null);
assert.strictEqual(toLatestRelease(null), null);

console.log('latest-release ok');
