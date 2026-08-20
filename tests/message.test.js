const test = require('node:test');
const assert = require('node:assert');
const {
    buildOrderMessage, buildWhatsAppUrl, openWhatsAppSafely, MAX_ENCODED_LEN
} = require('../js/whatsapp.js');

const order = {
    invoiceNo: 'AK-20260820-0001',
    createdAt: '2026-08-20T10:00:00.000Z',
    customer: {
        name: 'Ravi Kumar', phone: '9345557536',
        fulfillment: 'delivery', address: '12 Main Road, Sivakasi'
    },
    items: [
        { name: '3" Kur uvi', quantity: 2, originalRate: 55, discountPercent: 80, finalRate: 11, lineTotal: 22 },
        { name: '100 wala', quantity: 1, originalRate: 200, discountPercent: 80, finalRate: 40, lineTotal: 40 }
    ],
    totals: { originalTotal: 310, discountAmount: 248, finalTotal: 62, totalItems: 3 }
};

const bigOrder = {
    ...order,
    items: Array.from({ length: 126 }, (_, i) => ({
        name: `Very Long Product Name Number ${i}`, quantity: 9,
        originalRate: 999, discountPercent: 80, finalRate: 199.8, lineTotal: 1798.2
    })),
    totals: {
        originalTotal: 1132866, discountAmount: 906292.8,
        finalTotal: 226573.2, totalItems: 1134
    }
};

test('includes invoice, customer block and totals', () => {
    const m = buildOrderMessage(order);
    assert.match(m, /AK-20260820-0001/);
    assert.match(m, /Ravi Kumar/);
    assert.match(m, /9345557536/);
    assert.match(m, /12 Main Road, Sivakasi/);
    assert.match(m, /62/);
});

test('lists every line item', () => {
    const m = buildOrderMessage(order);
    assert.match(m, /3" Kur uvi/);
    assert.match(m, /100 wala/);
});

test('shows quantity, rate and line total per item', () => {
    const m = buildOrderMessage(order);
    assert.match(m, /Rs\.55\.00/);   // original rate
    assert.match(m, /Rs\.22\.00/);   // line total
});

test('never uses the rupee sign', () => {
    // encodes to %E2%82%B9 (9 chars) and wrecks the URL budget
    const m = buildOrderMessage(order);
    assert.ok(!m.includes('₹'));
    assert.match(m, /Rs\./);
});

test('labels pickup orders and omits the address line', () => {
    const m = buildOrderMessage({
        ...order,
        customer: { ...order.customer, fulfillment: 'pickup', address: '' }
    });
    assert.match(m, /Pickup/i);
    assert.ok(!m.includes('12 Main Road'));
});

test('builds a wa.me url with the encoded text', () => {
    const url = buildWhatsAppUrl('919345557536', 'hello world');
    assert.ok(url.startsWith('https://wa.me/919345557536?text='));
    assert.match(url, /hello%20world/);
});

test('strips punctuation from the owner number', () => {
    assert.ok(buildWhatsAppUrl('+91 93455 57536', 'x')
        .startsWith('https://wa.me/919345557536?text='));
});

test('stays under the length budget for a huge order', () => {
    const prefix = 'https://wa.me/919345557536?text=';
    const url = buildWhatsAppUrl('919345557536', buildOrderMessage(bigOrder));
    assert.ok(url.length - prefix.length <= MAX_ENCODED_LEN,
        `encoded length ${url.length - prefix.length} exceeds ${MAX_ENCODED_LEN}`);
});

test('truncated messages still carry invoice, customer and final total', () => {
    const m = buildOrderMessage(bigOrder);
    assert.match(m, /AK-20260820-0001/);
    assert.match(m, /Ravi Kumar/);
    assert.match(m, /226573\.20/);
    assert.match(m, /more item/i);
});

test('a small order is never truncated', () => {
    assert.ok(!/more item/i.test(buildOrderMessage(order)));
});

test('openWhatsAppSafely reports failure when the tab was blocked', () => {
    assert.strictEqual(openWhatsAppSafely(null, 'https://wa.me/1?text=x'), false);
    assert.strictEqual(openWhatsAppSafely({ closed: true }, 'https://wa.me/1?text=x'), false);
});

test('openWhatsAppSafely navigates a live tab', () => {
    const tab = { closed: false, location: { href: '' } };
    assert.strictEqual(openWhatsAppSafely(tab, 'https://wa.me/1?text=x'), true);
    assert.strictEqual(tab.location.href, 'https://wa.me/1?text=x');
});
