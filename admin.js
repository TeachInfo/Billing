// Admin Dashboard Functions

let currentUser = null;

// Initialize admin dashboard
async function initAdmin() {
    currentUser = getCurrentUser();
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    setupNavigation();
    setupAdminProfile();
    setupShopSettings();
    setupCreateLaborer();
    setupCreateCashier();
    setupCreateBiller();
    setupUserManagement();
    setupCreateCustomer();
    setupCustomerCredit();
    setupPriceList();
    setupUploadLogo();
    await createSampleLaborers();
}

// Setup admin profile
function setupAdminProfile() {
    const profileSection = document.getElementById('admin-profile');
    if (profileSection) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (profileSection.classList.contains('active')) {
                        loadAdminProfile();
                    }
                }
            });
        });
        observer.observe(profileSection, { attributes: true });
    }

    const form = document.getElementById('adminProfileForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await updateAdminProfile();
        });
    }
}

// Load admin profile
async function loadAdminProfile() {
    try {
        const user = getCurrentUser();
        if (!user || user.role !== 'admin') return;

        document.getElementById('adminProfileFullName').value = user.fullName || '';
        document.getElementById('adminProfileNationalId').value = user.nationalId || '';
        document.getElementById('adminProfileUsername').value = user.username || '';
        document.getElementById('adminProfileCurrentPassword').value = '';
        document.getElementById('adminProfileNewPassword').value = '';
        document.getElementById('adminProfileConfirmPassword').value = '';
    } catch (error) {
        console.error('Error loading admin profile:', error);
    }
}

// Update admin profile
async function updateAdminProfile() {
    try {
        const user = getCurrentUser();
        if (!user || user.role !== 'admin') {
            showMessage('adminProfileMessage', 'Unauthorized', 'error');
            return;
        }

        const fullName = document.getElementById('adminProfileFullName').value.trim();
        const nationalId = document.getElementById('adminProfileNationalId').value.trim();
        const username = document.getElementById('adminProfileUsername').value.trim();
        const currentPassword = document.getElementById('adminProfileCurrentPassword').value;
        const newPassword = document.getElementById('adminProfileNewPassword').value;
        const confirmPassword = document.getElementById('adminProfileConfirmPassword').value;

        // Validate current password
        if (user.password !== currentPassword) {
            showMessage('adminProfileMessage', 'Current password is incorrect', 'error');
            return;
        }

        // Check if username is already taken by another user
        if (username !== user.username) {
            const existingUser = await getByIndex('users', 'username', username);
            if (existingUser && existingUser.id !== user.id) {
                showMessage('adminProfileMessage', 'Username already taken', 'error');
                return;
            }
        }

        // Validate new password if provided
        if (newPassword) {
            if (newPassword.length < 4) {
                showMessage('adminProfileMessage', 'New password must be at least 4 characters', 'error');
                return;
            }
            if (newPassword !== confirmPassword) {
                showMessage('adminProfileMessage', 'New passwords do not match', 'error');
                return;
            }
        }

        // Update user
        user.fullName = fullName;
        user.nationalId = nationalId;
        user.username = username;
        if (newPassword) {
            user.password = newPassword;
        }

        await update('users', user);
        
        // Update current user in session
        const session = JSON.parse(localStorage.getItem('currentUser'));
        if (session) {
            session.fullName = fullName;
            session.username = username;
            if (newPassword) {
                session.password = newPassword;
            }
            localStorage.setItem('currentUser', JSON.stringify(session));
        }

        // Update display name
        displayUserName(user);

        showMessage('adminProfileMessage', 'Profile updated successfully!', 'success');
        
        // Clear password fields
        document.getElementById('adminProfileCurrentPassword').value = '';
        document.getElementById('adminProfileNewPassword').value = '';
        document.getElementById('adminProfileConfirmPassword').value = '';
    } catch (error) {
        console.error('Error updating admin profile:', error);
        showMessage('adminProfileMessage', 'Error updating profile', 'error');
    }
}

// Setup shop settings
function setupShopSettings() {
    const settingsSection = document.getElementById('shop-settings');
    if (settingsSection) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (settingsSection.classList.contains('active')) {
                        loadShopSettings();
                    }
                }
            });
        });
        observer.observe(settingsSection, { attributes: true });
    }

    const form = document.getElementById('shopSettingsForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await saveShopSettings();
        });
    }
}

// Load shop settings
async function loadShopSettings() {
    try {
        let settings = await get('settings', 1);
        if (!settings) {
            settings = { id: 1, shopName: 'POS Printing Shop', shopContact: '', logo: '', terms: '' };
            await add('settings', settings);
        }

        document.getElementById('shopNameInput').value = settings.shopName || 'POS Printing Shop';
        document.getElementById('shopContactInput').value = settings.shopContact || '';
        document.getElementById('shopTermsInput').value = settings.terms || '';
    } catch (error) {
        console.error('Error loading shop settings:', error);
    }
}

// Save shop settings
async function saveShopSettings() {
    try {
        const shopName = document.getElementById('shopNameInput').value.trim();
        const shopContact = document.getElementById('shopContactInput').value.trim();
        const shopTerms = document.getElementById('shopTermsInput').value.trim();

        if (!shopName) {
            showMessage('shopSettingsMessage', 'Shop name is required', 'error');
            return;
        }

        let settings = await get('settings', 1);
        if (!settings) {
            settings = { id: 1, shopName: shopName, shopContact: shopContact, logo: '', terms: shopTerms };
            await add('settings', settings);
        } else {
            settings.shopName = shopName;
            settings.shopContact = shopContact;
            settings.terms = shopTerms;
            await update('settings', settings);
        }

        showMessage('shopSettingsMessage', 'Shop settings saved successfully!', 'success');
    } catch (error) {
        console.error('Error saving shop settings:', error);
        showMessage('shopSettingsMessage', 'Error saving settings', 'error');
    }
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

// Setup create laborer form
function setupCreateLaborer() {
    const form = document.getElementById('createLaborerForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const fullName = document.getElementById('laborerFullName').value;
            const nationalId = document.getElementById('laborerNationalId').value;
            const username = document.getElementById('laborerUsername').value;
            const password = document.getElementById('laborerPassword').value;

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating...';

            try {
                // Check if username already exists
                const existingUser = await getByIndex('users', 'username', username);
                if (existingUser) {
                    showMessage('laborerMessage', 'Username already exists', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                    return;
                }

                await add('users', {
                    username: username,
                    password: password,
                    role: 'laborer',
                    fullName: fullName,
                    nationalId: nationalId,
                    createdAt: new Date().toISOString()
                });

                showMessage('laborerMessage', 'Laborer created successfully!', 'success');
                form.reset();
            } catch (error) {
                console.error('Error creating laborer:', error);
                showMessage('laborerMessage', 'Error creating laborer', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Setup create cashier form
function setupCreateCashier() {
    const form = document.getElementById('createCashierForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const fullName = document.getElementById('cashierFullName').value;
            const nationalId = document.getElementById('cashierNationalId').value;
            const username = document.getElementById('cashierUsername').value;
            const password = document.getElementById('cashierPassword').value;

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating...';

            try {
                // Check if username already exists
                const existingUser = await getByIndex('users', 'username', username);
                if (existingUser) {
                    showMessage('cashierMessage', 'Username already exists', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                    return;
                }

                await add('users', {
                    username: username,
                    password: password,
                    role: 'cashier',
                    fullName: fullName,
                    nationalId: nationalId,
                    createdAt: new Date().toISOString()
                });

                showMessage('cashierMessage', 'Cashier created successfully!', 'success');
                form.reset();
            } catch (error) {
                console.error('Error creating cashier:', error);
                showMessage('cashierMessage', 'Error creating cashier', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Setup create biller form
function setupCreateBiller() {
    const form = document.getElementById('createBillerForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const fullName = document.getElementById('billerFullName').value;
            const nationalId = document.getElementById('billerNationalId').value;
            const username = document.getElementById('billerUsername').value;
            const password = document.getElementById('billerPassword').value;

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating...';

            try {
                // Check if username already exists
                const existingUser = await getByIndex('users', 'username', username);
                if (existingUser) {
                    showMessage('billerMessage', 'Username already exists', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                    return;
                }

                await add('users', {
                    username: username,
                    password: password,
                    role: 'biller',
                    fullName: fullName,
                    nationalId: nationalId,
                    createdAt: new Date().toISOString()
                });

                showMessage('billerMessage', 'Biller created successfully!', 'success');
                form.reset();
            } catch (error) {
                console.error('Error creating biller:', error);
                showMessage('billerMessage', 'Error creating biller', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Setup create customer form
function setupCreateCustomer() {
    const form = document.getElementById('createCustomerForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const fullName = document.getElementById('customerFullName').value;
            const nationalId = document.getElementById('customerNationalId').value;
            const address = document.getElementById('customerAddress').value;
            const whatsapp = document.getElementById('customerWhatsapp').value;

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating...';

            try {
                // Check if customer already exists
                const existingCustomer = await getByIndex('customers', 'nationalId', nationalId);
                if (existingCustomer) {
                    showMessage('customerMessage', 'Customer with this National ID already exists', 'error');
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                    return;
                }

                await add('customers', {
                    fullName: fullName,
                    nationalId: nationalId,
                    address: address,
                    whatsapp: whatsapp,
                    isSpecial: true,
                    createdAt: new Date().toISOString()
                });

                showMessage('customerMessage', 'Special customer created successfully!', 'success');
                form.reset();
            } catch (error) {
                console.error('Error creating customer:', error);
                showMessage('customerMessage', 'Error creating customer', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Setup upload logo
function setupUploadLogo() {
    const fileInput = document.getElementById('logoFile');
    const preview = document.getElementById('logoPreview');
    const form = document.getElementById('uploadLogoForm');

    if (fileInput) {
        fileInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) {
                try {
                    const base64 = await imageToBase64(file);
                    preview.innerHTML = `<img src="${base64}" alt="Logo Preview">`;
                } catch (error) {
                    console.error('Error loading image:', error);
                }
            }
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fileInput = document.getElementById('logoFile');
            const file = fileInput.files[0];

            if (!file) {
                showMessage('logoMessage', 'Please select a logo file', 'error');
                return;
            }

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Uploading...';

            try {
                const base64 = await imageToBase64(file);
                
                // Get or create settings
                let settings = await get('settings', 1);
                if (!settings) {
                    settings = { id: 1, shopName: 'Printing Shop', shopContact: '', logo: base64, terms: '' };
                    await add('settings', settings);
                } else {
                    settings.logo = base64;
                    await update('settings', settings);
                }

                showMessage('logoMessage', 'Logo uploaded successfully!', 'success');
            } catch (error) {
                console.error('Error uploading logo:', error);
                showMessage('logoMessage', 'Error uploading logo', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Setup price list management
function setupPriceList() {
    const addBtn = document.getElementById('addPriceItemBtn');
    const cancelBtn = document.getElementById('cancelPriceItemBtn');
    const form = document.getElementById('priceItemForm');
    const formContainer = document.getElementById('priceItemFormContainer');

    // Load price list on section show
    const priceListSection = document.getElementById('price-list');
    if (priceListSection) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (priceListSection.classList.contains('active')) {
                        loadPriceList();
                    }
                }
            });
        });
        observer.observe(priceListSection, { attributes: true });
    }

    if (addBtn) {
        addBtn.addEventListener('click', () => {
            document.getElementById('priceItemFormTitle').textContent = 'Add Price Item';
            document.getElementById('priceItemId').value = '';
            form.reset();
            formContainer.style.display = 'block';
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            formContainer.style.display = 'none';
            form.reset();
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const itemId = document.getElementById('priceItemId').value;
            const category = document.getElementById('priceItemCategory').value;
            const name = document.getElementById('priceItemName').value;
            const price = parseFloat(document.getElementById('priceItemPrice').value);
            const description = document.getElementById('priceItemDescription').value;

            // Show loading state
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Saving...';

            try {
                const itemData = {
                    category: category,
                    name: name,
                    price: price,
                    description: description || '',
                    createdAt: new Date().toISOString()
                };

                if (itemId) {
                    // Update existing item
                    const existingItem = await get('priceList', parseInt(itemId));
                    if (existingItem) {
                        itemData.id = existingItem.id;
                        itemData.createdAt = existingItem.createdAt;
                        await update('priceList', itemData);
                        showMessage('priceItemMessage', 'Price item updated successfully!', 'success');
                    }
                } else {
                    // Add new item
                    await add('priceList', itemData);
                    showMessage('priceItemMessage', 'Price item added successfully!', 'success');
                }

                form.reset();
                formContainer.style.display = 'none';
                loadPriceList();
            } catch (error) {
                console.error('Error saving price item:', error);
                showMessage('priceItemMessage', 'Error saving price item', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }
}

// Load price list
async function loadPriceList() {
    try {
        const allItems = await getAll('priceList');
        const stationaryItems = allItems.filter(item => item.category === 'stationary');
        const printingItems = allItems.filter(item => item.category === 'printing');

        const stationaryDiv = document.getElementById('stationaryItems');
        const printingDiv = document.getElementById('printingItems');

        if (stationaryDiv) {
            if (stationaryItems.length === 0) {
                stationaryDiv.innerHTML = '<p>No stationary items added yet.</p>';
            } else {
                stationaryDiv.innerHTML = stationaryItems.map(item => `
                    <div class="price-item-card">
                        <div class="card-header">
                            <div>
                                <strong>${item.name}</strong>
                                <span style="color: #667eea; font-size: 18px; margin-left: 15px;">${formatCurrency(item.price)}</span>
                            </div>
                            <div>
                                <button class="btn btn-secondary btn-sm" onclick="editPriceItem(${item.id})">Edit</button>
                                <button class="btn btn-danger btn-sm" onclick="deletePriceItem(${item.id})">Delete</button>
                            </div>
                        </div>
                        ${item.description ? `<p style="color: #666; margin-top: 5px;">${item.description}</p>` : ''}
                    </div>
                `).join('');
            }
        }

        if (printingDiv) {
            if (printingItems.length === 0) {
                printingDiv.innerHTML = '<p>No printing items added yet.</p>';
            } else {
                printingDiv.innerHTML = printingItems.map(item => `
                    <div class="price-item-card">
                        <div class="card-header">
                            <div>
                                <strong>${item.name}</strong>
                                <span style="color: #667eea; font-size: 18px; margin-left: 15px;">${formatCurrency(item.price)}</span>
                            </div>
                            <div>
                                <button class="btn btn-secondary btn-sm" onclick="editPriceItem(${item.id})">Edit</button>
                                <button class="btn btn-danger btn-sm" onclick="deletePriceItem(${item.id})">Delete</button>
                            </div>
                        </div>
                        ${item.description ? `<p style="color: #666; margin-top: 5px;">${item.description}</p>` : ''}
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Error loading price list:', error);
    }
}

// Edit price item
async function editPriceItem(itemId) {
    try {
        const item = await get('priceList', itemId);
        if (!item) return;

        document.getElementById('priceItemFormTitle').textContent = 'Edit Price Item';
        document.getElementById('priceItemId').value = item.id;
        document.getElementById('priceItemCategory').value = item.category;
        document.getElementById('priceItemName').value = item.name;
        document.getElementById('priceItemPrice').value = item.price;
        document.getElementById('priceItemDescription').value = item.description || '';
        
        document.getElementById('priceItemFormContainer').style.display = 'block';
    } catch (error) {
        console.error('Error editing price item:', error);
    }
}

// Delete price item
async function deletePriceItem(itemId) {
    if (!confirm('Are you sure you want to delete this item?')) {
        return;
    }

    try {
        await remove('priceList', itemId);
        loadPriceList();
    } catch (error) {
        console.error('Error deleting price item:', error);
        alert('Error deleting item');
    }
}

// Setup user management
function setupUserManagement() {
    const userManagementSection = document.getElementById('user-management');
    if (userManagementSection) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (userManagementSection.classList.contains('active')) {
                        loadUsers();
                    }
                }
            });
        });
        observer.observe(userManagementSection, { attributes: true });
    }

    // Setup edit user form
    const editForm = document.getElementById('editUserForm');
    if (editForm) {
        editForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const userId = parseInt(document.getElementById('editUserId').value);
            const fullName = document.getElementById('editUserFullName').value;
            const nationalId = document.getElementById('editUserNationalId').value;
            const username = document.getElementById('editUserUsername').value;
            const password = document.getElementById('editUserPassword').value;

            const submitBtn = editForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Updating...';

            try {
                const user = await get('users', userId);
                if (!user) {
                    showMessage('editUserMessage', 'User not found', 'error');
                    return;
                }

                // Check if username is changed and already exists
                if (username !== user.username) {
                    const existingUser = await getByIndex('users', 'username', username);
                    if (existingUser) {
                        showMessage('editUserMessage', 'Username already exists', 'error');
                        submitBtn.disabled = false;
                        submitBtn.textContent = originalText;
                        return;
                    }
                }

                user.fullName = fullName;
                user.nationalId = nationalId;
                user.username = username;
                if (password && password.trim() !== '') {
                    user.password = password;
                }

                await update('users', user);
                showMessage('editUserMessage', 'User updated successfully!', 'success');
                
                setTimeout(() => {
                    document.getElementById('editUserModal').style.display = 'none';
                    editForm.reset();
                    loadUsers();
                }, 1500);
            } catch (error) {
                console.error('Error updating user:', error);
                showMessage('editUserMessage', 'Error updating user', 'error');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalText;
            }
        });
    }

    // Setup modal close
    const editModal = document.getElementById('editUserModal');
    if (editModal) {
        const closeBtn = editModal.querySelector('.close');
        if (closeBtn) {
            closeBtn.onclick = () => {
                editModal.style.display = 'none';
            };
        }
    }
}

// Load users
async function loadUsers() {
    try {
        const roleFilter = document.getElementById('userRoleFilter')?.value || '';
        const allUsers = await getAll('users');
        const filteredUsers = roleFilter ? allUsers.filter(u => u.role === roleFilter && u.role !== 'admin') : allUsers.filter(u => u.role !== 'admin');

        const usersList = document.getElementById('usersList');
        if (!usersList) return;

        if (filteredUsers.length === 0) {
            usersList.innerHTML = '<p>No users found</p>';
            return;
        }

        usersList.innerHTML = filteredUsers.map(user => `
            <div class="user-card" style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 15px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                    <div>
                        <strong style="font-size: 18px;">${user.fullName}</strong>
                        <span class="status-badge" style="margin-left: 10px; padding: 5px 12px; background: #667eea; color: white; border-radius: 20px; font-size: 12px; text-transform: uppercase;">${user.role}</span>
                    </div>
                    <button class="btn btn-secondary btn-sm" onclick="editUser(${user.id})">Edit</button>
                </div>
                <table style="width: 100%;">
                    <tr>
                        <td style="width: 150px; padding: 5px 0;"><strong>National ID:</strong></td>
                        <td style="padding: 5px 0;">${user.nationalId || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td style="padding: 5px 0;"><strong>Username:</strong></td>
                        <td style="padding: 5px 0;">${user.username}</td>
                    </tr>
                    <tr>
                        <td style="padding: 5px 0;"><strong>Password:</strong></td>
                        <td style="padding: 5px 0;">
                            <span id="password-${user.id}" style="font-family: monospace;">${'*'.repeat(user.password.length)}</span>
                            <button type="button" class="btn btn-sm" style="margin-left: 10px; padding: 2px 8px; font-size: 12px;" onclick="togglePassword(${user.id}, '${user.password}')">Show</button>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 5px 0;"><strong>Created:</strong></td>
                        <td style="padding: 5px 0;">${formatDate(user.createdAt)}</td>
                    </tr>
                </table>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

// Edit user
async function editUser(userId) {
    try {
        const user = await get('users', userId);
        if (!user) return;

        document.getElementById('editUserId').value = user.id;
        document.getElementById('editUserFullName').value = user.fullName;
        document.getElementById('editUserNationalId').value = user.nationalId || '';
        document.getElementById('editUserUsername').value = user.username;
        document.getElementById('editUserPassword').value = '';

        document.getElementById('editUserModal').style.display = 'block';
    } catch (error) {
        console.error('Error loading user for edit:', error);
    }
}

// Toggle password visibility
function togglePassword(userId, password) {
    const passwordEl = document.getElementById(`password-${userId}`);
    if (passwordEl.textContent.includes('*')) {
        passwordEl.textContent = password;
        passwordEl.nextElementSibling.textContent = 'Hide';
    } else {
        passwordEl.textContent = '*'.repeat(password.length);
        passwordEl.nextElementSibling.textContent = 'Show';
    }
}

// Store all customers with debt for filtering
let allCustomersWithDebt = [];

// Setup customer credit
function setupCustomerCredit() {
    const creditSection = document.getElementById('customer-credit');
    if (creditSection) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (creditSection.classList.contains('active')) {
                        document.getElementById('creditBalanceDisplay').style.display = 'none';
                        document.getElementById('searchCreditCustomer').value = '';
                        loadCustomersWithDebt();
                    }
                }
            });
        });
        observer.observe(creditSection, { attributes: true });
    }

    // Setup search input
    const searchInput = document.getElementById('searchCreditCustomer');
    if (searchInput) {
        searchInput.addEventListener('input', filterCreditCustomers);
    }
}

// Load customers with debt automatically
async function loadCustomersWithDebt() {
    try {
        const allCustomers = await getAll('customers');
        const specialCustomers = allCustomers.filter(c => c.isSpecial);
        const allInvoices = await getAll('invoices');

        // Calculate credit balance for each special customer
        const customersWithDebt = await Promise.all(
            specialCustomers.map(async (customer) => {
                const customerInvoices = allInvoices.filter(inv => inv.customerId === customer.id && inv.paymentStatus === 'unpaid');
                const creditBalance = customerInvoices.reduce((sum, inv) => sum + inv.dueAmount, 0);
                return {
                    ...customer,
                    creditBalance: creditBalance,
                    unpaidInvoices: customerInvoices.length
                };
            })
        );

        // Filter only customers with debt > 0
        const debtCustomers = customersWithDebt.filter(c => c.creditBalance > 0);

        const customersList = document.getElementById('creditCustomersList');
        if (!customersList) return;

        if (debtCustomers.length === 0) {
            customersList.innerHTML = '<div style="background: #d4edda; color: #155724; padding: 15px; border-radius: 5px; border: 1px solid #c3e6cb;"><strong>Great!</strong> No customers with outstanding debt.</div>';
            return;
        }

        // Sort by credit balance (highest first)
        debtCustomers.sort((a, b) => b.creditBalance - a.creditBalance);

        // Store for filtering
        allCustomersWithDebt = debtCustomers;

        // Display customers
        displayCreditCustomers(debtCustomers);
    } catch (error) {
        console.error('Error loading customers with debt:', error);
        const customersList = document.getElementById('creditCustomersList');
        if (customersList) {
            customersList.innerHTML = '<p style="color: #dc3545;">Error loading customers</p>';
        }
    }
}


// Display credit customers
function displayCreditCustomers(customers) {
    const customersList = document.getElementById('creditCustomersList');
    if (!customersList) return;

    if (customers.length === 0) {
        customersList.innerHTML = '<div style="background: #fff3cd; color: #856404; padding: 15px; border-radius: 5px; border: 1px solid #ffeaa7;"><strong>No customers found</strong> matching your search criteria.</div>';
        return;
    }

    customersList.innerHTML = customers.map(customer => `
        <div class="credit-customer-card" style="background: white; padding: 20px; border-radius: 8px; margin-bottom: 15px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); border-left: 4px solid #dc3545; cursor: pointer;" onclick="viewCreditBalance(${customer.id})">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="flex: 1;">
                    <h3 style="margin: 0 0 10px 0; color: #333;">${customer.fullName}</h3>
                    <p style="margin: 5px 0; color: #666;"><strong>ID:</strong> ${customer.nationalId}</p>
                    <p style="margin: 5px 0; color: #666;"><strong>WhatsApp:</strong> ${customer.whatsapp}</p>
                    <p style="margin: 5px 0; color: #666;"><strong>Unpaid Invoices:</strong> ${customer.unpaidInvoices}</p>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 24px; font-weight: bold; color: #dc3545; margin-bottom: 5px;">
                        ${formatCurrency(customer.creditBalance)}
                    </div>
                    <div style="color: #666; font-size: 14px;">Outstanding Balance</div>
                </div>
            </div>
        </div>
    `).join('');
}

// Filter credit customers
function filterCreditCustomers() {
    const searchTerm = document.getElementById('searchCreditCustomer').value.trim().toLowerCase();
    
    if (!searchTerm) {
        // Show all customers with debt if search is empty
        displayCreditCustomers(allCustomersWithDebt);
        return;
    }

    // Filter customers based on search term
    const filtered = allCustomersWithDebt.filter(customer => 
        customer.fullName.toLowerCase().includes(searchTerm) ||
        customer.nationalId.toLowerCase().includes(searchTerm) ||
        customer.whatsapp.includes(searchTerm)
    );

    displayCreditCustomers(filtered);
}

// Clear credit search
function clearCreditSearch() {
    document.getElementById('searchCreditCustomer').value = '';
    displayCreditCustomers(allCustomersWithDebt);
}

// View credit balance
async function viewCreditBalance(customerId) {
    try {
        const customer = await get('customers', customerId);
        if (!customer) return;

        // Calculate credit balance from unpaid invoices
        const allInvoices = await getAll('invoices');
        const customerInvoices = allInvoices.filter(inv => inv.customerId === customer.id && inv.paymentStatus === 'unpaid');
        const creditBalance = customerInvoices.reduce((sum, inv) => sum + inv.dueAmount, 0);

        // Store customer for reminder
        window.currentCreditCustomer = customer;

        const detailsDiv = document.getElementById('creditBalanceDetails');
        detailsDiv.innerHTML = `
            <p><strong>Customer:</strong> ${customer.fullName}</p>
            <p><strong>National ID:</strong> ${customer.nationalId}</p>
            <p><strong>WhatsApp:</strong> ${customer.whatsapp}</p>
            <p><strong>Address:</strong> ${customer.address}</p>
            <hr style="margin: 15px 0;">
            <p style="font-size: 20px;"><strong>Credit Balance:</strong> <span style="color: ${creditBalance > 0 ? '#dc3545' : '#28a745'}; font-size: 24px;">${formatCurrency(creditBalance)}</span></p>
            <p><strong>Unpaid Invoices:</strong> ${customerInvoices.length}</p>
        `;

        document.getElementById('creditBalanceDisplay').style.display = 'block';
    } catch (error) {
        console.error('Error viewing credit balance:', error);
    }
}

// Send credit reminder
async function sendCreditReminder(type) {
    const customer = window.currentCreditCustomer;
    if (!customer) {
        alert('Please select a customer first');
        return;
    }

    try {
        // Calculate credit balance
        const allInvoices = await getAll('invoices');
        const customerInvoices = allInvoices.filter(inv => inv.customerId === customer.id && inv.paymentStatus === 'unpaid');
        const creditBalance = customerInvoices.reduce((sum, inv) => sum + inv.dueAmount, 0);

        if (creditBalance <= 0) {
            alert('Customer has no outstanding balance');
            return;
        }

        const message = `Dear ${customer.fullName}, your outstanding credit balance is ${formatCurrency(creditBalance)}. Please settle your account at your earliest convenience. Thank you!`;

        if (type === 'sms') {
            const result = await sendSMSNotification(customer.whatsapp, message);
            if (result.success) {
                alert('SMS reminder sent successfully!');
            } else {
                alert('Failed to send SMS: ' + result.message);
            }
        } else if (type === 'whatsapp') {
            sendWhatsAppNotification(customer.whatsapp, message);
            alert('WhatsApp reminder opened!');
        }
    } catch (error) {
        console.error('Error sending reminder:', error);
        alert('Error sending reminder');
    }
}

// Make functions available globally
window.editPriceItem = editPriceItem;
window.deletePriceItem = deletePriceItem;
window.loadUsers = loadUsers;
window.editUser = editUser;
window.togglePassword = togglePassword;
window.loadCustomersWithDebt = loadCustomersWithDebt;
window.filterCreditCustomers = filterCreditCustomers;
window.clearCreditSearch = clearCreditSearch;
window.viewCreditBalance = viewCreditBalance;
window.sendCreditReminder = sendCreditReminder;

// Create sample laborers
async function createSampleLaborers() {
    try {
        // Check if sample laborers already exist
        const existingIhshan = await getByIndex('users', 'username', 'ihshan');
        if (existingIhshan) {
            return; // Sample data already created
        }

        const sampleLaborers = [
            {
                username: 'ihshan',
                password: 'ihshan111',
                role: 'laborer',
                fullName: 'Dharwas Mohideen Mohamed Ihshan',
                nationalId: '123456789V',
                createdAt: new Date().toISOString()
            },
            {
                username: 'laborer2',
                password: 'laborer222',
                role: 'laborer',
                fullName: 'John Smith',
                nationalId: '987654321V',
                createdAt: new Date().toISOString()
            },
            {
                username: 'laborer3',
                password: 'laborer333',
                role: 'laborer',
                fullName: 'Jane Doe',
                nationalId: '456789123V',
                createdAt: new Date().toISOString()
            },
            {
                username: 'laborer4',
                password: 'laborer444',
                role: 'laborer',
                fullName: 'Mike Johnson',
                nationalId: '789123456V',
                createdAt: new Date().toISOString()
            }
        ];

        for (const laborer of sampleLaborers) {
            try {
                await add('users', laborer);
            } catch (error) {
                console.error('Error creating sample laborer:', error);
            }
        }
    } catch (error) {
        console.error('Error creating sample laborers:', error);
    }
}

// Initialize on page load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        if (window.location.pathname.includes('admin.html')) {
            initAdmin();
        }
    });
}

