'use strict';

/**
 * Server-side order pricing.
 *
 * The browser is never trusted for money. This module accepts only product ids
 * and quantities, then recomputes every rupee from the same catalog the
 * storefront renders (js/products.js). Any price, rate or total the client
 * sends is ignored outright.
 *
 * The 80% discount mirrors calculateProductDiscount() in js/cart.js.
 */

const { products } = require('../../../js/products.js');

const DISCOUNT_PERCENT = 80;

// O(1) lookup, built once per warm container.
const byId = new Map(products.map((p) => [p.id, p]));

const round2 = (n) => Math.round(n * 100) / 100;

function fail(code, message) {
    const err = new Error(message);
    err.code = code;
    throw err;
}

/**
 * Merge duplicate product lines so a cart containing the same item twice
 * produces one invoice row rather than two.
 * @returns {Map<number, number>} productId -> total quantity
 */
function collapse(rawItems) {
    const merged = new Map();

    for (const raw of rawItems) {
        const productId = raw && raw.productId;
        const quantity = raw && raw.quantity;

        if (!byId.has(productId)) {
            fail('UNKNOWN_PRODUCT', `Unknown product: ${productId}`);
        }
        if (!Number.isInteger(quantity) || quantity <= 0) {
            fail('BAD_QUANTITY', `Invalid quantity for product ${productId}: ${quantity}`);
        }

        merged.set(productId, (merged.get(productId) || 0) + quantity);
    }

    return merged;
}

/**
 * @param {Array<{productId:number, quantity:number}>} rawItems
 * @returns {{items: Array<object>, totals: object}}
 */
function priceOrder(rawItems) {
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
        fail('EMPTY_CART', 'Cart is empty');
    }

    const merged = collapse(rawItems);

    let originalTotal = 0;
    let finalTotal = 0;
    let totalItems = 0;

    const items = [];

    for (const [productId, quantity] of merged) {
        const product = byId.get(productId);

        const originalRate = product.originalPrice;
        const finalRate = round2(originalRate * (1 - DISCOUNT_PERCENT / 100));
        const lineTotal = round2(finalRate * quantity);
        const lineOriginal = round2(originalRate * quantity);

        items.push({
            productId,
            name: product.name,
            unit: product.unit || '',
            quantity,
            originalRate,
            discountPercent: DISCOUNT_PERCENT,
            finalRate,
            lineTotal
        });

        originalTotal += lineOriginal;
        finalTotal += lineTotal;
        totalItems += quantity;
    }

    originalTotal = round2(originalTotal);
    finalTotal = round2(finalTotal);

    return {
        items,
        totals: {
            originalTotal,
            // Derived by subtraction so the three figures always reconcile,
            // even after rounding each line.
            discountAmount: round2(originalTotal - finalTotal),
            discountPercent: DISCOUNT_PERCENT,
            finalTotal,
            totalItems
        }
    };
}

module.exports = { priceOrder, DISCOUNT_PERCENT };
