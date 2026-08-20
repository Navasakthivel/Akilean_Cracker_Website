'use strict';

/**
 * Customer detail validation for checkout.
 *
 * Returns every failure at once rather than short-circuiting on the first one,
 * so the checkout form can highlight all bad fields in a single pass instead of
 * making the customer discover them one submission at a time.
 */

// Indian mobile numbers are 10 digits and never begin below 6.
const PHONE_RE = /^[6-9]\d{9}$/;
const FULFILLMENT = new Set(['delivery', 'pickup']);

const NAME_MIN = 2;
const NAME_MAX = 80;
const ADDRESS_MIN = 5;
const ADDRESS_MAX = 300;

/**
 * Reduce the many ways a customer might type their number to bare 10 digits.
 * Handles: +91 93455 57536 / 919345557536 / 09345557536 / 93455-57536
 * @returns {string} normalised digits, not necessarily valid
 */
function normalisePhone(raw) {
    if (typeof raw !== 'string' && typeof raw !== 'number') return '';

    let digits = String(raw).replace(/\D/g, '');

    // Country code, with or without the leading zero trunk prefix.
    if (digits.length === 12 && digits.startsWith('91')) {
        digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
        digits = digits.slice(1);
    }

    return digits;
}

const asString = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * @param {object} raw
 * @returns {{ok:true, value:object} | {ok:false, errors:Object<string,string>}}
 */
function validateCustomer(raw) {
    const errors = {};
    const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};

    // Name
    const name = asString(input.name);
    if (name.length < NAME_MIN) {
        errors.name = 'Please enter your full name.';
    } else if (name.length > NAME_MAX) {
        errors.name = `Name must be ${NAME_MAX} characters or fewer.`;
    }

    // Phone
    const phone = normalisePhone(input.phone);
    if (!PHONE_RE.test(phone)) {
        errors.phone = 'Enter a valid 10-digit mobile number.';
    }

    // Fulfillment
    const fulfillment = asString(input.fulfillment) || 'delivery';
    if (!FULFILLMENT.has(fulfillment)) {
        errors.fulfillment = 'Choose either delivery or pickup.';
    }

    // Address — required for delivery, discarded for pickup.
    let address = asString(input.address);
    if (fulfillment === 'pickup') {
        address = '';
    } else if (FULFILLMENT.has(fulfillment)) {
        if (address.length < ADDRESS_MIN) {
            errors.address = 'Please enter your delivery address.';
        } else if (address.length > ADDRESS_MAX) {
            errors.address = `Address must be ${ADDRESS_MAX} characters or fewer.`;
        }
    }

    if (Object.keys(errors).length > 0) {
        return { ok: false, errors };
    }

    return { ok: true, value: { name, phone, fulfillment, address } };
}

module.exports = {
    validateCustomer,
    normalisePhone,
    PHONE_RE,
    FULFILLMENT,
    NAME_MAX,
    ADDRESS_MAX
};
