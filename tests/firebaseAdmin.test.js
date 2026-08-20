const test = require('node:test');
const assert = require('node:assert');
const { getDb, getAuth } = require('../netlify/functions/_lib/firebaseAdmin.js');

// These exercise the failure paths only. Both bail out before initializeApp()
// is reached, so no Firebase app is ever created and the tests need no
// credentials. A misconfigured FIREBASE_SERVICE_ACCOUNT is the single most
// likely deployment mistake, so the message must name the variable.

function withEnv(value, fn) {
    const previous = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (value === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT;
    else process.env.FIREBASE_SERVICE_ACCOUNT = value;
    try {
        fn();
    } finally {
        if (previous === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT;
        else process.env.FIREBASE_SERVICE_ACCOUNT = previous;
    }
}

test('missing service account names the env var', () => {
    withEnv(undefined, () => {
        assert.throws(getDb, /FIREBASE_SERVICE_ACCOUNT is not set/);
        assert.throws(getAuth, /FIREBASE_SERVICE_ACCOUNT is not set/);
    });
});

test('empty service account is treated as missing', () => {
    withEnv('', () => {
        assert.throws(getDb, /FIREBASE_SERVICE_ACCOUNT is not set/);
    });
});

test('unparseable service account explains the one-line requirement', () => {
    withEnv('{ not json', () => {
        assert.throws(getDb, /not valid JSON/);
        assert.throws(getDb, /single line/);
    });
});

test('the error points at the setup guide', () => {
    withEnv(undefined, () => {
        assert.throws(getDb, /FIREBASE_SETUP\.md/);
    });
});
