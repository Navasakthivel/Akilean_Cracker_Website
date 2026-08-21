/**
 * Checkout: collect customer details, save the order, then hand it to WhatsApp.
 *
 * The ordering here is deliberate and load-bearing:
 *   1. Claim a browser tab SYNCHRONOUSLY inside the click handler.
 *   2. Save the order to Firestore and wait for a real invoice number.
 *   3. Only then build the message and point the claimed tab at wa.me.
 *
 * Step 1 cannot move. Calling window.open() after an await loses user
 * activation and the browser blocks it — the previous implementation worked
 * around this by navigating the current tab away instead.
 */
document.addEventListener('DOMContentLoaded', () => {
    const placeOrderBtn = document.getElementById('placeOrderBtn');
    if (!placeOrderBtn) return;

    const els = {
        name: document.getElementById('custName'),
        phone: document.getElementById('custPhone'),
        address: document.getElementById('custAddress'),
        addressGroup: document.getElementById('addressGroup'),
        pickupNote: document.getElementById('pickupNote'),
        errName: document.getElementById('errName'),
        errPhone: document.getElementById('errPhone'),
        errAddress: document.getElementById('errAddress'),
        submitError: document.getElementById('submitError'),
        form: document.getElementById('checkoutForm'),
        actions: document.getElementById('actionContainer'),
        confirmation: document.getElementById('whatsappOpenedState'),
        confirmInvoiceNo: document.getElementById('confirmInvoiceNo'),
        waFallback: document.getElementById('waFallback'),
        waFallbackLink: document.getElementById('waFallbackLink')
    };

    // One reference per page load, reused across retries. The server treats a
    // repeat as the same order, so a double-click cannot create two records.
    const clientRef = (window.crypto && window.crypto.randomUUID)
        ? window.crypto.randomUUID()
        : 'ref-' + Date.now() + '-' + Math.random().toString(36).slice(2);

    let ownerWhatsApp = '';

    fetch('/api/public-config')
        .then((r) => (r.ok ? r.json() : null))
        .then((cfg) => { if (cfg) ownerWhatsApp = cfg.ownerWhatsApp || ''; })
        .catch(() => { /* handled at submit time */ });

    // --- Fulfillment toggle ---------------------------------------------------

    const fulfillmentInputs = document.querySelectorAll('input[name="fulfillment"]');

    const selectedFulfillment = () => {
        const checked = document.querySelector('input[name="fulfillment"]:checked');
        return checked ? checked.value : 'delivery';
    };

    const syncFulfillment = () => {
        const isPickup = selectedFulfillment() === 'pickup';
        els.addressGroup.hidden = isPickup;
        els.pickupNote.hidden = !isPickup;
        if (isPickup) {
            els.address.value = '';
            setFieldError('address', '');
        }
    };

    fulfillmentInputs.forEach((input) => input.addEventListener('change', syncFulfillment));
    syncFulfillment();

    // --- Validation (mirrors netlify/functions/_lib/validate.js) --------------

    const PHONE_RE = /^[6-9]\d{9}$/;

    function normalisePhone(raw) {
        let digits = String(raw || '').replace(/\D/g, '');
        if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
        else if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
        return digits;
    }

    function setFieldError(field, message) {
        const el = els['err' + field.charAt(0).toUpperCase() + field.slice(1)];
        if (el) el.textContent = message || '';
        const input = els[field];
        if (input) input.classList.toggle('has-error', Boolean(message));
    }

    function readForm() {
        const fulfillment = selectedFulfillment();
        return {
            name: els.name.value.trim(),
            phone: normalisePhone(els.phone.value),
            fulfillment: fulfillment,
            address: fulfillment === 'pickup' ? '' : els.address.value.trim()
        };
    }

    function validate(customer) {
        const errors = {};

        if (customer.name.length < 2) {
            errors.name = 'Please enter your full name.';
        } else if (customer.name.length > 80) {
            errors.name = 'Name must be 80 characters or fewer.';
        }

        if (!PHONE_RE.test(customer.phone)) {
            errors.phone = 'Enter a valid 10-digit mobile number.';
        }

        if (customer.fulfillment === 'delivery') {
            if (customer.address.length < 5) {
                errors.address = 'Please enter your delivery address.';
            } else if (customer.address.length > 300) {
                errors.address = 'Address must be 300 characters or fewer.';
            }
        }

        return errors;
    }

    function showErrors(errors) {
        ['name', 'phone', 'address'].forEach((f) => setFieldError(f, errors[f]));
        const first = ['name', 'phone', 'address'].find((f) => errors[f]);
        if (first && els[first]) els[first].focus();
    }

    function showSubmitError(message) {
        els.submitError.textContent = message;
        els.submitError.hidden = false;
    }

    // --- Submit ---------------------------------------------------------------

    let inFlight = false;

    placeOrderBtn.addEventListener('click', async () => {
        if (inFlight) return;

        els.submitError.hidden = true;

        const customer = readForm();
        const errors = validate(customer);
        if (Object.keys(errors).length > 0) {
            showErrors(errors);
            return;
        }
        showErrors({});

        const cart = getCart();
        if (cart.length === 0) {
            showSubmitError('Your cart is empty.');
            return;
        }

        // Claim the tab while we still hold user activation from this click.
        const waTab = window.open('', '_blank');

        inFlight = true;
        placeOrderBtn.disabled = true;
        placeOrderBtn.textContent = 'SAVING ORDER...';

        try {
            const totals = calculateCartTotals();

            const response = await fetch('/api/create-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    clientRef: clientRef,
                    customer: customer,
                    items: cart.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity
                    })),
                    clientTotal: Math.round(totals.finalTotal * 100) / 100
                })
            });

            // null (not {}) when the body is not JSON — that distinction is what
            // tells us the request never reached the order function at all.
            const data = await response.json().catch(() => null);

            if (!response.ok) {
                if (data && data.errors) showErrors(data.errors);

                if (data && data.message) {
                    // The function ran and rejected the request for a stated reason.
                    throw new Error(data.message);
                }

                // No JSON body: nothing handled /api/create-order. Usually a plain
                // static server with no Functions runtime (Live Server, python
                // http.server), or a deploy where netlify.toml was not picked up.
                console.error(
                    'create-order returned HTTP ' + response.status +
                    ' with a non-JSON body. The Functions runtime is probably not ' +
                    'serving /api/* — use `netlify dev`, not a static server.'
                );
                throw new Error(
                    'Order service unavailable (HTTP ' + response.status +
                    '). Please try again in a moment or call us on 9345557536.'
                );
            }

            // Order is safe in Firestore from here on.
            const order = {
                orderId: data.orderId,
                invoiceNo: data.invoiceNo,
                createdAt: data.createdAt,
                customer: customer,
                items: data.items,
                totals: data.totals
            };
            window.currentOrder = order;

            document.getElementById('invoiceNo').textContent = order.invoiceNo;
            els.confirmInvoiceNo.textContent = order.invoiceNo;

            const url = buildWhatsAppUrl(ownerWhatsApp, buildOrderMessage(order));

            if (!openWhatsAppSafely(waTab, url)) {
                // iOS Safari and strict popup blockers can still refuse.
                els.waFallbackLink.href = url;
                els.waFallback.hidden = false;
            }

            // Best effort: the order is already saved, so a failure here is not
            // worth troubling the customer about.
            fetch('/api/whatsapp-opened', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: order.orderId, clientRef: clientRef })
            }).catch(() => {});

            els.form.style.display = 'none';
            els.actions.style.display = 'none';
            els.confirmation.classList.add('active');

            localStorage.removeItem('akilen_cart');
        } catch (err) {
            // Nothing was saved, or the save failed. Keep the cart intact so the
            // customer can simply try again.
            if (waTab && !waTab.closed) waTab.close();

            // fetch() rejects with a TypeError when the request never left the
            // browser — offline, DNS failure, or nothing listening on the origin.
            // "Failed to fetch" means nothing to a customer.
            const message = (err instanceof TypeError)
                ? 'Could not reach the shop. Check your internet connection and try again.'
                : (err.message || 'Something went wrong. Please try again.');

            console.error('Checkout failed:', err);
            showSubmitError(message);
            placeOrderBtn.disabled = false;
            placeOrderBtn.textContent = 'PLACE ORDER';
            inFlight = false;
        }
    });
});
