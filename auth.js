// Authentication System

// Initialize authentication
async function initAuth() {
    await initDB();
    await createDefaultAdmin();
    checkAuth();
}

// Create default admin account
async function createDefaultAdmin() {
    try {
        const existingAdmin = await getByIndex('users', 'username', 'admin');
        if (!existingAdmin) {
            await add('users', {
                username: 'admin',
                password: 'admin123', // In production, this should be hashed
                role: 'admin',
                fullName: 'Administrator',
                nationalId: '',
                createdAt: new Date().toISOString()
            });
        }
    } catch (error) {
        console.error('Error creating default admin:', error);
    }
}

// Check authentication status
function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    const currentPage = window.location.pathname.split('/').pop();

    if (!currentUser && currentPage !== 'index.html' && currentPage !== '') {
        window.location.href = 'index.html';
        return;
    }

    if (currentUser) {
        const user = JSON.parse(currentUser);
        const role = user.role;

        // Redirect based on role
        if (currentPage === 'index.html' || currentPage === '') {
            switch (role) {
                case 'admin':
                    window.location.href = 'admin.html';
                    break;
                case 'cashier':
                    window.location.href = 'cashier.html';
                    break;
                case 'biller':
                    window.location.href = 'biller.html';
                    break;
                case 'laborer':
                    window.location.href = 'laborer.html';
                    break;
            }
        } else {
            // Check if user has access to current page
            const allowedPages = {
                'admin': ['admin.html'],
                'cashier': ['cashier.html'],
                'biller': ['biller.html'],
                'laborer': ['laborer.html']
            };

            if (!allowedPages[role] || !allowedPages[role].includes(currentPage)) {
                // Redirect to appropriate dashboard
                switch (role) {
                    case 'admin':
                        window.location.href = 'admin.html';
                        break;
                    case 'cashier':
                        window.location.href = 'cashier.html';
                        break;
                    case 'biller':
                        window.location.href = 'biller.html';
                        break;
                    case 'laborer':
                        window.location.href = 'laborer.html';
                        break;
                }
            } else {
                // Display user name
                displayUserName(user);
            }
        }
    }
}

// Display user name on dashboard
function displayUserName(user) {
    const nameElements = {
        'admin.html': 'adminName',
        'cashier.html': 'cashierName',
        'biller.html': 'billerName',
        'laborer.html': 'laborerName'
    };

    const currentPage = window.location.pathname.split('/').pop();
    const elementId = nameElements[currentPage];
    
    if (elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = `Welcome, ${user.fullName || user.username}`;
        }
    }
}

// Login function
async function login(username, password) {
    try {
        const user = await getByIndex('users', 'username', username);
        
        if (!user) {
            return { success: false, message: 'Invalid username or password' };
        }

        if (user.password !== password) {
            return { success: false, message: 'Invalid username or password' };
        }

        // Store user in localStorage
        localStorage.setItem('currentUser', JSON.stringify({
            id: user.id,
            username: user.username,
            role: user.role,
            fullName: user.fullName
        }));

        return { success: true, user: user };
    } catch (error) {
        console.error('Login error:', error);
        return { success: false, message: 'An error occurred during login' };
    }
}

// Logout function
function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('currentUser');
    return userStr ? JSON.parse(userStr) : null;
}

// Show popup message
function showPopup(title, message, type = 'success') {
    const modal = document.getElementById('popupModal');
    const titleEl = document.getElementById('popupTitle');
    const messageEl = document.getElementById('popupMessage');
    const okBtn = document.getElementById('popupOkBtn');
    const closeBtn = document.getElementById('popupClose');

    if (!modal) return;

    titleEl.textContent = title;
    messageEl.textContent = message;
    
    // Set color based on type
    if (type === 'error') {
        titleEl.style.color = '#dc3545';
        messageEl.style.color = '#721c24';
    } else {
        titleEl.style.color = '#28a745';
        messageEl.style.color = '#155724';
    }

    modal.style.display = 'block';

    // Close handlers
    const closeModal = () => {
        modal.style.display = 'none';
    };

    closeBtn.onclick = closeModal;
    okBtn.onclick = closeModal;
    window.onclick = (e) => {
        if (e.target === modal) {
            closeModal();
        }
    };
}

// Initialize on page load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        initAuth();

        // Login form handler
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const username = document.getElementById('username').value;
                const password = document.getElementById('password').value;

                const result = await login(username, password);
                if (result.success) {
                    showPopup('Success', `Welcome, ${result.user.fullName || result.user.username}!`, 'success');
                    setTimeout(() => {
                        checkAuth(); // Will redirect to appropriate dashboard
                    }, 1500);
                } else {
                    showPopup('Login Failed', result.message, 'error');
                }
            });
        }

        // Logout button handler
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', logout);
        }
    });
}

