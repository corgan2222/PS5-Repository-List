'use strict';

// node scripts/catalog-updated.test.js
const assert = require('assert');
const { withUpdated } = require('./catalog-updated');

const earlier = new Date('2026-12-10T08:00:00.123Z');
const now = new Date('2026-12-11T13:43:20.999Z');
const catalog = (payloads) => ({ name: 'PS5 Payloads', icons_url: 'payload_icons.json', payloads });
const radio = { id: 'radio', version: 'v0.82', stars: 1 };

// A first build: the build time, second precision, after name and icons_url.
const first = withUpdated(catalog([radio]), null, earlier);
assert.strictEqual(first.updated, '2026-12-10T08:00:00Z');
assert.deepStrictEqual(Object.keys(first), ['name', 'icons_url', 'updated', 'payloads'], 'before the list');

// An hourly run without changes: the same text, so no diff and no commit.
const again = withUpdated(catalog([radio]), first, now);
assert.strictEqual(JSON.stringify(again), JSON.stringify(first), 'unchanged content keeps the date');

// A new version: the date moves.
const changed = withUpdated(catalog([{ ...radio, version: 'v0.83' }]), first, now);
assert.strictEqual(changed.updated, '2026-12-11T13:43:20Z', 'changed content bumps the date');

// Stars alone are statistics: the file changes, its date does not.
const stars = withUpdated(catalog([{ ...radio, stars: 5 }]), first, now);
assert.strictEqual(stars.updated, first.updated, 'stars-only keeps the date');
assert.strictEqual(stars.payloads[0].stars, 5);

// A removed entry, and a package catalog, count as content too.
assert.strictEqual(withUpdated(catalog([]), first, now).updated, '2026-12-11T13:43:20Z');
const packages = withUpdated({ name: 'PS5 Packages', icons_url: 'package_icons.json', packages: [radio] }, null, now);
assert.deepStrictEqual(Object.keys(packages), ['name', 'icons_url', 'updated', 'packages']);

// A previous file without a usable date gets one.
assert.strictEqual(withUpdated(catalog([radio]), { ...catalog([radio]), updated: '' }, now).updated, '2026-12-11T13:43:20Z');
console.log('catalog-updated: ok');
