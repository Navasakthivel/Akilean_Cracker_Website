document.addEventListener('DOMContentLoaded', () => {
    // Only run on the billing page
    if (!document.getElementById('invoiceTableBody')) return;

    const cart = getCart();
    
    // Redirect back to home if cart is empty
    if (cart.length === 0) {
        window.location.href = '../index.html';
        return;
    }

    // Generate Invoice Number and Date
    const generateInvoiceMeta = () => {
        let lastInvoiceStr = localStorage.getItem('akilen_last_invoice');
        let nextNumber = 1;
        
        if (lastInvoiceStr) {
            nextNumber = parseInt(lastInvoiceStr) + 1;
        } else {
            // For demo purposes, start at a random realistic number
            nextNumber = 1250;
        }
        
        localStorage.setItem('akilen_last_invoice', nextNumber.toString());
        
        const pad = (num, size) => {
            let s = num + "";
            while (s.length < size) s = "0" + s;
            return s;
        }
        
        const invoiceNo = `AK-2026-${pad(nextNumber, 6)}`;
        document.getElementById('invoiceNo').textContent = invoiceNo;
        
        const date = new Date();
        const formattedDate = date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('invoiceDate').textContent = formattedDate;
        
        return { invoiceNo, formattedDate };
    };

    const invoiceMeta = generateInvoiceMeta();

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
                    <div style="font-size: 0.875rem; color: var(--text-muted);">${product.tamilName}</div>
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
    
    // Store globally for other scripts (pdf, whatsapp)
    window.currentInvoiceMeta = invoiceMeta;
});
