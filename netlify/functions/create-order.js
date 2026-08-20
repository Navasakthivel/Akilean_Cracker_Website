'use strict';

/**
 * POST /api/create-order
 *
 * Saves an order to Firestore. This must succeed before the browser builds a
 * WhatsApp message, so the order record exists even if the customer never
 * presses Send.
 *
 * Security posture:
 *  - The client sends only product ids and quantities. Every rupee is
 *    recomputed here from the shared catalog; any price the client sends is
 *    ignored, and a mismatched clientTotal is rejected outright.
 *  - The response deliberately contains NO customer details. Name, phone and
 *    address are written to Firestore and read back only through the
 *    authenticated admin panel.
 */

const { json, parseJsonBody, guardMethod } = require('./_lib/http.js');
const { priceOrder } = require('./_lib/pricing.js');
const { validateCustomer } = require('./_lib/validate.js');
const { nextInvoiceNo } = require('./_lib/invoice.js');
const { getDb, FieldValue } = require('./_lib/firebaseAdmin.js');

// Tolerance for the client/server total cross-check: one paisa.
const TOTAL_EPSILON = 0.01;

function successBody(orderId, invoiceNo, createdAt, items, totals) {
    return { orderId, invoiceNo, createdAt, items, totals };
}

exports.handler = async (event) => {
    const blocked = guardMethod(event, 'POST');
    if (blocked) return blocked;

    let payload;
    try {
        payload = parseJsonBody(event);
    } catch (e) {
        return json(400, { error: e.code || 'BAD_REQUEST', message: e.message });
    }

    const clientRef = typeof payload.clientRef === 'string' ? payload.clientRef.trim() : '';
    if (!clientRef) {
        return json(400, { error: 'MISSING_CLIENT_REF', message: 'clientRef is required.' });
    }

    let db;
    try {
        db = getDb();
    } catch (e) {
        console.error('create-order: Firebase init failed:', e.message);
        return json(500, { error: 'SERVER_MISCONFIGURED', message: e.message });
    }

    try {
        // Idempotency. A double-click, a retry or a flaky connection must never
        // produce two orders — return the one already stored instead.
        const existing = await db.collection('orders')
            .where('clientRef', '==', clientRef)
            .limit(1)
            .get();

        if (!existing.empty) {
            const doc = existing.docs[0];
            const data = doc.data();
            const createdAt = data.createdAt && data.createdAt.toDate
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString();
            return json(200, successBody(
                doc.id, data.invoiceNo, createdAt, data.items, data.totals
            ));
        }

        // Customer details.
        const customerResult = validateCustomer(payload.customer);
        if (!customerResult.ok) {
            return json(422, {
                error: 'INVALID_CUSTOMER',
                message: 'Please check the highlighted fields.',
                errors: customerResult.errors
            });
        }

        // Money. Never trusted from the browser.
        let priced;
        try {
            priced = priceOrder(payload.items);
        } catch (e) {
            return json(422, { error: e.code || 'INVALID_CART', message: e.message });
        }

        // Cross-check against what the browser displayed. A mismatch means the
        // catalog changed mid-session or the payload was tampered with; either
        // way the server price wins and the customer is asked to refresh.
        if (typeof payload.clientTotal === 'number' &&
            Math.abs(payload.clientTotal - priced.totals.finalTotal) > TOTAL_EPSILON) {
            return json(422, {
                error: 'TOTAL_MISMATCH',
                message: 'Prices have changed. Please refresh and review your cart.',
                serverTotal: priced.totals.finalTotal
            });
        }

        const now = new Date();
        const invoiceNo = await nextInvoiceNo(db, now);

        const docRef = await db.collection('orders').add({
            invoiceNo: invoiceNo,
            createdAt: FieldValue.serverTimestamp(),
            clientRef: clientRef,
            customer: customerResult.value,
            items: priced.items,
            totals: priced.totals,
            status: 'pending',
            whatsapp: {
                status: 'not_opened',
                linkOpenedAt: null,
                openCount: 0
            }
        });

        return json(201, successBody(
            docRef.id, invoiceNo, now.toISOString(), priced.items, priced.totals
        ));
    } catch (e) {
        console.error('create-order failed:', e);
        return json(500, {
            error: 'ORDER_SAVE_FAILED',
            message: 'Could not save your order. Please try again.'
        });
    }
};
