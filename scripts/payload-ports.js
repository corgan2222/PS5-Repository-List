'use strict';

/**
 * Further ports of a payload besides its main `port`: json/repo-ports.json may give an entry
 * `more: [{ port, purpose, protocol? }]`, the catalog entry gets `ports: [{ port, name }]`.
 * Validated: an integer 1..65535 that is not the main port and not listed twice, a name of 1 to
 * 60 printable characters; at most 8. `ports` is the entry's last key, after the dependency
 * lists (requires, recommends, conflicts, process_names): see appendPorts.
 * A port's protocol (repo-ports.json `protocol`) goes along only when it is not "http": the main
 * port's as `port_protocol` next to `port`, a further port's as `protocol` in its item. Absent = http.
 */

const MAX_PORTS = 8;
const MAX_NAME = 60;
const CONTROL = /[\x00-\x1f\x7f]/;
const PROTOCOL = /^[a-z]{1,10}$/;

/** The protocol to write for a port: a lower-case word that is not "http", else undefined. */
function protocolOf(value) {
  return typeof value === 'string' && PROTOCOL.test(value) && value !== 'http' ? value : undefined;
}

/** `{ port_protocol }` for a repo-ports.json entry whose main port is not http, else {}. */
function portProtocolField(portsEntry) {
  const protocol = protocolOf(portsEntry && portsEntry.protocol);
  return protocol ? { port_protocol: protocol } : {};
}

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
    const protocol = protocolOf(item.protocol);
    out.push(protocol ? { port, name, protocol } : { port, name });
  }
  return out;
}

/** Sets `ports` as the entry's last key (or removes it when there are none). */
function appendPorts(entry, ports) {
  delete entry.ports;
  if (ports && ports.length) entry.ports = ports;
  return entry;
}

module.exports = { extraPorts, appendPorts, portProtocolField, MAX_PORTS, MAX_NAME };
