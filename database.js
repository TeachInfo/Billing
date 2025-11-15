// IndexedDB Database Setup and Operations

const DB_NAME = 'POS_PrintingShop';
const DB_VERSION = 2;

let db = null;

// Initialize database
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            reject(request.error);
        };

        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            db = event.target.result;

            // Users store
            if (!db.objectStoreNames.contains('users')) {
                const usersStore = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
                usersStore.createIndex('username', 'username', { unique: true });
                usersStore.createIndex('role', 'role', { unique: false });
            }

            // Customers store
            if (!db.objectStoreNames.contains('customers')) {
                const customersStore = db.createObjectStore('customers', { keyPath: 'id', autoIncrement: true });
                customersStore.createIndex('nationalId', 'nationalId', { unique: true });
                customersStore.createIndex('isSpecial', 'isSpecial', { unique: false });
            }

            // Jobs store
            if (!db.objectStoreNames.contains('jobs')) {
                const jobsStore = db.createObjectStore('jobs', { keyPath: 'id', autoIncrement: true });
                jobsStore.createIndex('customerId', 'customerId', { unique: false });
                jobsStore.createIndex('laborerId', 'laborerId', { unique: false });
                jobsStore.createIndex('status', 'status', { unique: false });
            }

            // Invoices store
            if (!db.objectStoreNames.contains('invoices')) {
                const invoicesStore = db.createObjectStore('invoices', { keyPath: 'id', autoIncrement: true });
                invoicesStore.createIndex('invoiceNo', 'invoiceNo', { unique: true });
                invoicesStore.createIndex('jobId', 'jobId', { unique: false });
                invoicesStore.createIndex('customerId', 'customerId', { unique: false });
                invoicesStore.createIndex('paymentStatus', 'paymentStatus', { unique: false });
                invoicesStore.createIndex('date', 'date', { unique: false });
            }

            // Payments store
            if (!db.objectStoreNames.contains('payments')) {
                const paymentsStore = db.createObjectStore('payments', { keyPath: 'id', autoIncrement: true });
                paymentsStore.createIndex('invoiceId', 'invoiceId', { unique: false });
                paymentsStore.createIndex('date', 'date', { unique: false });
            }

            // Settings store
            if (!db.objectStoreNames.contains('settings')) {
                const settingsStore = db.createObjectStore('settings', { keyPath: 'id' });
            }

            // Price List store
            if (!db.objectStoreNames.contains('priceList')) {
                const priceListStore = db.createObjectStore('priceList', { keyPath: 'id', autoIncrement: true });
                priceListStore.createIndex('category', 'category', { unique: false });
            }
        };
    });
}

// Get database instance
function getDB() {
    return new Promise((resolve, reject) => {
        if (db) {
            resolve(db);
        } else {
            initDB().then(resolve).catch(reject);
        }
    });
}

// Generic add function
function add(storeName, data) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.add(data);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Generic get function
function get(storeName, id) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Generic getAll function
function getAll(storeName) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Generic update function
function update(storeName, data) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.put(data);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Generic delete function
function remove(storeName, id) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Get by index
function getByIndex(storeName, indexName, value) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.get(value);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Get all by index
function getAllByIndex(storeName, indexName, value) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.getAll(value);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Query with range
function queryRange(storeName, indexName, range) {
    return new Promise((resolve, reject) => {
        getDB().then(database => {
            const transaction = database.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.getAll(range);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        }).catch(reject);
    });
}

// Initialize database on load
if (typeof window !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        initDB().catch(console.error);
    });
}

