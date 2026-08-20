/**
 * Admin panel — the one ES-module page on the site.
 *
 * Reads go straight to Firestore through the client SDK, gated by
 * firestore.rules (admin-only). Writes never do: status changes are POSTed to
 * /api/admin-order-status, which re-verifies the ID token server-side and uses
 * the Admin SDK. A client that can read must still not be able to write.
 *
 * Firestore has no substring search, so the date range is filtered server-side
 * and invoice/name/phone matching happens in the browser. See spec §11.1.
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
    getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
    getFirestore, collection, query, orderBy, limit, where, getDocs, Timestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const MAX_ORDERS = 500;

const el = (id) => document.getElementById(id);

const panels = {
    boot: el('bootPanel'),
    login: el('loginPanel'),
    dashboard: el('dashboardPanel')
};

let auth = null;
let db = null;
let ownerWhatsApp = '';
let allOrders = [];
let activeOrder = null;

// --- helpers -----------------------------------------------------------------

const money = (n) => 'Rs.' + Number(n || 0).toFixed(2);

function formatDateTime(date) {
    if (!date) return '—';
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ` +
        `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toast(message) {
    const container = el('toastContainer');
    if (!container) return;
    const node = document.createElement('div');
    node.className = 'toast';
    node.textContent = message;
    container.appendChild(node);
    void node.offsetWidth;
    node.classList.add('show');
    setTimeout(() => {
        node.classList.remove('show');
        setTimeout(() => node.remove(), 300);
    }, 2200);
}

function show(panel) {
    panels.boot.hidden = panel !== 'boot';
    panels.login.hidden = panel !== 'login';
    panels.dashboard.hidden = panel !== 'dashboard';
}

/** Escape text before it goes anywhere near innerHTML. */
function esc(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// --- boot --------------------------------------------------------------------

async function boot() {
    let config;
    try {
        const response = await fetch('/api/public-config');
        if (!response.ok) throw new Error('Config request failed');
        config = await response.json();
    } catch (e) {
        panels.boot.innerHTML =
            '<p class="login-error">Could not load configuration. ' +
            'Check that the Firebase environment variables are set in Netlify.</p>';
        return;
    }

    ownerWhatsApp = config.ownerWhatsApp || '';

    const app = initializeApp(config.firebase);
    auth = getAuth(app);
    db = getFirestore(app);

    onAuthStateChanged(auth, (user) => {
        if (user) {
            el('adminEmail').textContent = user.email || '';
            show('dashboard');
            loadOrders();
        } else {
            show('login');
        }
    });
}

// --- auth --------------------------------------------------------------------

el('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    el('loginError').hidden = true;
    el('loginBtn').disabled = true;

    try {
        await signInWithEmailAndPassword(
            auth, el('loginEmail').value.trim(), el('loginPassword').value
        );
        el('loginPassword').value = '';
    } catch (e) {
        // Deliberately vague: never reveal whether the address exists.
        el('loginError').textContent = 'Incorrect email or password.';
        el('loginError').hidden = false;
    } finally {
        el('loginBtn').disabled = false;
    }
});

el('signOutBtn').addEventListener('click', () => signOut(auth));

// --- loading -----------------------------------------------------------------

async function loadOrders() {
    const constraints = [orderBy('createdAt', 'desc'), limit(MAX_ORDERS)];

    const from = el('filterFrom').value;
    const to = el('filterTo').value;

    if (from) {
        constraints.unshift(where('createdAt', '>=', Timestamp.fromDate(new Date(from + 'T00:00:00'))));
    }
    if (to) {
        constraints.unshift(where('createdAt', '<=', Timestamp.fromDate(new Date(to + 'T23:59:59'))));
    }

    try {
        const snapshot = await getDocs(query(collection(db, 'orders'), ...constraints));
        allOrders = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                id: doc.id,
                invoiceNo: data.invoiceNo || '',
                createdAt: data.createdAt && data.createdAt.toDate ? data.createdAt.toDate() : null,
                customer: data.customer || {},
                items: data.items || [],
                totals: data.totals || {},
                status: data.status || 'pending',
                whatsapp: data.whatsapp || { status: 'not_opened', openCount: 0 }
            };
        });
        render();
    } catch (e) {
        console.error(e);
        toast('Could not load orders. Check your admin permissions.');
    }
}

// --- rendering ---------------------------------------------------------------

function visibleOrders() {
    const term = el('filterSearch').value.trim().toLowerCase();
    const status = el('filterStatus').value;

    return allOrders.filter((order) => {
        if (status && order.status !== status) return false;
        if (!term) return true;

        // Firestore cannot do this server-side, so match here.
        return order.invoiceNo.toLowerCase().includes(term)
            || String(order.customer.name || '').toLowerCase().includes(term)
            || String(order.customer.phone || '').includes(term);
    });
}

function statusPill(status) {
    return `<span class="pill pill-${esc(status)}">${esc(status)}</span>`;
}

function whatsappPill(whatsapp) {
    return whatsapp.status === 'link_opened'
        ? '<span class="pill pill-opened" title="WhatsApp was opened with the message ready. This is not confirmation that it was sent.">opened</span>'
        : '<span class="pill pill-muted">not opened</span>';
}

function render() {
    const orders = visibleOrders();
    const body = el('ordersBody');

    body.innerHTML = orders.map((order) => `
        <tr data-id="${esc(order.id)}">
            <td class="mono">${esc(order.invoiceNo)}</td>
            <td>${esc(formatDateTime(order.createdAt))}</td>
            <td>${esc(order.customer.name)}</td>
            <td class="mono">${esc(order.customer.phone)}</td>
            <td class="num">${esc(money(order.totals.finalTotal))}</td>
            <td>${statusPill(order.status)}</td>
            <td>${whatsappPill(order.whatsapp)}</td>
        </tr>
    `).join('');

    el('emptyState').hidden = orders.length > 0;
    el('resultCount').textContent = orders.length === allOrders.length
        ? `${orders.length} order${orders.length === 1 ? '' : 's'}`
        : `${orders.length} of ${allOrders.length} orders`;

    body.querySelectorAll('tr').forEach((row) => {
        row.addEventListener('click', () => openDetail(row.dataset.id));
    });
}

// --- detail ------------------------------------------------------------------

function openDetail(orderId) {
    const order = allOrders.find((o) => o.id === orderId);
    if (!order) return;

    activeOrder = order;
    const isPickup = order.customer.fulfillment === 'pickup';

    el('detailInvoice').textContent = order.invoiceNo;
    el('detailError').hidden = true;

    el('detailBody').innerHTML = `
        <dl class="detail-meta">
            <div><dt>Placed</dt><dd>${esc(formatDateTime(order.createdAt))}</dd></div>
            <div><dt>Status</dt><dd>${statusPill(order.status)}</dd></div>
            <div><dt>WhatsApp</dt><dd>${whatsappPill(order.whatsapp)}
                ${order.whatsapp.status === 'link_opened'
            ? '<span class="hint">opened, not confirmed sent</span>' : ''}</dd></div>
        </dl>

        <h3>Customer</h3>
        <dl class="detail-meta">
            <div><dt>Name</dt><dd>${esc(order.customer.name)}</dd></div>
            <div><dt>Phone</dt><dd><a href="tel:${esc(order.customer.phone)}">${esc(order.customer.phone)}</a></dd></div>
            <div><dt>Mode</dt><dd>${isPickup ? 'Pickup from shop' : 'Delivery'}</dd></div>
            ${isPickup ? '' : `<div><dt>Address</dt><dd>${esc(order.customer.address)}</dd></div>`}
        </dl>

        <h3>Items</h3>
        <table class="detail-items">
            <thead>
                <tr><th>#</th><th>Product</th><th class="num">Qty</th>
                    <th class="num">Rate</th><th class="num">Disc</th>
                    <th class="num">Net Rate</th><th class="num">Total</th></tr>
            </thead>
            <tbody>
                ${order.items.map((item, i) => `
                    <tr>
                        <td>${i + 1}</td>
                        <td>${esc(item.name)}${item.unit ? ` <span class="hint">${esc(item.unit)}</span>` : ''}</td>
                        <td class="num">${esc(item.quantity)}</td>
                        <td class="num">${esc(money(item.originalRate))}</td>
                        <td class="num">${esc(item.discountPercent)}%</td>
                        <td class="num">${esc(money(item.finalRate))}</td>
                        <td class="num">${esc(money(item.lineTotal))}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>

        <dl class="detail-totals">
            <div><dt>Original Total</dt><dd>${esc(money(order.totals.originalTotal))}</dd></div>
            <div><dt>Discount</dt><dd class="discount">-${esc(money(order.totals.discountAmount))}</dd></div>
            <div class="grand"><dt>Final Payable</dt><dd>${esc(money(order.totals.finalTotal))}</dd></div>
        </dl>
    `;

    el('detailOverlay').hidden = false;
}

function closeDetail() {
    el('detailOverlay').hidden = true;
    activeOrder = null;
}

el('detailClose').addEventListener('click', closeDetail);
el('detailOverlay').addEventListener('click', (event) => {
    if (event.target === el('detailOverlay')) closeDetail();
});
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !el('detailOverlay').hidden) closeDetail();
});

// --- actions -----------------------------------------------------------------

el('reopenWaBtn').addEventListener('click', () => {
    if (!activeOrder) return;
    // Same builder the checkout page uses, so the owner sees the same message.
    const url = window.buildWhatsAppUrl(
        ownerWhatsApp, window.buildOrderMessage(activeOrder)
    );
    window.open(url, '_blank', 'noopener');
});

document.querySelectorAll('.status-actions [data-status]').forEach((button) => {
    button.addEventListener('click', async () => {
        if (!activeOrder) return;

        const status = button.dataset.status;
        button.disabled = true;
        el('detailError').hidden = true;

        try {
            const token = await auth.currentUser.getIdToken();
            const response = await fetch('/api/admin-order-status', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token
                },
                body: JSON.stringify({ orderId: activeOrder.id, status })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(data.message || 'Update failed.');

            activeOrder.status = status;
            render();
            openDetail(activeOrder.id);
            toast(`Marked ${status}`);
        } catch (e) {
            el('detailError').textContent = e.message;
            el('detailError').hidden = false;
        } finally {
            button.disabled = false;
        }
    });
});

el('filterSearch').addEventListener('input', render);
el('filterStatus').addEventListener('change', render);
el('filterFrom').addEventListener('change', loadOrders);
el('filterTo').addEventListener('change', loadOrders);
el('refreshBtn').addEventListener('click', loadOrders);

el('clearFiltersBtn').addEventListener('click', () => {
    el('filterSearch').value = '';
    el('filterStatus').value = '';
    el('filterFrom').value = '';
    el('filterTo').value = '';
    loadOrders();
});

boot();
