'use strict';

// node scripts/payload-ports.test.js
const assert = require('assert');
const { extraPorts, appendPorts } = require('./payload-ports');

const bridge = { port: 9161, protocol: 'http', purpose: 'web page with live values and settings', more: [{ port: 9162, purpose: 'screenshots and videos' }] };
assert.deepStrictEqual(extraPorts(bridge), [{ port: 9162, name: 'screenshots and videos' }], 'a further port with its name');
assert.deepStrictEqual(extraPorts({ port: 1 }), [], 'none given');
assert.deepStrictEqual(extraPorts(null), []);

// Validation: port range, the main port, doubles, names, at most 8.
const messy = { port: 744, more: [
  { port: 744, purpose: 'the main port again' }, { port: 0, purpose: 'zero' }, { port: 70000, purpose: 'too high' },
  { port: '755', purpose: 'a string' }, { port: 755, purpose: '  debug async  ' }, { port: 755, purpose: 'twice' },
  { port: 3232, purpose: '' }, { port: 3233, purpose: 'x'.repeat(61) }, { port: 3234, purpose: 'line\nbreak' }, { port: 1010 }, 'text', null,
] };
assert.deepStrictEqual(extraPorts(messy), [{ port: 755, name: 'debug async' }]);
const many = { port: 1, more: Array.from({ length: 10 }, (_, i) => ({ port: 100 + i, purpose: `p${i}` })) };
assert.strictEqual(extraPorts(many).length, 8, 'at most 8');

// The entry's last key, after the dependency lists; an empty list removes it.
const entry = appendPorts({ ports: [], id: 'x', port: 9161, requires: [{ id: 'a' }], process_names: ['x.elf'] }, extraPorts(bridge));
assert.deepStrictEqual(Object.keys(entry), ['id', 'port', 'requires', 'process_names', 'ports']);
assert.ok(!('ports' in appendPorts({ id: 'y', ports: [{ port: 1, name: 'n' }] }, [])));
console.log('payload-ports: ok');
