'use strict';

/**
 * The top-level `updated` of a generated catalog: when its content last changed, UTC, ISO 8601 to
 * the second ("2026-12-11T13:43:00Z"). The hourly build writes every file again; a file whose
 * content is the same as before keeps its old `updated`, so a run without changes leaves no diff.
 * Repository statistics (`stars`) do not count as content: they change with every run and say
 * nothing about the list, the same way the commit message treats a stars-only run.
 * `updated` sits after `name` and `icons_url`, before the list: a string member like those two,
 * which every Payload Manager skips while it looks for "payloads".
 */

const STATISTICS = ['stars'];
const LISTS = ['payloads', 'packages'];

const isoSecond = (date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

/** The catalog without `updated` and without statistics, as text for a comparison. */
function contentOf(catalog) {
  if (!catalog || typeof catalog !== 'object') return null;
  const copy = {};
  for (const [key, value] of Object.entries(catalog)) {
    if (key === 'updated') continue;
    copy[key] = LISTS.includes(key) && Array.isArray(value)
      ? value.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const clean = { ...item };
        for (const stat of STATISTICS) delete clean[stat];
        return clean;
      })
      : value;
  }
  return JSON.stringify(copy);
}

/**
 * `catalog` with `updated` placed after name and icons_url: the previous file's date when the
 * content is unchanged, else `now`.
 */
function withUpdated(catalog, previous, now = new Date()) {
  const keep = previous && typeof previous.updated === 'string' && previous.updated &&
    contentOf(previous) === contentOf(catalog);
  const updated = keep ? previous.updated : isoSecond(now);
  const out = {};
  for (const [key, value] of Object.entries(catalog)) {
    if (key === 'updated') continue;
    if (LISTS.includes(key) && !('updated' in out)) out.updated = updated;
    out[key] = value;
  }
  if (!('updated' in out)) out.updated = updated;
  return out;
}

module.exports = { withUpdated, contentOf, isoSecond };
