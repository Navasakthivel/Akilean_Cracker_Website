'use strict';

/**
 * GET /api/public-config
 *
 * The site has no build step, so there is no way to bake environment variables
 * into client-side JavaScript. This endpoint hands the browser its Firebase web
 * config and the owner's WhatsApp number at runtime instead.
 *
 * Everything returned here is public by design: the Firebase web API key is an
 * identifier rather than a credential, and the owner's number is already printed
 * on the site. Keeping them in environment variables buys changeability, not
 * secrecy. FIREBASE_SERVICE_ACCOUNT — the actual secret — is never read here.
 */

const { json, guardMethod } = require('./_lib/http.js');

const REQUIRED = [
    'FIREBASE_API_KEY',
    'FIREBASE_AUTH_DOMAIN',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_APP_ID',
    'OWNER_WHATSAPP_NUMBER'
];

exports.handler = async (event) => {
    const blocked = guardMethod(event, 'GET');
    if (blocked) return blocked;

    const missing = REQUIRED.filter((key) => !process.env[key]);
    if (missing.length > 0) {
        // Fail loudly rather than handing back a half-built Firebase config that
        // would break in confusing ways inside the browser.
        console.error('public-config: missing env vars:', missing.join(', '));
        return json(500, {
            error: 'CONFIG_INCOMPLETE',
            message: 'Server is missing required configuration: ' + missing.join(', ')
        });
    }

    return json(200, {
        firebase: {
            apiKey: process.env.FIREBASE_API_KEY,
            authDomain: process.env.FIREBASE_AUTH_DOMAIN,
            projectId: process.env.FIREBASE_PROJECT_ID,
            storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
            messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
            appId: process.env.FIREBASE_APP_ID
        },
        ownerWhatsApp: String(process.env.OWNER_WHATSAPP_NUMBER).replace(/\D/g, '')
    });
};
