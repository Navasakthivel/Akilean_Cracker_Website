'use strict';

/**
 * POST /api/whatsapp-opened
 *
 * Records that the prefilled wa.me link was opened for an order.
 *
 * A plain wa.me link has no delivery callback, so this means "WhatsApp was
 * opened with the message ready", NOT "the message was sent". The admin panel
 * labels it accordingly.
 *
 * This endpoint is public, so possession of the matching clientRef is what
 * proves the caller is the customer who just placed the order. Without that
 * check anyone could flip the flag on any order id.
 */

const { json, parseJsonBody, guardMethod } = require('./_lib/http.js');
const { getDb, FieldValue } = require('./_lib/firebaseAdmin.js');

exports.handler = async (event) => {
    const blocked = guardMethod(event, 'POST');
    if (blocked) return blocked;

    let payload;
    try {
        payload = parseJsonBody(event);
    } catch (e) {
        return json(400, { error: e.code || 'BAD_REQUEST', message: e.message });
    }

    const orderId = typeof payload.orderId === 'string' ? payload.orderId.trim() : '';
    const clientRef = typeof payload.clientRef === 'string' ? payload.clientRef.trim() : '';

    if (!orderId || !clientRef) {
        return json(400, {
            error: 'MISSING_FIELDS',
            message: 'orderId and clientRef are required.'
        });
    }

    try {
        const db = getDb();
        const ref = db.collection('orders').doc(orderId);
        const snap = await ref.get();

        if (!snap.exists) {
            return json(404, { error: 'ORDER_NOT_FOUND' });
        }

        if (snap.data().clientRef !== clientRef) {
            return json(403, { error: 'FORBIDDEN' });
        }

        await ref.update({
            'whatsapp.status': 'link_opened',
            'whatsapp.linkOpenedAt': FieldValue.serverTimestamp(),
            'whatsapp.openCount': FieldValue.increment(1)
        });

        return json(200, { ok: true });
    } catch (e) {
        console.error('whatsapp-opened failed:', e);
        return json(500, { error: 'UPDATE_FAILED' });
    }
};
