'use strict';

/**
 * Dependencies between catalog entries: `requires` (needed) and `recommends` (useful).
 * Sources: the project's own ps5-payload.json (cached by update-db.js) and the curated
 * json/payload-deps.json. Per level, a curated level replaces the project's level as a whole.
 * Order of work: merge, validate, resolve repo+file to an id, drop self references, cap at MAX_DEPS.
 */

const LEVELS = ['requires', 'recommends'];
const MAX_DEPS = 8;
const MAX_NOTE = 160;
const RE = {
  id: /^[a-z0-9._-]{1,127}$/,
  repo: /^[A-Za-z0-9_.-]{1,39}\/[A-Za-z0-9_.-]{1,100}$/,
  file: /^[^/\\\x00-\x1f\x7f]{1,127}$/,
  min_version: /^[A-Za-z0-9._+-]{1,31}$/
};
const CONTROL = /[\x00-\x1f\x7f]/;

/** Asset file name glob: only `*` is a wildcard, case-insensitive. */
const globMatch = (glob, name) => new RegExp(
  `^${String(glob).split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`, 'i'
).test(String(name));

/** The first item of a project file whose `file` glob matches the asset name, or null. */
const projectItemFor = (file, assetName) =>
  (file && Array.isArray(file.payloads) ? file.payloads : [])
    .find((item) => item && typeof item.file === 'string' && globMatch(item.file, assetName)) || null;

/** Start with the project's levels; each level the curated entry declares replaces the project's one. */
function mergeLevels(project, curated) {
  const out = {};
  for (const level of LEVELS) {
    const src = curated && Object.hasOwn(curated, level) ? curated : project;
    if (src && src[level] !== undefined) out[level] = src[level];
  }
  return out;
}

/** A clean dependency object (known keys only, fixed key order), or a string saying why it is malformed. */
function cleanDep(dep) {
  if (!dep || typeof dep !== 'object' || Array.isArray(dep)) return 'not an object';
  const out = {};
  for (const key of ['id', 'repo', 'file', 'min_version']) {
    if (dep[key] === undefined) continue;
    if (typeof dep[key] !== 'string' || !RE[key].test(dep[key])) return `bad ${key}`;
    out[key] = dep[key];
  }
  if (!out.id && !out.repo) return 'needs id or repo';
  if (out.file && !out.repo) return 'file without repo';
  if (dep.order !== undefined) {
    if (dep.order !== 'before' && dep.order !== 'after') return 'bad order';
    out.order = dep.order;
  }
  if (dep.note !== undefined) {
    if (typeof dep.note !== 'string' || CONTROL.test(dep.note)) return 'bad note';
    const note = dep.note.trim().slice(0, MAX_NOTE).trim();
    if (note) out.note = note;
  }
  return out;
}

/** The id of the one catalog entry built from `repo` whose filename matches `file`; null if none or several. */
function resolveId(dep, catalog, warn) {
  const repoOf = (e) => String(e.source || e.url || '').toLowerCase().split('/').slice(3, 5).join('/');
  const hits = catalog.filter((e) => repoOf(e) === dep.repo.toLowerCase() && (!dep.file || globMatch(dep.file, e.filename)));
  if (hits.length > 1) warn(`${dep.repo}${dep.file ? ` ${dep.file}` : ''} matches ${hits.length} entries, no id added`);
  return hits.length === 1 ? hits[0].id : null;
}

/**
 * `{ requires?, recommends? }` for one catalog entry, ready to be written last into it.
 * project: the matching item of the project's ps5-payload.json; curated: its payload-deps.json entry;
 * catalog: all entries being built (for repo+file resolution).
 */
function dependenciesFor(entryId, project, curated, catalog, log = console.warn) {
  const warn = (msg) => log(`deps of ${entryId}: ${msg}`);
  const merged = mergeLevels(project, curated);
  const out = {};
  let room = MAX_DEPS;
  for (const level of LEVELS) {
    if (merged[level] === undefined) continue;
    if (!Array.isArray(merged[level])) {
      warn(`${level} is not an array, ignored`);
      continue;
    }
    const list = [];
    for (const raw of merged[level]) {
      let dep = cleanDep(raw);
      if (typeof dep === 'string') {
        warn(`${level} entry dropped (${dep}): ${JSON.stringify(raw)}`);
        continue;
      }
      if (!dep.id) {
        const id = resolveId(dep, catalog, warn);
        if (id) dep = { id, ...dep };
      }
      if (dep.id === entryId) {
        warn(`${level} entry points to the entry itself, dropped`);
        continue;
      }
      if (room === 0) {
        warn(`more than ${MAX_DEPS} dependencies, ${level} entry dropped`);
        continue;
      }
      room--;
      list.push(dep);
    }
    if (list.length) out[level] = list;
  }
  return out;
}

/* Payload Manager up to 0.5.x finds an entry's id by a text search for the first "id" in the entry
 * object, so the dependency levels (whose objects carry "id" too) must be the entry's last keys. */
function appendDependencies(entry, deps) {
  for (const level of LEVELS) delete entry[level];
  return Object.assign(entry, deps);
}

module.exports = { globMatch, projectItemFor, mergeLevels, cleanDep, dependenciesFor, appendDependencies, MAX_DEPS, MAX_NOTE };
