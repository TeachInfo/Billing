// Invoice Generation and PDF Export

// Generate invoice HTML
async function generateInvoiceHTML(invoice, customer, biller) {
    const settings = await get('settings', 1);
    const logoHTML = settings && settings.logo ? `<img src="${settings.logo}" alt="Logo" style="max-width: 150px; max-height: 150px;">` : '';
    const shopName = settings ? settings.shopName : 'Printing Shop';
    const shopContact = settings ? settings.shopContact : '';

    return `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 800px; margin: 0 auto; padding: 30px; background: white;">
            <!-- Header -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 40px; padding: 25px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 15px; box-shadow: 0 8px 25px rgba(102, 126, 234, 0.3);">
                <div style="background: white; padding: 10px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.2);">
                    ${logoHTML}
                </div>
                <div style="text-align: right; color: white;">
                    <h1 style="color: white; margin: 0; font-size: 32px; font-weight: 800; text-shadow: 0 2px 10px rgba(0,0,0,0.2);">${shopName}</h1>
                    <p style="margin: 8px 0 0 0; color: rgba(255,255,255,0.9); font-size: 14px; line-height: 1.6;">${shopContact}</p>
                </div>
            </div>

            <!-- Invoice Info -->
            <div style="margin-bottom: 35px; padding: 20px; background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 12px; border-left: 5px solid #667eea;">
                <h2 style="color: #667eea; margin: 0 0 15px 0; font-size: 28px; font-weight: 700; letter-spacing: 2px;">INVOICE</h2>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Invoice No</strong>
                        <p style="margin: 5px 0 0 0; font-size: 18px; font-weight: 700; color: #333;">${invoice.invoiceNo}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Date</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; font-weight: 600; color: #333;">${formatDate(invoice.date)}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Biller</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; color: #333;">${biller ? biller.fullName : 'N/A'}</p>
                    </div>
                </div>
            </div>

            <!-- Customer Info -->
            <div style="background: linear-gradient(135deg, #e7f3ff 0%, #d1ecf1 100%); padding: 20px; border-radius: 12px; margin-bottom: 35px; border-left: 5px solid #3b82f6; box-shadow: 0 4px 15px rgba(0,0,0,0.08);">
                <h3 style="margin: 0 0 15px 0; color: #3b82f6; font-size: 20px; font-weight: 700;">Customer Information</h3>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Name</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; font-weight: 600; color: #333;">${customer ? customer.fullName : 'N/A'}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">NIC</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; color: #333;">${customer ? customer.nationalId : 'N/A'}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Address</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; color: #333;">${customer ? customer.address : 'N/A'}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">WhatsApp</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; color: #333;">${customer ? customer.whatsapp : 'N/A'}</p>
                    </div>
                </div>
            </div>

            <!-- Items Table -->
            <div style="margin-bottom: 35px; overflow: hidden; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white;">
                            <th style="padding: 15px; text-align: left; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Service Name</th>
                            <th style="padding: 15px; text-align: center; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Qty</th>
                            <th style="padding: 15px; text-align: right; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Unit Price</th>
                            <th style="padding: 15px; text-align: right; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${invoice.items.map((item, index) => `
                            <tr style="background: ${index % 2 === 0 ? '#ffffff' : '#f8f9fa'};">
                                <td style="padding: 15px; border-bottom: 1px solid #e0e0e0; font-size: 15px; color: #333;">${item.name}</td>
                                <td style="padding: 15px; text-align: center; border-bottom: 1px solid #e0e0e0; font-size: 15px; color: #333; font-weight: 600;">${item.quantity}</td>
                                <td style="padding: 15px; text-align: right; border-bottom: 1px solid #e0e0e0; font-size: 15px; color: #333;">${formatCurrency(item.unitPrice)}</td>
                                <td style="padding: 15px; text-align: right; border-bottom: 1px solid #e0e0e0; font-size: 15px; color: #333; font-weight: 600;">${formatCurrency(item.total)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <!-- Summary -->
            <div style="margin-bottom: 35px; margin-left: auto; max-width: 350px;">
                <div style="background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); padding: 20px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.08);">
                    <div style="display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 2px solid #e0e0e0;">
                        <span style="font-size: 15px; color: #666; font-weight: 600;">Subtotal:</span>
                        <span style="font-size: 16px; color: #333; font-weight: 700;">${formatCurrency(invoice.subtotal)}</span>
                    </div>
                    ${invoice.discount > 0 ? `
                        <div style="display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 2px solid #e0e0e0;">
                            <span style="font-size: 15px; color: #666; font-weight: 600;">Discount:</span>
                            <span style="font-size: 16px; color: #dc3545; font-weight: 700;">-${formatCurrency(invoice.discount)}</span>
                        </div>
                    ` : ''}
                    <div style="display: flex; justify-content: space-between; padding: 18px 0 0 0; margin-top: 10px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); margin: 10px -20px -20px -20px; padding: 20px; border-radius: 0 0 12px 12px;">
                        <span style="font-size: 18px; color: white; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">Grand Total:</span>
                        <span style="font-size: 24px; color: white; font-weight: 800;">${formatCurrency(invoice.grandTotal)}</span>
                    </div>
                </div>
            </div>

            <!-- Payment -->
            <div style="background: linear-gradient(135deg, ${invoice.paymentStatus === 'paid' ? '#d4edda 0%, #c3e6cb 100%' : '#fff3cd 0%, #ffeaa7 100%'}); padding: 20px; border-radius: 12px; margin-bottom: 35px; border-left: 5px solid ${invoice.paymentStatus === 'paid' ? '#28a745' : '#ffc107'}; box-shadow: 0 4px 15px rgba(0,0,0,0.08);">
                <h3 style="margin: 0 0 15px 0; color: ${invoice.paymentStatus === 'paid' ? '#28a745' : '#856404'}; font-size: 20px; font-weight: 700;">Payment Information</h3>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Payment Method</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; color: #333; font-weight: 600;">${invoice.paymentMethod ? invoice.paymentMethod.charAt(0).toUpperCase() + invoice.paymentMethod.slice(1).replace('_', ' ') : 'Not specified'}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Payment Status</strong>
                        <p style="margin: 5px 0 0 0; font-size: 18px; color: ${invoice.paymentStatus === 'paid' ? '#28a745' : '#dc3545'}; font-weight: 800; text-transform: uppercase;">${invoice.paymentStatus === 'paid' ? '✓ Paid' : '⚠ Unpaid'}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Amount Paid</strong>
                        <p style="margin: 5px 0 0 0; font-size: 16px; color: #333; font-weight: 600;">${formatCurrency(invoice.amountPaid)}</p>
                    </div>
                    <div>
                        <strong style="color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Due Amount</strong>
                        <p style="margin: 5px 0 0 0; font-size: 18px; color: ${invoice.dueAmount > 0 ? '#dc3545' : '#28a745'}; font-weight: 800;">${formatCurrency(invoice.dueAmount)}</p>
                    </div>
                </div>
            </div>

            <!-- Footer -->
            <div style="text-align: center; margin-top: 50px; padding: 30px; background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 12px; border-top: 4px solid #667eea;">
                <p style="margin: 0 0 15px 0; font-size: 20px; font-weight: 700; color: #667eea; letter-spacing: 1px;">Thank you for your business!</p>
                ${settings && settings.terms ? `<p style="margin: 10px 0 0 0; font-size: 13px; color: #666; line-height: 1.8; font-style: italic;">${settings.terms}</p>` : '<p style="margin: 10px 0 0 0; font-size: 12px; color: #999;">We appreciate your trust in our services</p>'}
            </div>
        </div>
    `;
}

// Export invoice to PDF
async function exportInvoiceToPDF(invoiceId) {
    try {
        const invoice = await get('invoices', invoiceId);
        if (!invoice) {
            alert('Invoice not found');
            return;
        }

        const customer = await get('customers', invoice.customerId);
        const biller = await get('users', invoice.billerId);
        const html = await generateInvoiceHTML(invoice, customer, biller);

        // Create a temporary div to render HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        document.body.appendChild(tempDiv);

        // Use jsPDF with html method
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        
        // Get settings for logo
        const settings = await get('settings', 1);
        
        // Add logo if available
        if (settings && settings.logo) {
            try {
                // Convert base64 to image and add to PDF
                doc.addImage(settings.logo, 'PNG', 15, 10, 40, 20);
            } catch (e) {
                console.error('Error adding logo to PDF:', e);
            }
        }

        // Add shop name
        const shopName = settings ? settings.shopName : 'Printing Shop';
        doc.setFontSize(18);
        doc.setTextColor(102, 126, 234);
        doc.text(shopName, 150, 20, { align: 'right' });

        // Invoice title
        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text('INVOICE', 15, 45);

        // Invoice details
        doc.setFontSize(10);
        doc.text(`Invoice No: ${invoice.invoiceNo}`, 15, 55);
        doc.text(`Date: ${formatDate(invoice.date)}`, 100, 55);
        doc.text(`Biller: ${biller ? biller.fullName : 'N/A'}`, 15, 60);

        // Customer info
        let yPos = 70;
        doc.setFontSize(12);
        doc.setTextColor(102, 126, 234);
        doc.text('Customer Information', 15, yPos);
        yPos += 7;
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.text(`Name: ${customer ? customer.fullName : 'N/A'}`, 15, yPos);
        yPos += 5;
        doc.text(`NIC: ${customer ? customer.nationalId : 'N/A'}`, 15, yPos);
        yPos += 5;
        doc.text(`Address: ${customer ? customer.address : 'N/A'}`, 15, yPos);
        yPos += 5;
        doc.text(`WhatsApp: ${customer ? customer.whatsapp : 'N/A'}`, 15, yPos);
        yPos += 10;

        // Items table header
        doc.setFillColor(102, 126, 234);
        doc.rect(15, yPos, 180, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(10);
        doc.text('Service Name', 17, yPos + 6);
        doc.text('Qty', 100, yPos + 6);
        doc.text('Unit Price', 130, yPos + 6);
        doc.text('Total', 170, yPos + 6);
        yPos += 8;

        // Items
        doc.setTextColor(0, 0, 0);
        invoice.items.forEach(item => {
            if (yPos > 250) {
                doc.addPage();
                yPos = 20;
            }
            doc.text(item.name.substring(0, 40), 17, yPos + 5);
            doc.text(item.quantity.toString(), 100, yPos + 5);
            doc.text(formatCurrency(item.unitPrice), 130, yPos + 5);
            doc.text(formatCurrency(item.total), 170, yPos + 5);
            yPos += 6;
        });

        yPos += 5;

        // Summary
        doc.text(`Subtotal: ${formatCurrency(invoice.subtotal)}`, 130, yPos + 5);
        yPos += 6;
        if (invoice.discount > 0) {
            doc.text(`Discount: ${formatCurrency(invoice.discount)}`, 130, yPos + 5);
            yPos += 6;
        }
        doc.setFontSize(12);
        doc.setFillColor(102, 126, 234);
        doc.rect(120, yPos, 75, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.text(`Grand Total: ${formatCurrency(invoice.grandTotal)}`, 125, yPos + 6);
        yPos += 15;

        // Payment info
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.text(`Payment Method: ${invoice.paymentMethod || 'Not specified'}`, 15, yPos + 5);
        yPos += 6;
        doc.text(`Payment Status: ${invoice.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}`, 15, yPos + 5);
        yPos += 6;
        doc.text(`Amount Paid: ${formatCurrency(invoice.amountPaid)}`, 15, yPos + 5);
        yPos += 6;
        doc.text(`Due Amount: ${formatCurrency(invoice.dueAmount)}`, 15, yPos + 5);

        // Footer
        yPos = 280;
        doc.setFontSize(10);
        doc.text('Thank you for your business!', 105, yPos, { align: 'center' });

        // Save PDF
        doc.save(`Invoice_${invoice.invoiceNo}.pdf`);

        // Remove temp div
        document.body.removeChild(tempDiv);
    } catch (error) {
        console.error('Error exporting invoice to PDF:', error);
        alert('Error generating PDF');
    }
}

// Print invoice
async function printInvoice(invoiceId) {
    try {
        const invoice = await get('invoices', invoiceId);
        if (!invoice) {
            alert('Invoice not found');
            return;
        }

        const customer = await get('customers', invoice.customerId);
        const biller = await get('users', invoice.billerId);
        const html = await generateInvoiceHTML(invoice, customer, biller);

        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Invoice ${invoice.invoiceNo}</title>
                <style>
                    @media print {
                        @page { margin: 0.5cm; }
                    }
                </style>
            </head>
            <body>
                ${html}
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
        }, 250);
    } catch (error) {
        console.error('Error printing invoice:', error);
        alert('Error printing invoice');
    }
}

