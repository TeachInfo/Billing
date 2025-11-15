// Cashier Dashboard Functions

let currentUser = null;

// Initialize cashier dashboard
async function initCashier() {
    try {
        // Wait for database to be ready
        await initDB();
        
        currentUser = getCurrentUser();
        if (!currentUser) {
            window.location.href = 'index.html';
            return;
        }

        // Ensure content section is visible
        const contentSection = document.querySelector('.content-section');
        if (contentSection) {
            contentSection.style.display = 'block';
        }

        loadInvoiceQueue();
        setupPaymentModal();
        
        // Refresh queue every 5 seconds
        setInterval(loadInvoiceQueue, 5000);
    } catch (error) {
        console.error('Error initializing cashier dashboard:', error);
    }
}

// Load invoice queue
async function loadInvoiceQueue() {
    try {
        const allInvoices = await getAll('invoices');
        const unpaidInvoices = allInvoices.filter(inv => inv.paymentStatus === 'unpaid');
        
        const queueDiv = document.getElementById('invoiceQueue');
        if (!queueDiv) return;

        if (unpaidInvoices.length === 0) {
            queueDiv.innerHTML = '<p>No invoices awaiting payment</p>';
            return;
        }

        // Get customer details
        const invoicesWithDetails = await Promise.all(
            unpaidInvoices.map(async (invoice) => {
                const customer = await get('customers', invoice.customerId);
                return { ...invoice, customer };
            })
        );

        queueDiv.innerHTML = invoicesWithDetails.map(invoice => `
            <div class="invoice-card">
                <div class="card-header">
                    <div>
                        <strong>Invoice #${invoice.invoiceNo}</strong>
                        <span class="status-badge status-${invoice.paymentStatus}">${invoice.paymentStatus}</span>
                    </div>
                    <div>
                        <button class="btn btn-secondary" onclick="viewInvoice(${invoice.id})" style="margin-right: 10px;">View</button>
                        <button class="btn btn-primary" onclick="openPaymentModal(${invoice.id})">Process Payment</button>
                    </div>
                </div>
                <p><strong>Customer:</strong> ${invoice.customer ? invoice.customer.fullName : 'Unknown'}</p>
                <p><strong>Date:</strong> ${formatDate(invoice.date)}</p>
                <p><strong>Grand Total:</strong> ${formatCurrency(invoice.grandTotal)}</p>
                <p><strong>Due Amount:</strong> ${formatCurrency(invoice.dueAmount)}</p>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading invoice queue:', error);
    }
}

// Open payment modal
async function openPaymentModal(invoiceId) {
    try {
        const invoice = await get('invoices', invoiceId);
        if (!invoice) return;

        const customer = await get('customers', invoice.customerId);

        const modal = document.getElementById('paymentModal');
        const detailsDiv = document.getElementById('paymentInvoiceDetails');

        detailsDiv.innerHTML = `
            <div class="selected-customer">
                <p><strong>Invoice #${invoice.invoiceNo}</strong></p>
                <p><strong>Customer:</strong> ${customer ? customer.fullName : 'Unknown'}</p>
                <p><strong>WhatsApp:</strong> ${customer ? customer.whatsapp : 'N/A'}</p>
                <p><strong>Grand Total:</strong> ${formatCurrency(invoice.grandTotal)}</p>
                <p><strong>Due Amount:</strong> ${formatCurrency(invoice.dueAmount)}</p>
            </div>
        `;

        // Set max payment amount
        const paymentAmountInput = document.getElementById('paymentAmount');
        if (paymentAmountInput) {
            paymentAmountInput.max = invoice.dueAmount;
            paymentAmountInput.value = invoice.dueAmount;
        }

        // Store invoice ID and customer for form submission
        modal.dataset.invoiceId = invoiceId;
        modal.dataset.customerWhatsapp = customer ? customer.whatsapp : '';

        modal.style.display = 'block';

        // Close modal handlers
        const closeBtn = modal.querySelector('.close');
        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };

        window.onclick = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        };
    } catch (error) {
        console.error('Error opening payment modal:', error);
    }
}

// Setup payment modal
function setupPaymentModal() {
    const form = document.getElementById('paymentForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const modal = document.getElementById('paymentModal');
            const invoiceId = parseInt(modal.dataset.invoiceId);
            const customerWhatsapp = modal.dataset.customerWhatsapp;
            
            const paymentMethod = document.getElementById('paymentMethod').value;
            const paymentAmount = parseFloat(document.getElementById('paymentAmount').value);
            const sendSMS = document.getElementById('sendSMS').checked;
            const sendWhatsApp = document.getElementById('sendWhatsApp').checked;

            if (!paymentMethod) {
                showMessage('paymentMessage', 'Please select a payment method', 'error');
                return;
            }

            if (paymentAmount <= 0) {
                showMessage('paymentMessage', 'Payment amount must be greater than 0', 'error');
                return;
            }

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Processing...';

            try {
                const invoice = await get('invoices', invoiceId);
                if (!invoice) {
                    showMessage('paymentMessage', 'Invoice not found', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                    return;
                }

                if (paymentAmount > invoice.dueAmount) {
                    showMessage('paymentMessage', 'Payment amount cannot exceed due amount', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                    return;
                }

                // Record payment
                await add('payments', {
                    invoiceId: invoiceId,
                    amount: paymentAmount,
                    method: paymentMethod,
                    date: new Date().toISOString(),
                    cashierId: currentUser.id
                });

                // Update invoice
                invoice.amountPaid += paymentAmount;
                invoice.dueAmount -= paymentAmount;
                invoice.paymentMethod = paymentMethod;
                
                if (invoice.dueAmount <= 0) {
                    invoice.paymentStatus = 'paid';
                    
                    // Update job status
                    const job = await get('jobs', invoice.jobId);
                    if (job) {
                        job.status = 'paid';
                        job.updatedAt = new Date().toISOString();
                        await update('jobs', job);
                    }
                }
                
                await update('invoices', invoice);

                // Send notifications
                let notificationStatus = '';
                if (sendSMS && customerWhatsapp) {
                    const smsMessage = `Payment received for Invoice #${invoice.invoiceNo}. Amount: ${formatCurrency(paymentAmount)}. Thank you!`;
                    const smsResult = await sendSMSNotification(customerWhatsapp, smsMessage);
                    if (smsResult.success) {
                        notificationStatus += 'SMS sent. ';
                    }
                }

                if (sendWhatsApp && customerWhatsapp) {
                    const whatsappMessage = `Payment received for Invoice #${invoice.invoiceNo}. Amount: ${formatCurrency(paymentAmount)}. Thank you!`;
                    sendWhatsAppNotification(customerWhatsapp, whatsappMessage);
                    notificationStatus += 'WhatsApp opened. ';
                }

                showMessage('paymentMessage', `Payment processed successfully! ${notificationStatus}`, 'success');
                
                setTimeout(() => {
                    modal.style.display = 'none';
                    form.reset();
                    loadInvoiceQueue();
                }, 2000);
            } catch (error) {
                console.error('Error processing payment:', error);
                showMessage('paymentMessage', 'Error processing payment', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// View invoice
async function viewInvoice(invoiceId) {
    try {
        const invoice = await get('invoices', invoiceId);
        if (!invoice) {
            alert('Invoice not found');
            return;
        }

        const customer = await get('customers', invoice.customerId);
        const biller = await get('users', invoice.billerId);
        const html = await generateInvoiceHTML(invoice, customer, biller);

        const modal = document.getElementById('invoiceViewModal');
        const contentDiv = document.getElementById('invoiceViewContent');
        contentDiv.innerHTML = html;

        // Store invoice ID for print/export
        modal.dataset.invoiceId = invoiceId;

        modal.style.display = 'block';

        // Close modal handlers
        const closeBtn = modal.querySelector('.close');
        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };

        window.onclick = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        };

        // Setup print and export buttons
        const printBtn = document.getElementById('printInvoiceBtn');
        const exportBtn = document.getElementById('exportInvoicePdfBtn');

        if (printBtn) {
            printBtn.onclick = () => {
                printInvoice(invoiceId);
            };
        }

        if (exportBtn) {
            exportBtn.onclick = () => {
                exportInvoiceToPDF(invoiceId);
            };
        }
    } catch (error) {
        console.error('Error viewing invoice:', error);
        alert('Error loading invoice');
    }
}

// Make functions available globally
window.openPaymentModal = openPaymentModal;
window.viewInvoice = viewInvoice;

// Initialize on page load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        if (window.location.pathname.includes('cashier.html')) {
            initCashier();
        }
    });
}

