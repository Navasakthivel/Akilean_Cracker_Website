'use strict';

/**
 * POST /api/admin-order-status
 * Authorization: Bearer <Firebase ID token>
 *
 * Updates an order's lifecycle status. All writes go through the Admin SDK, so
 * this endpoint — not the browser — is where the authorisation decision lives.
 *
 * Two separate checks matter here: a valid Firebase ID token only proves that
 * SOMEBODY signed in, not that they are the shop owner. Membership of the
 * `admins` collection is what grants the right to touch orders.
 *
 * Note this writes `status` only. The WhatsApp state lives under `whatsapp` and
 * is never touched here, so marking an order delivered cannot clobber the
 * record of whether the owner was notified.
 */

const { json, parseJsonBody, guardMethod } = require('./_lib/http.js');
const { getDb, getAuth } = require('./_lib/firebaseAdmin.js');

const ALLOWED_STATUS = new Set([
    'pending', 'sent', 'confirmed', 'delivered', 'cancelled'
]);

function bearerToken(event) {
    const headers = (event && event.headers) || {};
    const raw = headers.authorization || headers.Authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
    return match ? match[1] : '';
}

exports.handler = async (event) => {
    const blocked = guardMethod(event, 'POST');
    if (blocked) return blocked;

    const token = bearerToken(event);
    if (!token) {
        return json(401, { error: 'UNAUTHENTICATED', message: 'Sign in required.' });
    }

    let payload;
    try {
        payload = parseJsonBody(event);
    } catch (e) {
        return json(400, { error: e.code || 'BAD_REQUEST', message: e.message });
    }

    const orderId = typeof payload.orderId === 'string' ? payload.orderId.trim() : '';
    const status = typeof payload.status === 'string' ? payload.status.trim() : '';

    if (!orderId) {
        return json(400, { error: 'MISSING_ORDER_ID' });
    }
    if (!ALLOWED_STATUS.has(status)) {
        return json(422, {
            error: 'INVALID_STATUS',
            message: 'Status must be one of: ' + Array.from(ALLOWED_STATUS).join(', ')
        });
    }

    try {
        const decoded = await getAuth().verifyIdToken(token);
        const db = getDb();

        const adminDoc = await db.collection('admins').doc(decoded.uid).get();
        if (!adminDoc.exists) {
            return json(403, { error: 'NOT_AN_ADMIN' });
        }

        const ref = db.collection('orders').doc(orderId);
        if (!(await ref.get()).exists) {
            return json(404, { error: 'ORDER_NOT_FOUND' });
        }

        await ref.update({ status: status });

        return json(200, { ok: true, orderId: orderId, status: status });
    } catch (e) {
        if (e.code && String(e.code).startsWith('auth/')) {
            return json(401, { error: 'INVALID_TOKEN', message: 'Please sign in again.' });
        }
        console.error('admin-order-status failed:', e);
        return json(500, { error: 'UPDATE_FAILED' });
    }
};
