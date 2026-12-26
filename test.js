/* Run with: node test.js */
const assert = require('assert');
const T = require('./core.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (err) { console.error('FAIL ' + name); console.error('     ' + err.message); process.exitCode = 1; }
}

test('one header per line', () => {
  assert.deepStrictEqual(T.splitHeaderList('name\nemail\nphone'), ['name', 'email', 'phone']);
});

test('headers on one comma line', () => {
  assert.deepStrictEqual(T.splitHeaderList('name, email, phone'), ['name', 'email', 'phone']);
});

test('headers on one semicolon line', () => {
  assert.deepStrictEqual(T.splitHeaderList('name; email; phone'), ['name', 'email', 'phone']);
});

test('blank lines are skipped', () => {
  assert.deepStrictEqual(T.splitHeaderList('name\n\n\nemail\n'), ['name', 'email']);
});

test('a trailing comma on a line is dropped', () => {
  assert.deepStrictEqual(T.splitHeaderList('name,\nemail,'), ['name', 'email']);
});

test('spaces around a header are trimmed', () => {
  assert.deepStrictEqual(T.buildTemplate(['  name  ']).headers, ['name']);
});

test('an empty header is dropped', () => {
  assert.deepStrictEqual(T.buildTemplate(['name', '', '  ']).headers, ['name']);
});

test('no headers is refused with a reason', () => {
  const out = T.buildTemplate(['', ' ']);
  assert.strictEqual(out.reason, 'no headers to work with');
  assert.strictEqual(out.count, 0);
});

test('the header row is the only row by default', () => {
  const out = T.buildTemplate(['name', 'email']);
  assert.strictEqual(out.rows.length, 1);
  assert.strictEqual(out.text.replace(/^\uFEFF/, '').trim(), 'name,email');
});

test('a second row of examples is added when one is given', () => {
  const out = T.buildTemplate(['name', 'email'], { examples: ['Ana', 'ana@example.com'] });
  assert.strictEqual(out.rows.length, 2);
  assert.deepStrictEqual(out.rows[1], ['Ana', 'ana@example.com']);
});

test('an empty examples row is not added', () => {
  const out = T.buildTemplate(['name'], { examples: ['', '  '] });
  assert.strictEqual(out.rows.length, 1);
});

test('example values line up with their headers', () => {
  const out = T.buildTemplate(['name', 'email', 'city'], { examples: ['', 'ana@example.com', 'Amman'] });
  assert.deepStrictEqual(out.rows[1], ['', 'ana@example.com', 'Amman']);
});

test('a repeated header is renamed and reported', () => {
  const out = T.buildTemplate(['email', 'name', 'email']);
  assert.deepStrictEqual(out.headers, ['email', 'name', 'email 2']);
  assert.deepStrictEqual(out.duplicates, ['email']);
});

test('header order is kept', () => {
  assert.deepStrictEqual(T.buildTemplate(['z', 'a', 'm']).headers, ['z', 'a', 'm']);
});

test('capitals are kept as typed', () => {
  assert.deepStrictEqual(T.buildTemplate(['Customer ID']).headers, ['Customer ID']);
});

test('the count is the number of headers', () => {
  assert.strictEqual(T.buildTemplate(['a', 'b', 'c']).count, 3);
});

test('a byte order mark is written for Excel by default', () => {
  assert.strictEqual(T.buildTemplate(['name']).text.charAt(0), '\uFEFF');
});

test('the byte order mark can be turned off', () => {
  assert.strictEqual(T.buildTemplate(['name'], { bom: false }).text.charAt(0), 'n');
});

test('a semicolon file is written with semicolons', () => {
  const out = T.buildTemplate(['name', 'email'], { delimiter: 'semicolon', bom: false });
  assert.strictEqual(out.text.trim(), 'name;email');
});

test('a tab file is written with tabs', () => {
  const out = T.buildTemplate(['name', 'email'], { delimiter: 'tab', bom: false });
  assert.strictEqual(out.text.trim(), 'name\temail');
});

test('a header holding the delimiter is quoted', () => {
  const out = T.buildTemplate(['name', 'last, first'], { bom: false });
  assert.ok(out.text.indexOf('"last, first"') > -1);
});

test('every field can be quoted', () => {
  const out = T.buildTemplate(['name', 'email'], { quoteAll: true, bom: false });
  assert.strictEqual(out.text.trim(), '"name","email"');
});

test('lines end with CRLF for Excel', () => {
  assert.ok(T.buildTemplate(['a', 'b'], { bom: false }).text.indexOf('\r\n') > -1);
});

test('the header row of an existing file can be lifted out', () => {
  assert.deepStrictEqual(T.headersFromFile('name,email\nAna,ana@example.com'), ['name', 'email']);
});

test('a semicolon file gives up its headers too', () => {
  assert.deepStrictEqual(T.headersFromFile('name;email\nAna;ana@example.com'), ['name', 'email']);
});

test('a quoted header with a comma survives the lift', () => {
  assert.deepStrictEqual(T.headersFromFile('"last, first",email'), ['last, first', 'email']);
});

test('an empty file gives no headers', () => {
  assert.deepStrictEqual(T.headersFromFile(''), []);
});

test('a round trip through the parser gives the same headers', () => {
  const out = T.buildTemplate(['name', 'email'], { bom: false });
  assert.deepStrictEqual(T.headersFromFile(out.text), ['name', 'email']);
});

test('reads a UTF-16 file the way Excel writes one for Arabic', () => {
  const text = '\u0627\u0644\u0627\u0633\u0645';
  const bytes = new Uint8Array(2 + text.length * 2);
  bytes[0] = 0xFF; bytes[1] = 0xFE;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes[2 + i * 2] = code & 0xFF;
    bytes[3 + i * 2] = code >> 8;
  }
  const out = T.decodeBytes(bytes);
  assert.strictEqual(out.encoding, 'utf-16le');
  assert.strictEqual(out.text, text);
});

test('still guesses Windows-1256 for a page of Arabic bytes', () => {
  const out = T.decodeBytes(new Uint8Array([0xE3, 0xCD, 0xE3, 0xCF]));
  assert.strictEqual(out.encoding, 'windows-1256');
  assert.strictEqual(out.text, '\u0645\u062D\u0645\u062F');
});

console.log('\n' + passed + ' checks passed');
if (passed !== 30) { console.error('expected 30 checks, ran ' + passed); process.exitCode = 1; }
