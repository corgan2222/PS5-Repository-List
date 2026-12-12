'use strict';

// node scripts/catalog-added.test.js
const assert = require('assert');
const { stampAdded } = require('./catalog-added');

const T0 = '2026-12-01T00:00:00Z';
const NOW = '2026-12-12T10:00:00Z';
const radio = { id: 'radio', version: 'v0.82', last_update: '2026-12-10' };

// A known key keeps its time; `added` sits after last_update.
let known = { 'payload/radio': T0 };
let out = stampAdded('payload', [radio], known, NOW);
assert.strictEqual(out[0].added, T0);
assert.deepStrictEqual(Object.keys(out[0]), ['id', 'version', 'last_update', 'added']);

// A new key gets the build time and is recorded.
out = stampAdded('payload', [radio, { id: 'fresh', last_update: '2026-12-12' }], known, NOW);
assert.strictEqual(out[1].added, NOW);
assert.strictEqual(known['payload/fresh'], NOW);

// A vanished entry keeps its key; coming back is not new.
out = stampAdded('payload', [radio], known, '2026-12-20T00:00:00Z');
assert.strictEqual(known['payload/fresh'], NOW);
out = stampAdded('payload', [{ id: 'fresh' }], known, '2026-12-21T00:00:00Z');
assert.strictEqual(out[0].added, NOW);

// Nothing new: the record is unchanged (same text, so the file is not written again).
const before = JSON.stringify(known);
stampAdded('payload', [radio], known, '2027-01-01T00:00:00Z');
assert.strictEqual(JSON.stringify(known), before);

// A version bump keeps the key and the time; payload and package ids do not collide.
out = stampAdded('payload', [{ ...radio, version: 'v0.83' }], known, '2027-01-01T00:00:00Z');
assert.strictEqual(out[0].added, T0);
out = stampAdded('package', [{ id: 'radio' }], known, NOW);
assert.strictEqual(out[0].added, NOW);
assert.strictEqual(known['package/radio'], NOW);
console.log('catalog-added: ok');
