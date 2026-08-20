const test = require('node:test');
const assert = require('node:assert');
const { json, parseJsonBody, guardMethod } = require('../netlify/functions/_lib/http.js');

test('json builds a Netlify response', () => {
    const r = json(201, { ok: true });
    assert.strictEqual(r.statusCode, 201);
    assert.strictEqual(r.headers['Content-Type'], 'application/json');
    assert.deepStrictEqual(JSON.parse(r.body), { ok: true });
});

test('json sets no-store so orders are never cached', () => {
    assert.match(json(200, {}).headers['Cache-Control'], /no-store/);
});

test('json merges extra headers', () => {
    const r = json(200, {}, { 'X-Test': 'yes' });
    assert.strictEqual(r.headers['X-Test'], 'yes');
    assert.strictEqual(r.headers['Content-Type'], 'application/json');
});

test('parseJsonBody reads a plain body', () => {
    assert.deepStrictEqual(parseJsonBody({ body: '{"a":1}' }), { a: 1 });
});

test('parseJsonBody decodes base64 bodies', () => {
    const event = { body: Buffer.from('{"a":2}').toString('base64'), isBase64Encoded: true };
    assert.deepStrictEqual(parseJsonBody(event), { a: 2 });
});

test('parseJsonBody rejects malformed json', () => {
    assert.throws(() => parseJsonBody({ body: 'not json' }), (e) => e.code === 'BAD_JSON');
});

test('parseJsonBody rejects an empty body', () => {
    assert.throws(() => parseJsonBody({ body: '' }), (e) => e.code === 'BAD_JSON');
    assert.throws(() => parseJsonBody({}), (e) => e.code === 'BAD_JSON');
});

test('parseJsonBody rejects a non-object payload', () => {
    assert.throws(() => parseJsonBody({ body: '"a string"' }), (e) => e.code === 'BAD_JSON');
    assert.throws(() => parseJsonBody({ body: '[1,2]' }), (e) => e.code === 'BAD_JSON');
});

test('guardMethod passes the right verb and blocks others', () => {
    assert.strictEqual(guardMethod({ httpMethod: 'POST' }, 'POST'), null);
    const blocked = guardMethod({ httpMethod: 'GET' }, 'POST');
    assert.strictEqual(blocked.statusCode, 405);
    assert.strictEqual(blocked.headers.Allow, 'POST');
});
