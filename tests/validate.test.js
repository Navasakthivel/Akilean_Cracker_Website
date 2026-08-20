const test = require('node:test');
const assert = require('node:assert');
const { validateCustomer } = require('../netlify/functions/_lib/validate.js');

const delivery = {
    name: 'Ravi Kumar',
    phone: '9345557536',
    fulfillment: 'delivery',
    address: '12 Main Road, Sivakasi'
};

test('accepts a valid delivery order', () => {
    const r = validateCustomer(delivery);
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.value.name, 'Ravi Kumar');
    assert.strictEqual(r.value.phone, '9345557536');
    assert.strictEqual(r.value.fulfillment, 'delivery');
    assert.strictEqual(r.value.address, '12 Main Road, Sivakasi');
});

test('normalises phone formats to 10 digits', () => {
    for (const input of ['+91 93455 57536', '9345557536', '09345557536',
        '919345557536', '93455-57536', ' +91-93455 57536 ']) {
        const r = validateCustomer({ ...delivery, phone: input });
        assert.strictEqual(r.ok, true, `${input} should be accepted`);
        assert.strictEqual(r.value.phone, '9345557536', `${input} normalises`);
    }
});

test('rejects phone numbers that are not Indian mobiles', () => {
    for (const bad of ['12345', '1234567890', '5345557536', '', '   ',
        'abcdefghij', '93455575361234', null, undefined, 12345]) {
        const r = validateCustomer({ ...delivery, phone: bad });
        assert.strictEqual(r.ok, false, `${bad} must be rejected`);
        assert.ok(r.errors.phone);
    }
});

test('requires a name of sensible length', () => {
    assert.strictEqual(validateCustomer({ ...delivery, name: '' }).ok, false);
    assert.strictEqual(validateCustomer({ ...delivery, name: ' A ' }).ok, false);
    assert.strictEqual(validateCustomer({ ...delivery, name: 'x'.repeat(81) }).ok, false);
    assert.strictEqual(validateCustomer({ ...delivery, name: '  Ravi  ' }).value.name, 'Ravi');
});

test('requires an address for delivery', () => {
    const r = validateCustomer({ ...delivery, address: '' });
    assert.strictEqual(r.ok, false);
    assert.ok(r.errors.address);
});

test('rejects an implausibly short delivery address', () => {
    assert.strictEqual(validateCustomer({ ...delivery, address: 'abc' }).ok, false);
});

test('rejects an over-long delivery address', () => {
    assert.strictEqual(validateCustomer({ ...delivery, address: 'x'.repeat(301) }).ok, false);
});

test('pickup needs no address and clears any supplied one', () => {
    const r = validateCustomer({
        name: 'Ravi', phone: '9345557536',
        fulfillment: 'pickup', address: 'ignored'
    });
    assert.strictEqual(r.ok, true);
    assert.strictEqual(r.value.address, '');
});

test('rejects an unknown fulfillment mode', () => {
    const r = validateCustomer({ ...delivery, fulfillment: 'teleport' });
    assert.strictEqual(r.ok, false);
    assert.ok(r.errors.fulfillment);
});

test('reports every bad field at once', () => {
    const r = validateCustomer({ name: '', phone: 'x', fulfillment: 'delivery', address: '' });
    assert.strictEqual(r.ok, false);
    assert.deepStrictEqual(Object.keys(r.errors).sort(), ['address', 'name', 'phone']);
});

test('survives junk input without throwing', () => {
    for (const junk of [null, undefined, 'string', 42, []]) {
        assert.strictEqual(validateCustomer(junk).ok, false);
    }
});

test('trims the address', () => {
    const r = validateCustomer({ ...delivery, address: '  12 Main Road, Sivakasi  ' });
    assert.strictEqual(r.value.address, '12 Main Road, Sivakasi');
});
