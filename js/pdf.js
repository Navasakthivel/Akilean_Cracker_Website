window.generateAndDownloadPDF = async () => {
    try {
        const template = document.getElementById('invoice-pdf-template');
        if (!template) throw new Error("Template not found");
        
        // 1. Populate the template with current data
        const cart = getCart();
        const totals = calculateCartTotals();
        const invoiceMeta = window.currentInvoiceMeta || { invoiceNo: 'N/A', formattedDate: new Date().toLocaleDateString() };
        
        document.getElementById('pdfInvoiceNo').textContent = invoiceMeta.invoiceNo;
        document.getElementById('pdfInvoiceDate').textContent = invoiceMeta.formattedDate;
        
        const tbody = document.getElementById('pdfTableBody');
        tbody.innerHTML = '';
        
        let sno = 1;
        cart.forEach(item => {
            const product = getProductById(item.productId);
            if (!product) return;
            
            const { discountAmount, finalPrice } = calculateProductDiscount(product.originalPrice);
            const originalTotal = product.originalPrice * item.quantity;
            const finalTotal = finalPrice * item.quantity;
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${sno}</td>
                <td>
                    <strong>${product.name}</strong><br>
                    <small style="color: #666;">${product.tamilName}</small>
                </td>
                <td>${item.quantity}</td>
                <td>${formatCurrency(product.originalPrice)}</td>
                <td>${formatCurrency(originalTotal)}</td>
                <td style="color: green;">80%</td>
                <td>${formatCurrency(finalPrice)}</td>
                <td>${formatCurrency(finalTotal)}</td>
            `;
            tbody.appendChild(tr);
            sno++;
        });
        
        document.getElementById('pdfOriginalTotal').textContent = formatCurrency(totals.originalTotal);
        document.getElementById('pdfDiscountTotal').textContent = "-" + formatCurrency(totals.discountAmount);
        document.getElementById('pdfFinalTotal').textContent = formatCurrency(totals.finalTotal);
        
        // 2. Generate PDF
        // Make sure html2canvas and jsPDF are loaded
        if (typeof html2canvas === 'undefined' || typeof window.jspdf === 'undefined') {
            console.warn("PDF libraries not loaded yet.");
            return;
        }

        const canvas = await html2canvas(template, {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
        
        const filename = `Akilen_Cracker_Order_${invoiceMeta.invoiceNo}.pdf`;
        pdf.save(filename);
        
        return true;
    } catch (error) {
        console.error("PDF generation failed:", error);
        return false;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Bind to manual download buttons if they exist
    const downloadBtn1 = document.getElementById('downloadPdfBtn');
    const downloadBtn2 = document.getElementById('downloadPdfBtn2');
    
    if (downloadBtn1) {
        downloadBtn1.addEventListener('click', async () => {
            if (typeof showToast === 'function') showToast("Generating PDF...");
            await window.generateAndDownloadPDF();
            if (typeof showToast === 'function') showToast("PDF Downloaded successfully!");
        });
    }
    
    if (downloadBtn2) {
        downloadBtn2.addEventListener('click', async () => {
            if (typeof showToast === 'function') showToast("Generating PDF...");
            await window.generateAndDownloadPDF();
            if (typeof showToast === 'function') showToast("PDF Downloaded successfully!");
        });
    }
});
