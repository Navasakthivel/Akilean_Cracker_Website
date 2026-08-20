document.addEventListener('DOMContentLoaded', () => {
    // Only run on the billing page
    if (!document.getElementById('invoiceTableBody')) return;

    const cart = getCart();
    
    // Redirect back to home if cart is empty
    if (cart.length === 0) {
        window.location.href = '../index.html';
        return;
    }

    // The invoice number is issued by the server when the order is saved, so it
    // stays blank until then. The previous localStorage counter was per-browser
    // and handed every first-time visitor the same number (AK-2026-001250), as
    // well as burning a number on every page refresh.
    const showInvoiceDate = () => {
        const formattedDate = new Date().toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('invoiceDate').textContent = formattedDate;
        return formattedDate;
    };

    const formattedDate = showInvoiceDate();
    document.getElementById('invoiceNo').textContent = '—';

    // Render Invoice Table and Cards
    const renderInvoice = () => {
        const tableBody = document.getElementById('invoiceTableBody');
        const mobileCards = document.getElementById('mobileInvoiceCards');
        
        tableBody.innerHTML = '';
        mobileCards.innerHTML = '';
        
        let sno = 1;
        
        cart.forEach(item => {
            const product = getProductById(item.productId);
            if (!product) return;
            
            const originalTotal = product.originalPrice * item.quantity;
            const { discountAmount, finalPrice } = calculateProductDiscount(product.originalPrice);
            const finalTotal = finalPrice * item.quantity;
            const totalDiscountAmount = discountAmount * item.quantity;
            
            // Desktop Table Row
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${sno}</td>
                <td>
                    <div style="font-weight: 600;">${product.name}</div>
                    ${product.tamilName ? `<div style="font-size: 0.875rem; color: var(--text-muted);">${product.tamilName}</div>` : ''}
                </td>
                <td>${item.quantity}</td>
                <td>${formatCurrency(product.originalPrice)}</td>
                <td>${formatCurrency(originalTotal)}</td>
                <td style="color: var(--accent-green);">80%</td>
                <td>${formatCurrency(finalPrice)}</td>
                <td>${formatCurrency(finalTotal)}</td>
            `;
            tableBody.appendChild(tr);
            
            // Mobile Stacked Card
            const card = document.createElement('div');
            card.className = 'invoice-card';
            card.innerHTML = `
                <div class="invoice-card-header">
                    <span>${sno}. ${product.name}</span>
                    <span>Qty: ${item.quantity}</span>
                </div>
                <div class="invoice-card-row">
                    <span>Original:</span>
                    <span>${formatCurrency(product.originalPrice)} × ${item.quantity} = ${formatCurrency(originalTotal)}</span>
                </div>
                <div class="invoice-card-row">
                    <span>Discount (80%):</span>
                    <span style="color: var(--accent-green);">- ${formatCurrency(totalDiscountAmount)}</span>
                </div>
                <div class="invoice-card-final">
                    <span>Final:</span>
                    <span>${formatCurrency(finalPrice)} × ${item.quantity} = ${formatCurrency(finalTotal)}</span>
                </div>
            `;
            mobileCards.appendChild(card);
            
            sno++;
        });
        
        // Update Summary
        const totals = calculateCartTotals();
        document.getElementById('billOriginalTotal').textContent = formatCurrency(totals.originalTotal);
        document.getElementById('billDiscountTotal').textContent = "-" + formatCurrency(totals.discountAmount);
        document.getElementById('billFinalTotal').textContent = formatCurrency(totals.finalTotal);
    };

    renderInvoice();

    // Shared with js/pdf.js and js/checkout.js. currentOrder is filled in only
    // after the server saves the order and issues a real invoice number.
    window.invoiceDisplayDate = formattedDate;
    window.currentOrder = null;
});
