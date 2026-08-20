const test = require('node:test');
const assert = require('node:assert');
const { products } = require('../js/products.js');

test('catalog is shared with the server', () => {
    assert.ok(Array.isArray(products));
    assert.strictEqual(products.length, 126);
});

test('every product has the fields pricing depends on', () => {
    for (const p of products) {
        assert.strictEqual(typeof p.id, 'number', `id on ${p.name}`);
        assert.strictEqual(typeof p.originalPrice, 'number', `price on ${p.name}`);
        assert.ok(p.originalPrice > 0, `positive price on ${p.name}`);
        assert.strictEqual(typeof p.name, 'string');
    }
});

test('product ids are unique', () => {
    const ids = new Set(products.map((p) => p.id));
    assert.strictEqual(ids.size, products.length);
});
