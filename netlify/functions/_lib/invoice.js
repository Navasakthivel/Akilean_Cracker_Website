'use strict';

/**
 * Invoice numbering: AK-YYYYMMDD-####
 *
 * Replaces the localStorage counter in js/billing.js, which was per-browser and
 * therefore issued AK-2026-001250 to every first-time visitor. Numbers now come
 * from a Firestore transaction, so two customers checking out simultaneously
 * cannot receive the same one.
 */

const pad2 = (n) => String(n).padStart(2, '0');

/** Local-time YYYYMMDD — the shop's day, not UTC's. */
function ymd(date) {
    return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

/**
 * padStart pads without truncating, so a sequence beyond 9999 grows to five
 * digits rather than silently wrapping and colliding.
 */
function formatInvoiceNo(date, seq) {
    return `AK-${ymd(date)}-${String(seq).padStart(4, '0')}`;
}

/** Counter document id. Per-day, so the sequence restarts each morning. */
function counterIdFor(date) {
    return `invoice-${ymd(date)}`;
}

/**
 * Atomically claim the next invoice number for the given day.
 *
 * The transaction is the whole point: read-then-write outside one would let two
 * concurrent checkouts read the same seq and issue duplicate invoice numbers.
 *
 * @param {FirebaseFirestore.Firestore} db
 * @param {Date} date
 * @returns {Promise<string>}
 */
async function nextInvoiceNo(db, date = new Date()) {
    const ref = db.collection('counters').doc(counterIdFor(date));

    const seq = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const current = snap.exists && snap.data() ? snap.data().seq || 0 : 0;
        const next = current + 1;
        tx.set(ref, { seq: next }, { merge: true });
        return next;
    });

    return formatInvoiceNo(date, seq);
}

module.exports = { formatInvoiceNo, counterIdFor, nextInvoiceNo, ymd };
