const test = require('node:test');
const assert = require('node:assert');
const { priceOrder, DISCOUNT_PERCENT } = require('../netlify/functions/_lib/pricing.js');

test('discount matches the storefront', () => {
    assert.strictEqual(DISCOUNT_PERCENT, 80);
});

test('prices a single line from the real catalog', () => {
    // product 1 = 3" Kur uvi, originalPrice 55
    const { items, totals } = priceOrder([{ productId: 1, quantity: 2 }]);
    assert.strictEqual(items.length, 1);
    assert.strictEqual(items[0].originalRate, 55);
    assert.strictEqual(items[0].finalRate, 11); // 55 - 80%
    assert.strictEqual(items[0].lineTotal, 22);
    assert.strictEqual(items[0].name, '3" Kur uvi');
    assert.strictEqual(totals.originalTotal, 110);
    assert.strictEqual(totals.discountAmount, 88);
    assert.strictEqual(totals.finalTotal, 22);
    assert.strictEqual(totals.totalItems, 2);
});

test('sums multiple lines', () => {
    const { totals } = priceOrder([
        { productId: 1, quantity: 1 }, // 55
        { productId: 3, quantity: 2 }  // 100 x2 = 200
    ]);
    assert.strictEqual(totals.originalTotal, 255);
    assert.strictEqual(totals.finalTotal, 51);
    assert.strictEqual(totals.totalItems, 3);
});

test('ignores any price sent by the client', () => {
    const { totals } = priceOrder([
        { productId: 1, quantity: 1, originalPrice: 1, finalRate: 0.01, lineTotal: 0.01 }
    ]);
    assert.strictEqual(totals.finalTotal, 11);
});

test('carries the product unit through for the invoice', () => {
    const { items } = priceOrder([{ productId: 11, quantity: 1 }]); // 100 wala, 1 Box
    assert.strictEqual(items[0].unit, '1 Box');
    assert.strictEqual(items[0].productId, 11);
    assert.strictEqual(items[0].discountPercent, 80);
});

test('totals always reconcile', () => {
    const { totals } = priceOrder([
        { productId: 6, quantity: 3 },
        { productId: 19, quantity: 7 },
        { productId: 126, quantity: 2 }
    ]);
    assert.strictEqual(
        Math.round((totals.finalTotal + totals.discountAmount) * 100) / 100,
        totals.originalTotal
    );
});

test('rejects an empty cart', () => {
    assert.throws(() => priceOrder([]), (e) => e.code === 'EMPTY_CART');
});

test('rejects a non-array cart', () => {
    for (const junk of [null, undefined, 'x', 42, {}]) {
        assert.throws(() => priceOrder(junk), (e) => e.code === 'EMPTY_CART');
    }
});

test('rejects an unknown product', () => {
    assert.throws(() => priceOrder([{ productId: 99999, quantity: 1 }]),
        (e) => e.code === 'UNKNOWN_PRODUCT');
});

test('rejects bad quantities', () => {
    for (const q of [0, -1, 2.5, '3', null, undefined, NaN]) {
        assert.throws(() => priceOrder([{ productId: 1, quantity: q }]),
            (e) => e.code === 'BAD_QUANTITY', `quantity ${q} must be rejected`);
    }
});

test('collapses duplicate product lines', () => {
    const { items, totals } = priceOrder([
        { productId: 1, quantity: 1 },
        { productId: 1, quantity: 2 }
    ]);
    assert.strictEqual(items.length, 1);
    assert.strictEqual(items[0].quantity, 3);
    assert.strictEqual(items[0].lineTotal, 33);
    assert.strictEqual(totals.totalItems, 3);
});

test('prices every product in the catalog without throwing', () => {
    const { products } = require('../js/products.js');
    for (const p of products) {
        const { totals } = priceOrder([{ productId: p.id, quantity: 1 }]);
        assert.ok(totals.finalTotal > 0, `product ${p.id} priced`);
        assert.ok(totals.finalTotal < totals.originalTotal, `product ${p.id} discounted`);
    }
});
