// Laborer Dashboard Functions

let currentUser = null;
let selectedCustomer = null;

// Initialize laborer dashboard
async function initLaborer() {
    currentUser = getCurrentUser();
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    setupNavigation();
    setupCustomerSearch();
    setupRegisterCustomer();
    setupJobForm();
    loadMyJobs();
}

// Setup navigation
function setupNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.content-section');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetSection = btn.getAttribute('data-section');
            
            navButtons.forEach(b => b.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(targetSection).classList.add('active');
        });
    });
}

// Setup customer search
function setupCustomerSearch() {
    const searchBtn = document.getElementById('searchCustomerBtn');
    const searchInput = document.getElementById('customerSearch');

    if (searchBtn) {
        searchBtn.addEventListener('click', searchCustomers);
    }

    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchCustomers();
            }
        });
    }
}

// Search customers
async function searchCustomers() {
    const searchTerm = document.getElementById('customerSearch').value.trim();
    const resultsDiv = document.getElementById('customerSearchResults');

    if (!searchTerm) {
        resultsDiv.innerHTML = '<p>Please enter a search term</p>';
        return;
    }

    try {
        const allCustomers = await getAll('customers');
        const filtered = allCustomers.filter(customer => 
            customer.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.nationalId.includes(searchTerm)
        );

        if (filtered.length === 0) {
            resultsDiv.innerHTML = '<p>No customers found</p>';
            return;
        }

        resultsDiv.innerHTML = filtered.map(customer => `
            <div class="search-result-item" onclick="selectCustomer(${customer.id})">
                <strong>${customer.fullName}</strong><br>
                <small>ID: ${customer.nationalId} | WhatsApp: ${customer.whatsapp}</small>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error searching customers:', error);
        resultsDiv.innerHTML = '<p>Error searching customers</p>';
    }
}

// Select customer
async function selectCustomer(customerId) {
    try {
        selectedCustomer = await get('customers', customerId);
        if (selectedCustomer) {
            document.getElementById('selectedCustomerInfo').innerHTML = `
                <strong>Selected Customer:</strong> ${selectedCustomer.fullName}<br>
                <small>ID: ${selectedCustomer.nationalId} | WhatsApp: ${selectedCustomer.whatsapp}</small>
            `;
            document.getElementById('jobFormContainer').style.display = 'block';
            await loadPriceListForJob();
        }
    } catch (error) {
        console.error('Error selecting customer:', error);
    }
}

// Load price list for job creation
async function loadPriceListForJob() {
    try {
        const allItems = await getAll('priceList');
        const priceListDiv = document.getElementById('priceListItems');
        const allSelects = document.querySelectorAll('.item-name-select');

        if (priceListDiv) {
            if (allItems.length === 0) {
                priceListDiv.innerHTML = '<p style="color: #666;">No price list items available. Admin can add items in Price List section.</p>';
            } else {
                const stationaryItems = allItems.filter(item => item.category === 'stationary');
                const printingItems = allItems.filter(item => item.category === 'printing');
                
                let html = '';
                if (stationaryItems.length > 0) {
                    html += '<div style="margin-bottom: 10px;"><strong>Stationary:</strong> ';
                    html += stationaryItems.map(item => `<span style="margin: 0 10px; padding: 5px 10px; background: white; border-radius: 3px; display: inline-block;">${item.name} - ${formatCurrency(item.price)}</span>`).join('');
                    html += '</div>';
                }
                if (printingItems.length > 0) {
                    html += '<div><strong>Printing:</strong> ';
                    html += printingItems.map(item => `<span style="margin: 0 10px; padding: 5px 10px; background: white; border-radius: 3px; display: inline-block;">${item.name} - ${formatCurrency(item.price)}</span>`).join('');
                    html += '</div>';
                }
                priceListDiv.innerHTML = html;
            }
        }

        // Populate all select dropdowns
        allSelects.forEach(select => {
            // Clear existing options except first
            while (select.options.length > 1) {
                select.remove(1);
            }

            // Add price list items
            allItems.forEach(item => {
                const option = document.createElement('option');
                option.value = item.id;
                option.textContent = `${item.name} (${item.category}) - ${formatCurrency(item.price)}`;
                option.dataset.price = item.price;
                option.dataset.name = item.name;
                select.appendChild(option);
            });
        });
    } catch (error) {
        console.error('Error loading price list:', error);
    }
}

// Select price item from dropdown
function selectPriceItem(selectElement) {
    const selectedOption = selectElement.options[selectElement.selectedIndex];
    if (selectedOption.value) {
        const price = parseFloat(selectedOption.dataset.price);
        const name = selectedOption.dataset.name;
        
        const jobItem = selectElement.closest('.job-item');
        const nameInput = jobItem.querySelector('.item-name');
        const priceInput = jobItem.querySelector('.item-price');
        
        if (nameInput) nameInput.value = name;
        if (priceInput) priceInput.value = price;
    }
}

// Setup register customer
function setupRegisterCustomer() {
    const registerBtn = document.getElementById('registerNewCustomerBtn');
    const cancelBtn = document.getElementById('cancelRegisterBtn');
    const form = document.getElementById('newCustomerForm');

    if (registerBtn) {
        registerBtn.addEventListener('click', () => {
            document.getElementById('registerCustomerForm').style.display = 'block';
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            document.getElementById('registerCustomerForm').style.display = 'none';
            document.getElementById('newCustomerForm').reset();
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const fullName = document.getElementById('newCustomerName').value;
            const nationalId = document.getElementById('newCustomerId').value;
            const address = document.getElementById('newCustomerAddress').value;
            const whatsapp = document.getElementById('newCustomerWhatsapp').value;

            try {
                // Check if customer already exists
                const existingCustomer = await getByIndex('customers', 'nationalId', nationalId);
                if (existingCustomer) {
                    showMessage('jobMessage', 'Customer with this National ID already exists', 'error');
                    return;
                }

                const newCustomer = await add('customers', {
                    fullName: fullName,
                    nationalId: nationalId,
                    address: address,
                    whatsapp: whatsapp,
                    isSpecial: false,
                    createdAt: new Date().toISOString()
                });

                // Get the created customer
                const customers = await getAll('customers');
                const createdCustomer = customers.find(c => c.nationalId === nationalId);
                
                if (createdCustomer) {
                    await selectCustomer(createdCustomer.id);
                    document.getElementById('registerCustomerForm').style.display = 'none';
                    form.reset();
                }
            } catch (error) {
                console.error('Error registering customer:', error);
                showMessage('jobMessage', 'Error registering customer', 'error');
            }
        });
    }
}

// Setup job form
function setupJobForm() {
    const addItemBtn = document.getElementById('addItemBtn');
    const jobForm = document.getElementById('jobForm');

    if (addItemBtn) {
        addItemBtn.addEventListener('click', () => {
            addJobItem();
        });
    }

    // Remove item buttons
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-item')) {
            e.target.closest('.job-item').remove();
        }
    });

    if (jobForm) {
        jobForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!selectedCustomer) {
                showMessage('jobMessage', 'Please select or register a customer first', 'error');
                return;
            }

            const items = [];
            const itemElements = document.querySelectorAll('.job-item');
            
            itemElements.forEach(item => {
                // Get name from either manual input or dropdown selection
                const nameInput = item.querySelector('.item-name');
                const nameSelect = item.querySelector('.item-name-select');
                let name = '';
                
                if (nameInput && nameInput.value.trim()) {
                    name = nameInput.value.trim();
                } else if (nameSelect && nameSelect.value) {
                    const selectedOption = nameSelect.options[nameSelect.selectedIndex];
                    name = selectedOption.dataset.name || '';
                }
                
                const qty = parseFloat(item.querySelector('.item-qty').value);
                const price = parseFloat(item.querySelector('.item-price').value);

                if (name && qty > 0 && price >= 0) {
                    items.push({
                        name: name,
                        quantity: qty,
                        unitPrice: price,
                        total: qty * price
                    });
                }
            });

            if (items.length === 0) {
                showMessage('jobMessage', 'Please add at least one item', 'error');
                return;
            }

            // Show loading state
            const submitBtn = jobForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating...';

            try {
                await add('jobs', {
                    customerId: selectedCustomer.id,
                    laborerId: currentUser.id,
                    status: 'pending',
                    items: items,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });

                showMessage('jobMessage', 'Job created successfully!', 'success');
                jobForm.reset();
                document.getElementById('jobFormContainer').style.display = 'none';
                document.getElementById('selectedCustomerInfo').innerHTML = '';
                selectedCustomer = null;
                document.getElementById('customerSearch').value = '';
                document.getElementById('customerSearchResults').innerHTML = '';
                
                // Reset job items
                const itemsContainer = document.getElementById('jobItems');
                itemsContainer.innerHTML = `
                    <div class="job-item">
                        <div class="form-group">
                            <label>Service Name</label>
                            <select class="item-name-select" onchange="selectPriceItem(this)">
                                <option value="">Select from price list or type manually</option>
                            </select>
                            <input type="text" class="item-name" placeholder="Or type service name manually" style="margin-top: 5px;">
                        </div>
                        <div class="form-group">
                            <label>Quantity</label>
                            <input type="number" class="item-qty" min="1" value="1" required>
                        </div>
                        <div class="form-group">
                            <label>Unit Price</label>
                            <input type="number" class="item-price" step="0.01" min="0" required>
                        </div>
                        <button type="button" class="btn btn-danger remove-item">Remove</button>
                    </div>
                `;
                // Reload price list for the new item
                await loadPriceListForJob();

                loadMyJobs();
            } catch (error) {
                console.error('Error creating job:', error);
                showMessage('jobMessage', 'Error creating job', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Add job item
async function addJobItem() {
    const itemsContainer = document.getElementById('jobItems');
    const newItem = document.createElement('div');
    newItem.className = 'job-item';
    newItem.innerHTML = `
        <div class="form-group">
            <label>Service Name</label>
            <select class="item-name-select" onchange="selectPriceItem(this)">
                <option value="">Select from price list or type manually</option>
            </select>
            <input type="text" class="item-name" placeholder="Or type service name manually" style="margin-top: 5px;">
        </div>
        <div class="form-group">
            <label>Quantity</label>
            <input type="number" class="item-qty" min="1" value="1" required>
        </div>
        <div class="form-group">
            <label>Unit Price</label>
            <input type="number" class="item-price" step="0.01" min="0" required>
        </div>
        <button type="button" class="btn btn-danger remove-item">Remove</button>
    `;
    itemsContainer.appendChild(newItem);
    // Load price list items into the new select dropdown
    await loadPriceListForJob();
}

// Load my jobs
async function loadMyJobs() {
    try {
        const allJobs = await getAll('jobs');
        const myJobs = allJobs.filter(job => job.laborerId === currentUser.id);
        
        const jobsList = document.getElementById('myJobsList');
        if (!jobsList) return;

        if (myJobs.length === 0) {
            jobsList.innerHTML = '<p>No jobs found</p>';
            return;
        }

        // Get customer details for each job
        const jobsWithCustomers = await Promise.all(
            myJobs.map(async (job) => {
                const customer = await get('customers', job.customerId);
                return { ...job, customer };
            })
        );

        jobsList.innerHTML = jobsWithCustomers.map(job => `
            <div class="job-item-card">
                <div class="card-header">
                    <div>
                        <strong>Job #${job.id}</strong>
                        <span class="status-badge status-${job.status}">${job.status}</span>
                    </div>
                    <div>
                        ${job.status === 'pending' ? 
                            `<button class="btn btn-primary btn-sm" onclick="sendToBiller(${job.id})">Send to Biller</button>` : 
                            ''
                        }
                    </div>
                </div>
                <p><strong>Customer:</strong> ${job.customer ? job.customer.fullName : 'Unknown'}</p>
                <p><strong>Items:</strong> ${job.items.length}</p>
                <p><strong>Created:</strong> ${formatDate(job.createdAt)}</p>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading jobs:', error);
    }
}

// Send job to biller
async function sendToBiller(jobId) {
    try {
        const job = await get('jobs', jobId);
        if (job) {
            job.status = 'billing';
            job.updatedAt = new Date().toISOString();
            await update('jobs', job);
            loadMyJobs();
            showMessage('jobMessage', 'Job sent to biller successfully!', 'success');
        }
    } catch (error) {
        console.error('Error sending job to biller:', error);
        showMessage('jobMessage', 'Error sending job to biller', 'error');
    }
}

// Make functions available globally
window.selectCustomer = selectCustomer;
window.sendToBiller = sendToBiller;
window.selectPriceItem = selectPriceItem;

// Initialize on page load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        if (window.location.pathname.includes('laborer.html')) {
            initLaborer();
        }
    });
}

