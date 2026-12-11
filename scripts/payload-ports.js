'use strict';

/**
 * Further ports of a payload besides its main `port`: json/repo-ports.json may give an entry
 * `more: [{ port, purpose, protocol? }]`, the catalog entry gets `ports: [{ port, name }]`.
 * Validated: an integer 1..65535 that is not the main port and not listed twice, a name of 1 to
 * 60 printable characters; at most 8. `ports` is the entry's last key, after the dependency
 * lists (requires, recommends, conflicts, process_names): see appendPorts.
 */

const MAX_PORTS = 8;
const MAX_NAME = 60;
const CONTROL = /[\x00-\x1f\x7f]/;

function extraPorts(portsEntry, log = () => {}) {
  if (!portsEntry || !Array.isArray(portsEntry.more)) return [];
  const out = [];
  for (const item of portsEntry.more) {
    const port = item && item.port;
    const name = item && typeof item.purpose === 'string' ? item.purpose.trim() : '';
    if (!Number.isInteger(port) || port < 1 || port > 65535) { log(`further port dropped (bad port): ${JSON.stringify(item)}`); continue; }
    if (!name || name.length > MAX_NAME || CONTROL.test(name)) { log(`further port dropped (bad name): ${JSON.stringify(item)}`); continue; }
    if (port === portsEntry.port || out.some((p) => p.port === port)) continue;
    if (out.length >= MAX_PORTS) { log(`more than ${MAX_PORTS} further ports, ${port} dropped`); continue; }
    out.push({ port, name });
  }
  return out;
}

/** Sets `ports` as the entry's last key (or removes it when there are none). */
function appendPorts(entry, ports) {
  delete entry.ports;
  if (ports && ports.length) entry.ports = ports;
  return entry;
}

module.exports = { extraPorts, appendPorts, MAX_PORTS, MAX_NAME };
