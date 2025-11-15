// Biller Dashboard Functions

let currentUser = null;

// Initialize biller dashboard
async function initBiller() {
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

        loadJobQueue();
        setupInvoiceForm();
        
        // Refresh queue every 5 seconds
        setInterval(loadJobQueue, 5000);
    } catch (error) {
        console.error('Error initializing biller dashboard:', error);
    }
}

// Load job queue
async function loadJobQueue() {
    try {
        const allJobs = await getAll('jobs');
        const billingJobs = allJobs.filter(job => job.status === 'billing');
        
        const queueDiv = document.getElementById('jobQueue');
        if (!queueDiv) return;

        if (billingJobs.length === 0) {
            queueDiv.innerHTML = '<p>No jobs ready for billing</p>';
            return;
        }

        // Get customer and laborer details
        const jobsWithDetails = await Promise.all(
            billingJobs.map(async (job) => {
                const customer = await get('customers', job.customerId);
                const laborer = await get('users', job.laborerId);
                return { ...job, customer, laborer };
            })
        );

        queueDiv.innerHTML = jobsWithDetails.map(job => {
            const subtotal = job.items.reduce((sum, item) => sum + item.total, 0);
            
            return `
                <div class="job-item-card">
                    <div class="card-header">
                        <div>
                            <strong>Job #${job.id}</strong>
                            <span class="status-badge status-${job.status}">${job.status}</span>
                        </div>
                        <button class="btn btn-primary" onclick="openInvoiceModal(${job.id})">Generate Invoice</button>
                    </div>
                    <p><strong>Customer:</strong> ${job.customer ? job.customer.fullName : 'Unknown'}</p>
                    <p><strong>Laborer:</strong> ${job.laborer ? job.laborer.fullName : 'Unknown'}</p>
                    <p><strong>Items:</strong> ${job.items.length}</p>
                    <p><strong>Subtotal:</strong> ${formatCurrency(subtotal)}</p>
                    <p><strong>Created:</strong> ${formatDate(job.createdAt)}</p>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading job queue:', error);
    }
}

// Open invoice modal
async function openInvoiceModal(jobId) {
    try {
        const job = await get('jobs', jobId);
        if (!job) return;

        const customer = await get('customers', job.customerId);
        const laborer = await get('users', job.laborerId);

        const modal = document.getElementById('invoiceModal');
        const detailsDiv = document.getElementById('invoiceJobDetails');
        const previewDiv = document.getElementById('invoicePreview');

        detailsDiv.innerHTML = `
            <div class="selected-customer">
                <p><strong>Job #${job.id}</strong></p>
                <p><strong>Customer:</strong> ${customer ? customer.fullName : 'Unknown'}</p>
                <p><strong>Laborer:</strong> ${laborer ? laborer.fullName : 'Unknown'}</p>
            </div>
        `;

        // Store job ID for form submission
        modal.dataset.jobId = jobId;

        // Preview invoice
        updateInvoicePreview(job, customer, 0);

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

        // Discount input handler
        const discountInput = document.getElementById('invoiceDiscount');
        if (discountInput) {
            discountInput.addEventListener('input', () => {
                const discount = parseFloat(discountInput.value) || 0;
                updateInvoicePreview(job, customer, discount);
            });
        }
    } catch (error) {
        console.error('Error opening invoice modal:', error);
    }
}

// Update invoice preview
function updateInvoicePreview(job, customer, discount) {
    const previewDiv = document.getElementById('invoicePreview');
    const subtotal = job.items.reduce((sum, item) => sum + item.total, 0);
    const discountAmount = (subtotal * discount) / 100;
    const grandTotal = subtotal - discountAmount;

    previewDiv.innerHTML = `
        <div class="invoice-preview">
            <h3>Invoice Preview</h3>
            <table>
                <thead>
                    <tr>
                        <th>Service Name</th>
                        <th>Qty</th>
                        <th>Unit Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${job.items.map(item => `
                        <tr>
                            <td>${item.name}</td>
                            <td>${item.quantity}</td>
                            <td>${formatCurrency(item.unitPrice)}</td>
                            <td>${formatCurrency(item.total)}</td>
                        </tr>
                    `).join('')}
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="3"><strong>Subtotal:</strong></td>
                        <td><strong>${formatCurrency(subtotal)}</strong></td>
                    </tr>
                    <tr>
                        <td colspan="3"><strong>Discount (${discount}%):</strong></td>
                        <td><strong>${formatCurrency(discountAmount)}</strong></td>
                    </tr>
                    <tr>
                        <td colspan="3"><strong>Grand Total:</strong></td>
                        <td><strong>${formatCurrency(grandTotal)}</strong></td>
                    </tr>
                </tfoot>
            </table>
        </div>
    `;
}

// Setup invoice form
function setupInvoiceForm() {
    const form = document.getElementById('invoiceForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const modal = document.getElementById('invoiceModal');
            const jobId = parseInt(modal.dataset.jobId);
            const discount = parseFloat(document.getElementById('invoiceDiscount').value) || 0;

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Generating...';

            try {
                const job = await get('jobs', jobId);
                if (!job) {
                    showMessage('invoiceMessage', 'Job not found', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                    return;
                }

                const customer = await get('customers', job.customerId);
                const subtotal = job.items.reduce((sum, item) => sum + item.total, 0);
                const discountAmount = (subtotal * discount) / 100;
                const grandTotal = subtotal - discountAmount;

                // Generate invoice
                const invoiceNo = generateInvoiceNumber();
                const invoice = await add('invoices', {
                    invoiceNo: invoiceNo,
                    jobId: jobId,
                    customerId: job.customerId,
                    billerId: currentUser.id,
                    date: new Date().toISOString(),
                    items: job.items,
                    subtotal: subtotal,
                    discount: discountAmount,
                    grandTotal: grandTotal,
                    paymentMethod: '',
                    paymentStatus: 'unpaid',
                    amountPaid: 0,
                    dueAmount: grandTotal,
                    createdAt: new Date().toISOString()
                });

                // Update job status
                job.status = 'billed';
                job.updatedAt = new Date().toISOString();
                await update('jobs', job);

                showMessage('invoiceMessage', `Invoice #${invoiceNo} generated successfully!`, 'success');
                
                setTimeout(() => {
                    modal.style.display = 'none';
                    form.reset();
                    loadJobQueue();
                }, 1500);
            } catch (error) {
                console.error('Error generating invoice:', error);
                showMessage('invoiceMessage', 'Error generating invoice', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Make functions available globally
window.openInvoiceModal = openInvoiceModal;

// Initialize on page load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        if (window.location.pathname.includes('biller.html')) {
            initBiller();
        }
    });
}

