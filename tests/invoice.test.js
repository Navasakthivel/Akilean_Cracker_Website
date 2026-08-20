const test = require('node:test');
const assert = require('node:assert');
const { formatInvoiceNo, counterIdFor, nextInvoiceNo } =
    require('../netlify/functions/_lib/invoice.js');

test('formats to AK-YYYYMMDD-####', () => {
    assert.strictEqual(formatInvoiceNo(new Date('2026-08-20T10:00:00'), 1),
        'AK-20260820-0001');
});

test('zero-pads the sequence to four digits', () => {
    const d = new Date('2026-08-20T10:00:00');
    assert.strictEqual(formatInvoiceNo(d, 7), 'AK-20260820-0007');
    assert.strictEqual(formatInvoiceNo(d, 42), 'AK-20260820-0042');
    assert.strictEqual(formatInvoiceNo(d, 1234), 'AK-20260820-1234');
});

test('does not truncate a sequence past 9999', () => {
    assert.strictEqual(formatInvoiceNo(new Date('2026-08-20T10:00:00'), 12345),
        'AK-20260820-12345');
});

test('zero-pads single-digit months and days', () => {
    assert.strictEqual(formatInvoiceNo(new Date('2026-01-05T10:00:00'), 1),
        'AK-20260105-0001');
});

test('counter id is derived from the same date', () => {
    assert.strictEqual(counterIdFor(new Date('2026-08-20T10:00:00')),
        'invoice-20260820');
});

test('two orders on the same day share a counter, different days do not', () => {
    const a = counterIdFor(new Date('2026-08-20T01:00:00'));
    const b = counterIdFor(new Date('2026-08-20T23:00:00'));
    const c = counterIdFor(new Date('2026-08-21T01:00:00'));
    assert.strictEqual(a, b);
    assert.notStrictEqual(a, c);
});

// nextInvoiceNo needs Firestore, so exercise it against a fake db that mimics
// runTransaction. This proves the read-increment-write sequence and, crucially,
// that the counter starts at 1 rather than reusing a previous day's value.
function fakeDb(initialSeq) {
    const store = new Map();
    if (initialSeq !== undefined) store.set('counters/invoice-20260820', { seq: initialSeq });

    return {
        writes: store,
        collection: (c) => ({
            doc: (d) => ({ path: `${c}/${d}` })
        }),
        runTransaction: async (fn) => fn({
            get: async (ref) => ({
                exists: store.has(ref.path),
                data: () => store.get(ref.path)
            }),
            set: (ref, value) => store.set(ref.path, value)
        })
    };
}

test('nextInvoiceNo starts a fresh day at 0001', async () => {
    const db = fakeDb();
    const no = await nextInvoiceNo(db, new Date('2026-08-20T10:00:00'));
    assert.strictEqual(no, 'AK-20260820-0001');
});

test('nextInvoiceNo increments an existing counter', async () => {
    const db = fakeDb(41);
    const no = await nextInvoiceNo(db, new Date('2026-08-20T10:00:00'));
    assert.strictEqual(no, 'AK-20260820-0042');
    assert.strictEqual(db.writes.get('counters/invoice-20260820').seq, 42);
});

test('sequential calls never repeat a number', async () => {
    const db = fakeDb();
    const seen = new Set();
    for (let i = 0; i < 50; i++) {
        const no = await nextInvoiceNo(db, new Date('2026-08-20T10:00:00'));
        assert.ok(!seen.has(no), `${no} was issued twice`);
        seen.add(no);
    }
    assert.strictEqual(seen.size, 50);
});
