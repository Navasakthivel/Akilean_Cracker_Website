/**
 * WhatsApp order hand-off — shared by the checkout page and the admin panel.
 *
 * Replaces the previous fake five-step "Preparing WhatsApp Order" modal, which
 * force-downloaded a PDF the customer never asked for as a side effect of
 * clicking "Send bill to owner". PDF generation now happens only via the
 * explicit "Download Bill PDF" button handled in js/pdf.js.
 *
 * Loaded as a classic script in the browser; also require()-able from Node for
 * unit tests via the module.exports guard at the bottom.
 */
(function (root) {
    'use strict';

    /**
     * WhatsApp silently truncates very long prefilled text. URL-encoding makes
     * this worse than it looks: a newline becomes %0A and the rupee sign
     * becomes %E2%82%B9 — nine characters for one glyph — which is why this
     * module writes "Rs." throughout.
     */
    const MAX_ENCODED_LEN = 3500;

    const money = (n) => 'Rs.' + Number(n || 0).toFixed(2);

    function formatDate(value) {
        const d = value instanceof Date ? value : new Date(value);
        if (isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    }

    /**
     * Render the message with at most `itemLimit` line items.
     * Header, customer block and totals are never dropped — only the item list
     * shrinks, because those are the parts the owner cannot work without.
     */
    function renderMessage(order, itemLimit) {
        const customer = order.customer || {};
        const totals = order.totals || {};
        const items = order.items || [];
        const isPickup = customer.fulfillment === 'pickup';

        const lines = [];

        lines.push('AKILEN CRACKER - NEW ORDER');
        lines.push('');
        lines.push('Invoice: ' + (order.invoiceNo || '-'));
        lines.push('Date: ' + formatDate(order.createdAt || new Date()));
        lines.push('');
        lines.push('--- CUSTOMER ---');
        lines.push('Name: ' + (customer.name || '-'));
        lines.push('Phone: ' + (customer.phone || '-'));
        lines.push('Mode: ' + (isPickup ? 'Pickup from shop' : 'Delivery'));
        if (!isPickup && customer.address) {
            lines.push('Address: ' + customer.address);
        }
        lines.push('');
        lines.push('--- ORDER (' + (totals.totalItems || 0) + ' items) ---');

        const shown = items.slice(0, itemLimit);
        shown.forEach(function (item, i) {
            lines.push(
                (i + 1) + '. ' + item.name +
                ' x' + item.quantity +
                ' @ ' + money(item.originalRate) +
                ' -' + (item.discountPercent || 0) + '%' +
                ' = ' + money(item.lineTotal)
            );
        });

        const hidden = items.length - shown.length;
        if (hidden > 0) {
            lines.push('... +' + hidden + ' more items - see invoice ' +
                (order.invoiceNo || '') + ' in the admin panel');
        }

        lines.push('');
        lines.push('Original Total: ' + money(totals.originalTotal));
        lines.push('Discount: -' + money(totals.discountAmount));
        lines.push('FINAL PAYABLE: ' + money(totals.finalTotal));
        lines.push('');
        lines.push('Please confirm this order.');

        return lines.join('\n');
    }

    const encodedLength = (message) => encodeURIComponent(message).length;

    /**
     * Build the order message, shrinking the item list only as far as needed to
     * fit inside the URL budget.
     *
     * @param {object} order  { invoiceNo, createdAt, customer, items, totals }
     * @param {number} [itemLimit]  force a specific item count (mainly for tests)
     * @returns {string} plain, unencoded message text
     */
    function buildOrderMessage(order, itemLimit) {
        order = order || {};
        const items = order.items || [];

        if (itemLimit !== undefined) {
            return renderMessage(order, itemLimit);
        }

        const full = renderMessage(order, items.length);
        if (encodedLength(full) <= MAX_ENCODED_LEN) return full;

        // Binary search for the largest item count that still fits.
        let lo = 0;
        let hi = items.length;
        let best = renderMessage(order, 0);

        while (lo <= hi) {
            const mid = Math.floor((lo + hi) / 2);
            const candidate = renderMessage(order, mid);
            if (encodedLength(candidate) <= MAX_ENCODED_LEN) {
                best = candidate;
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }

        return best;
    }

    /**
     * @param {string} ownerNumber  country code first, punctuation tolerated
     * @param {string} message      plain text
     */
    function buildWhatsAppUrl(ownerNumber, message) {
        const digits = String(ownerNumber || '').replace(/\D/g, '');
        return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message || '');
    }

    /**
     * Navigate a tab that was opened synchronously during the click.
     *
     * Opening a tab AFTER an await loses user activation and gets blocked, so
     * callers must claim the tab first and hand it here once the order is saved.
     *
     * @returns {boolean} false when the caller must show a visible fallback link
     */
    function openWhatsAppSafely(tab, url) {
        if (tab && !tab.closed) {
            tab.location.href = url;
            return true;
        }
        return false;
    }

    const api = {
        buildOrderMessage: buildOrderMessage,
        buildWhatsAppUrl: buildWhatsAppUrl,
        openWhatsAppSafely: openWhatsAppSafely,
        MAX_ENCODED_LEN: MAX_ENCODED_LEN
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }

    Object.assign(root, api);
})(typeof window !== 'undefined' ? window : globalThis);
