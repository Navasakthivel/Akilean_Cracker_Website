document.addEventListener('DOMContentLoaded', () => {
    const sendWhatsAppBtn = document.getElementById('sendWhatsAppBtn');
    if (!sendWhatsAppBtn) return;

    const modal = document.getElementById('whatsappModal');
    const steps = [
        document.getElementById('step1'),
        document.getElementById('step2'),
        document.getElementById('step3'),
        document.getElementById('step4'),
        document.getElementById('step5')
    ];
    
    const ownerWhatsAppNumber = "919345557536"; // Use correct format for wa.me link

    const buildWhatsAppMessage = () => {
        const cart = getCart();
        const totals = calculateCartTotals();
        const invoiceMeta = window.currentInvoiceMeta;
        
        let message = `Hello AKILEN CRACKER,\n\nI would like to place an order.\n\n`;
        message += `Invoice No: ${invoiceMeta.invoiceNo}\n`;
        message += `Total Items: ${totals.totalItems}\n\n`;
        
        // Add itemized list to the whatsapp message as well for clarity
        message += `--- ORDER DETAILS ---\n`;
        cart.forEach((item, index) => {
            const product = getProductById(item.productId);
            if (product) {
                const { finalPrice } = calculateProductDiscount(product.originalPrice);
                message += `${index + 1}. ${product.name} (Qty: ${item.quantity}) - ₹${finalPrice * item.quantity}\n`;
            }
        });
        message += `---------------------\n\n`;
        
        // Final Totals
        message += `Original Amount: ₹${totals.originalTotal.toFixed(2)}\n`;
        message += `80% Discount: ₹${totals.discountAmount.toFixed(2)}\n`;
        message += `Final Payable Amount: ₹${totals.finalTotal.toFixed(2)}\n\n`;
        
        message += `Please confirm my order.`;
        
        return encodeURIComponent(message);
    };

    sendWhatsAppBtn.addEventListener('click', () => {
        // Show modal
        modal.classList.add('active');
        
        // Simulate processing steps
        const processSteps = async () => {
            for (let i = 0; i < 4; i++) {
                // If we are at step 2 (Invoice ready), generate the PDF here!
                if (i === 1) {
                    await window.generateAndDownloadPDF();
                } else {
                    await new Promise(r => setTimeout(r, 400)); // 400ms per step
                }
                
                steps[i].classList.add('done');
                steps[i].innerHTML = `<span class="icon" style="color:var(--accent-green)">✓</span> ${steps[i].textContent.replace('○', '').trim()}`;
            }
            
            // Show opening WhatsApp spinner
            steps[4].style.display = 'flex';
            
            // Wait 800ms before actually opening
            await new Promise(r => setTimeout(r, 800));
            
            // Alert user to attach the PDF
            alert("Your PDF bill has been automatically downloaded!\n\nPlease attach it to the WhatsApp chat that is about to open.");
            
            const encodedMessage = buildWhatsAppMessage();
            const waUrl = `https://wa.me/${ownerWhatsAppNumber}?text=${encodedMessage}`;
            
            // Navigate current window to bypass popup blockers instead of opening a new tab
            window.location.href = waUrl;
            
            // Hide modal
            modal.classList.remove('active');
            
            // Switch UI State
            document.getElementById('actionContainer').style.display = 'none';
            document.getElementById('whatsappOpenedState').classList.add('active');
            
            // Clear cart as the order has been initiated
            // localStorage.removeItem('akilen_cart');
            // Actually, keep cart until they confirm or maybe don't clear it so they don't lose it if wa fails
        };
        
        processSteps();
    });
});
