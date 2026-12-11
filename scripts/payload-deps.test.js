'use strict';

// node scripts/payload-deps.test.js
const assert = require('assert');
const { globMatch, projectItemFor, mergeLevels, cleanDep, dependenciesFor, appendDependencies } = require('./payload-deps');

const quiet = () => {};
const warnings = [];
const collect = (msg) => warnings.push(msg);
const entry = (id, repo, filename) => ({ id, filename, source: `https://github.com/${repo}/releases` });
const catalog = [
  entry('radio', 'corgan2222/ps5-free-radio-fm', 'gta6-free-radio-fm.elf'),
  entry('mvfg', 'corgan2222/ps5-free-radio-fm', 'auto-mvfg120_custom_0.10.elf'),
  entry('kstuff', 'EchoStretch/kstuff', 'kstuff.elf')
];

// glob matching: only * is a wildcard, case-insensitive, whole name
assert.ok(globMatch('*.elf', 'Radio.ELF'), 'case-insensitive');
assert.ok(globMatch('auto-mvfg120*.elf', 'auto-mvfg120_custom_0.10.elf'), 'prefix glob');
assert.ok(!globMatch('*.elf', 'radio.elf.zip'), 'whole name');
assert.ok(!globMatch('a?c.elf', 'abc.elf') && globMatch('a?c.elf', 'a?c.elf'), '? is literal');
assert.ok(!globMatch('a.elf', 'abelf'), '. is literal');
assert.deepStrictEqual(projectItemFor({ payloads: [{ file: 'x*.elf', n: 1 }, { file: '*.elf', n: 2 }] }, 'radio.elf'), { file: '*.elf', n: 2 }, 'first matching item');
assert.strictEqual(projectItemFor(null, 'radio.elf'), null, 'no project file');

// merge: a curated level replaces the project's level as a whole; an empty curated level removes it
const project = { requires: [{ id: 'a' }], recommends: [{ id: 'b' }, { id: 'c' }] };
assert.deepStrictEqual(mergeLevels(project, { recommends: [{ id: 'd' }] }), { requires: [{ id: 'a' }], recommends: [{ id: 'd' }] }, 'replace per level');
assert.deepStrictEqual(mergeLevels(project, { requires: [] }), { requires: [], recommends: [{ id: 'b' }, { id: 'c' }] }, 'empty array removes');
assert.deepStrictEqual(dependenciesFor('x', project, { requires: [] }, catalog, quiet), { recommends: [{ id: 'b' }, { id: 'c' }] }, 'empty levels are not written');
assert.deepStrictEqual(mergeLevels(null, { requires: [{ id: 'a' }] }), { requires: [{ id: 'a' }] }, 'curated only');

// validation
assert.strictEqual(cleanDep({ id: 'Bad ID' }), 'bad id');
assert.strictEqual(cleanDep({ id: 'x'.repeat(128) }), 'bad id');
assert.strictEqual(cleanDep({ repo: 'no-slash' }), 'bad repo');
assert.strictEqual(cleanDep({ repo: 'a/b/c' }), 'bad repo');
assert.strictEqual(cleanDep({ id: 'a', file: '*.elf' }), 'file without repo');
assert.strictEqual(cleanDep({ repo: 'a/b', file: 'dir/x.elf' }), 'bad file');
assert.strictEqual(cleanDep({ min_version: '1.0' }), 'needs id or repo');
assert.strictEqual(cleanDep({ id: 'a', min_version: '1 0' }), 'bad min_version');
assert.strictEqual(cleanDep({ id: 'a', order: 'later' }), 'bad order');
assert.strictEqual(cleanDep({ id: 'a', note: 'line\nbreak' }), 'bad note');
assert.strictEqual(cleanDep('a'), 'not an object');
assert.deepStrictEqual(cleanDep({ id: 'a', order: 'after' }), { id: 'a', order: 'after' }, 'order after');
assert.deepStrictEqual(cleanDep({ id: 'a', order: 'before' }), { id: 'a', order: 'before' }, 'order before');
assert.strictEqual(cleanDep({ id: 'a', note: ` ${'n'.repeat(200)} ` }).note.length, 160, 'overlong note cut to 160');
assert.deepStrictEqual(cleanDep({ id: 'a', url: 'http://x', extra: 1 }), { id: 'a' }, 'unknown keys dropped');
assert.deepStrictEqual(
  dependenciesFor('x', { requires: [{ id: 'ok' }, { id: 'BAD' }] }, null, catalog, quiet),
  { requires: [{ id: 'ok' }] }, 'a malformed dependency is dropped, the rest stays');
assert.deepStrictEqual(dependenciesFor('radio', { requires: [{ id: 'radio' }, { id: 'kstuff' }] }, null, catalog, quiet), { requires: [{ id: 'kstuff' }] }, 'self reference dropped');
const many = Array.from({ length: 6 }, (_, i) => ({ id: `d${i}` }));
const capped = dependenciesFor('x', { requires: many, recommends: many }, null, catalog, quiet);
assert.strictEqual(capped.requires.length, 6, 'requires counted first');
assert.strictEqual(capped.recommends.length, 2, 'at most 8 in total');

// repo+file resolution
assert.deepStrictEqual(
  dependenciesFor('radio', null, { recommends: [{ repo: 'CORGAN2222/PS5-Free-Radio-FM', file: 'AUTO-MVFG120*.elf', min_version: '0.10' }] }, catalog, quiet),
  { recommends: [{ id: 'mvfg', repo: 'CORGAN2222/PS5-Free-Radio-FM', file: 'AUTO-MVFG120*.elf', min_version: '0.10' }] }, 'one match adds the id, case-insensitive');
warnings.length = 0;
assert.deepStrictEqual(
  dependenciesFor('kstuff', null, { requires: [{ repo: 'corgan2222/ps5-free-radio-fm' }] }, catalog, collect),
  { requires: [{ repo: 'corgan2222/ps5-free-radio-fm' }] }, 'several matches add no id');
assert.ok(warnings.some((w) => /matches 2 entries/.test(w)), 'and warn');
assert.deepStrictEqual(
  dependenciesFor('radio', null, { requires: [{ id: 'own', repo: 'EchoStretch/kstuff' }] }, catalog, quiet),
  { requires: [{ id: 'own', repo: 'EchoStretch/kstuff' }] }, 'an explicit id is kept');
assert.deepStrictEqual(dependenciesFor('radio', null, { requires: [{ repo: 'corgan2222/ps5-free-radio-fm', file: 'gta6*' }] }, catalog, quiet), {}, 'resolved to itself: dropped');

// key order: the levels are the entry's last keys, the first "id" in the text is the entry's own
const written = appendDependencies({ requires: [], id: 'radio', name: 'Radio', url: 'u', icon_key: 'k' },
  dependenciesFor('radio', { requires: [{ id: 'kstuff' }] }, { recommends: [{ id: 'mvfg' }] }, catalog, quiet));
assert.deepStrictEqual(Object.keys(written), ['id', 'name', 'url', 'icon_key', 'requires', 'recommends'], 'levels last');
const text = JSON.stringify(written, null, 2);
assert.strictEqual(/"id": "([^"]*)"/.exec(text)[1], 'radio', 'first "id" is the entry id');
// conflicts: same references without order and min_version, a cap of their own; process names: kernel names only
const many8 = Array.from({ length: 8 }, (_, i) => ({ id: `d${i}` }));
const both = dependenciesFor('mvfg', null, {
  requires: many8,
  conflicts: [{ repo: 'EchoStretch/kstuff', file: 'kstuff.elf', order: 'after', min_version: '1', note: 'only one' }, { id: 'mvfg' }],
  process_names: ['auto-ps5-mvfg.elf', 'ps5-mvfg.elf', 'ps5-mvfg.elf', 'bad name', 7, 'x'.repeat(32)]
}, catalog, quiet);
assert.strictEqual(both.requires.length, 8, 'eight requires');
assert.deepStrictEqual(both.conflicts, [{ id: 'kstuff', repo: 'EchoStretch/kstuff', file: 'kstuff.elf', note: 'only one' }], 'conflict cleaned, resolved, self dropped');
assert.deepStrictEqual(both.process_names, ['auto-ps5-mvfg.elf', 'ps5-mvfg.elf'], 'process names validated and deduplicated');
const ordered = appendDependencies({ conflicts: [], id: 'mvfg', icon_key: 'k' }, both);
assert.deepStrictEqual(Object.keys(ordered), ['id', 'icon_key', 'requires', 'conflicts', 'process_names'], 'conflicts and process names come last');
console.log('payload-deps: ok');
