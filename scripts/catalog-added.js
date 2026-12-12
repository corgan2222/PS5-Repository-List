'use strict';

/**
 * The `added` of a catalog entry: the UTC time (ISO 8601, to the second) at which the entry first
 * appeared in the catalog, not the time of its release. The first-seen times live in
 * json/catalog-added.json, `{ "<key>": "<time>" }`, and are committed with the generated files.
 *
 * The key is `payload/<id>` or `package/<id>`. The id does not carry the version: it is the slug of the
 * repository name (plus the asset name when a release holds several assets), or the fixed id of an
 * own asset, so it stays the same from one release to the next. Payloads and packages share ids
 * now and then, hence the prefix. A key stays in the file when its entry disappears: a repository that
 * comes back is not new again.
 */

const keyOf = (kind, entry) => `${kind}/${entry.id}`;

/**
 * Returns the entries with `added` set (placed after `last_update`) and records new keys in `known`.
 * `kind` is "payload" or "package". `known` is changed in place; the caller writes it when `changed`.
 */
function stampAdded(kind, entries, known, now) {
  const stamped = entries.map((entry) => {
    const key = keyOf(kind, entry);
    if (!known[key]) known[key] = now;
    const out = {};
    for (const [name, value] of Object.entries(entry)) {
      if (name === 'added') continue;
      out[name] = value;
      if (name === 'last_update') out.added = known[key];
    }
    if (!('added' in out)) out.added = known[key];
    return out;
  });
  return stamped;
}

module.exports = { stampAdded, keyOf };
