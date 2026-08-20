'use strict';

/**
 * Firebase Admin SDK singleton.
 *
 * The Admin SDK bypasses Firestore security rules entirely, which is exactly
 * why it lives only here, on the server, behind FIREBASE_SERVICE_ACCOUNT. That
 * variable is the one genuine secret in this project — unlike the web API key,
 * which is a public identifier.
 *
 * Netlify reuses warm containers between invocations and initializeApp() throws
 * if called twice, so initialisation is guarded and lazy.
 *
 * Uses the modular entry points (firebase-admin/app, /firestore, /auth). The
 * older namespaced style — admin.credential.cert(), admin.firestore() — was
 * removed in firebase-admin v13 and does not exist on v14.
 */

const { initializeApp, cert, getApps, getApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');
const { getAuth: getFirebaseAuth } = require('firebase-admin/auth');

function init() {
    if (getApps().length) return getApp();

    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) {
        throw new Error(
            'FIREBASE_SERVICE_ACCOUNT is not set. Add the service account JSON ' +
            'to your Netlify environment variables (see docs/FIREBASE_SETUP.md).'
        );
    }

    let credentials;
    try {
        credentials = JSON.parse(raw);
    } catch (e) {
        throw new Error(
            'FIREBASE_SERVICE_ACCOUNT is not valid JSON. It must be the entire ' +
            'downloaded service account file on a single line.'
        );
    }

    return initializeApp({ credential: cert(credentials) });
}

function getDb() {
    return getFirestore(init());
}

function getAuth() {
    return getFirebaseAuth(init());
}

module.exports = { getDb, getAuth, FieldValue, Timestamp, init };
