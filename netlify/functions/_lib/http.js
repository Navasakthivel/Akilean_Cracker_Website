'use strict';

/**
 * Small helpers shared by every Netlify Function.
 */

/**
 * Build a Netlify Function response.
 *
 * Cache-Control: no-store is deliberate — order responses carry invoice numbers
 * and must never be held by a CDN, proxy or browser cache.
 */
function json(statusCode, body, extraHeaders) {
    return {
        statusCode: statusCode,
        headers: Object.assign(
            {
                'Content-Type': 'application/json',
                'Cache-Control': 'no-store'
            },
            extraHeaders || {}
        ),
        body: JSON.stringify(body)
    };
}

function badJson(message) {
    const err = new Error(message);
    err.code = 'BAD_JSON';
    return err;
}

/**
 * Parse a JSON request body, handling Netlify's base64 encoding.
 * Rejects anything that is not a JSON object, so handlers can assume a shape.
 */
function parseJsonBody(event) {
    const raw = event && event.body;
    if (!raw) throw badJson('Request body is empty');

    const text = event.isBase64Encoded
        ? Buffer.from(raw, 'base64').toString('utf8')
        : raw;

    let parsed;
    try {
        parsed = JSON.parse(text);
    } catch (e) {
        throw badJson('Request body is not valid JSON');
    }

    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw badJson('Request body must be a JSON object');
    }

    return parsed;
}

/**
 * @returns {object|null} a 405 response, or null when the method is allowed
 */
function guardMethod(event, method) {
    if (event && event.httpMethod === method) return null;
    return json(405, { error: 'METHOD_NOT_ALLOWED' }, { Allow: method });
}

module.exports = { json, parseJsonBody, guardMethod };
