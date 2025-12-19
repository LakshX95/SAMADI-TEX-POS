// Samadhi Tex POS - Main Application Controller
const App = {
    deferredPrompt: null,
    currency: 'LKR',
    taxRate: 0, // Set to 0, can be configured
    storeName: 'SAMADHI TEX',
    
    init() {
        this.loadData();
        this.setupNavigation();
        this.setupModals();
        this.renderDashboard();
        this.renderPOS();
        this.renderProducts();
        this.renderSales();
        this.renderReports();
        this.renderBackup();
        this.updateDate();
        this.setupInstallPrompt();
        if (typeof CloudBackup !== 'undefined') CloudBackup.init();
        console.log('SamadhiTexPOS initialized');
    },

    setupInstallPrompt() {
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            this.deferredPrompt = e;
            this.showInstallButton();
        });

        // Handle successful installation
        window.addEventListener('appinstalled', () => {
             this.deferredPrompt = null;
             console.log('PWA was installed');
        });
    },

    showInstallButton() {
        // Add install button to sidebar or dashboard if not already there
        const sidebarProps = document.querySelector('.sidebar-footer');
        if (sidebarProps && !document.getElementById('installAppBtn')) {
            const btn = document.createElement('button');
            btn.id = 'installAppBtn';
            btn.className = 'btn-primary';
            btn.style.width = '90%';
            btn.style.margin = '10px auto';
            btn.style.display = 'block';
            btn.innerHTML = '⬇️ Install App';
            btn.onclick = async () => {
                if (this.deferredPrompt) {
                    this.deferredPrompt.prompt();
                    const { outcome } = await this.deferredPrompt.userChoice;
                    console.log(`User response to the install prompt: ${outcome}`);
                    this.deferredPrompt = null;
                    btn.style.display = 'none'; // Hide after use
                }
            };
            sidebarProps.insertBefore(btn, sidebarProps.firstChild); // Add at top of footer
        }
    },

    // Data Management
    loadData() {
        this.products = JSON.parse(localStorage.getItem('pos_products')) || this.getSampleProducts();
        this.sales = JSON.parse(localStorage.getItem('pos_sales')) || [];
        this.cart = [];
        this.saveProducts();
    },

    saveProducts() { localStorage.setItem('pos_products', JSON.stringify(this.products)); },
    saveSales() { localStorage.setItem('pos_sales', JSON.stringify(this.sales)); },

    getSampleProducts() {
        return [
            { id: 'P001', name: 'Cotton T-Shirt', sku: 'TS-001', category: 'mens', sizes: ['S','M','L','XL'], colors: ['White','Black'], price: 1500, stock: 25 },
            { id: 'P002', name: 'Denim Jeans', sku: 'DJ-001', category: 'mens', sizes: ['30','32','34','36'], colors: ['Blue','Black'], price: 3500, stock: 15 },
            { id: 'P003', name: 'Summer Dress', sku: 'SD-001', category: 'womens', sizes: ['S','M','L'], colors: ['Red','Blue','Pink'], price: 2800, stock: 20 },
            { id: 'P004', name: 'Kids Polo', sku: 'KP-001', category: 'kids', sizes: ['4','6','8','10'], colors: ['White','Navy'], price: 1200, stock: 30 },
            { id: 'P005', name: 'Leather Belt', sku: 'LB-001', category: 'accessories', sizes: ['M','L'], colors: ['Brown','Black'], price: 800, stock: 40 },
            { id: 'P006', name: 'Casual Shirt', sku: 'CS-001', category: 'mens', sizes: ['S','M','L','XL'], colors: ['White','Blue','Grey'], price: 2200, stock: 18 },
            { id: 'P007', name: 'Leggings', sku: 'LG-001', category: 'womens', sizes: ['S','M','L','XL'], colors: ['Black','Grey'], price: 1800, stock: 22 },
            { id: 'P008', name: 'Scarf', sku: 'SC-001', category: 'accessories', sizes: ['One Size'], colors: ['Multi'], price: 600, stock: 50 }
        ];
    },

    // Navigation
    setupNavigation() {
        const sidebar = document.getElementById('sidebar');
        const mobileToggle = document.getElementById('mobileMenuToggle');
        const mobileOverlay = document.getElementById('mobileOverlay');

        // Mobile Menu Toggle
        if (mobileToggle) {
            mobileToggle.addEventListener('click', () => {
                sidebar.classList.toggle('open');
                mobileOverlay.classList.toggle('active');
            });
        }

        // Mobile Overlay Click - Close Menu
        if (mobileOverlay) {
            mobileOverlay.addEventListener('click', () => {
                sidebar.classList.remove('open');
                mobileOverlay.classList.remove('active');
            });
        }

        // Nav Item Click
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', () => {
                this.navigateTo(btn.dataset.page);
                // Close mobile menu after navigation
                if (sidebar) sidebar.classList.remove('open');
                if (mobileOverlay) mobileOverlay.classList.remove('active');
            });
        });
    },

    navigateTo(page) {
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        document.querySelector(`[data-page="${page}"]`).classList.add('active');
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        document.getElementById(page).classList.add('active');
        if (page === 'dashboard') this.renderDashboard();
        if (page === 'pos') POS.refresh();
        if (page === 'products') Products.refresh();
        if (page === 'sales') Sales.refresh();
    },

    updateDate() {
        const now = new Date();
        document.getElementById('currentDate').textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    },

    // Modal Management
    setupModals() {
        document.querySelectorAll('.modal-overlay, .modal-close').forEach(el => {
            el.addEventListener('click', () => this.closeAllModals());
        });
    },

    openModal(id) { document.getElementById(id).classList.add('active'); },
    closeModal(id) { document.getElementById(id).classList.remove('active'); },
    closeAllModals() { document.querySelectorAll('.modal').forEach(m => m.classList.remove('active')); },

    // Toast Notifications
    toast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '✕' : '⚠'}</span> ${message}`;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    },

    // Format Currency
    formatCurrency(amount) {
        return `${this.currency} ${amount.toFixed(2)}`;
    },

    // Generate Invoice ID
    generateInvoiceId() {
        const date = new Date();
        const dateStr = date.toISOString().slice(0,10).replace(/-/g,'');
        const count = this.sales.filter(s => s.id.includes(dateStr)).length + 1;
        return `INV-${dateStr}-${String(count).padStart(3,'0')}`;
    },

    // Dashboard
    renderDashboard() {
        // First, inject the dashboard HTML template
        document.getElementById('dashboard').innerHTML = `
            <div class="page-header">
                <div><h1>Dashboard</h1><p class="page-subtitle">Welcome back! Here's your business overview</p></div>
            </div>
            <div class="stats-grid">
                <div class="stat-card gradient-1">
                    <div class="stat-icon">💰</div>
                    <span class="stat-label">Today's Sales</span>
                    <span class="stat-value" id="todaySales">LKR 0.00</span>
                </div>
                <div class="stat-card gradient-2">
                    <div class="stat-icon">🛒</div>
                    <span class="stat-label">Today's Orders</span>
                    <span class="stat-value" id="todayOrders">0</span>
                </div>
                <div class="stat-card gradient-3">
                    <div class="stat-icon">📦</div>
                    <span class="stat-label">Total Products</span>
                    <span class="stat-value" id="totalProducts">0</span>
                </div>
                <div class="stat-card gradient-4">
                    <div class="stat-icon">📈</div>
                    <span class="stat-label">This Month</span>
                    <span class="stat-value" id="monthSales">LKR 0.00</span>
                </div>
            </div>
            <div class="dashboard-grid">
                <div class="card">
                    <div class="card-header"><h3>Recent Sales</h3></div>
                    <div class="card-body">
                        <table class="data-table">
                            <thead><tr><th>Invoice</th><th>Time</th><th>Items</th><th>Total</th></tr></thead>
                            <tbody id="recentSalesTable"></tbody>
                        </table>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header"><h3>Low Stock Alert</h3><span class="badge" id="lowStockCount">0</span></div>
                    <div class="card-body"><ul class="stock-list" id="lowStockList"></ul></div>
                </div>
            </div>`;

        // Now update the data
        const today = new Date().toISOString().slice(0,10);
        const todaySales = this.sales.filter(s => s.date.slice(0,10) === today);
        const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);
        
        const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0,10);
        const monthSales = this.sales.filter(s => s.date.slice(0,10) >= monthStart);
        const monthTotal = monthSales.reduce((sum, s) => sum + s.total, 0);

        document.getElementById('todaySales').textContent = this.formatCurrency(todayTotal);
        document.getElementById('todayOrders').textContent = todaySales.length;
        document.getElementById('totalProducts').textContent = this.products.length;
        document.getElementById('monthSales').textContent = this.formatCurrency(monthTotal);

        // Recent Sales
        const recentHtml = todaySales.slice(-5).reverse().map(s => `
            <tr>
                <td>${s.id}</td>
                <td>${new Date(s.date).toLocaleTimeString('en-US', {hour: '2-digit', minute:'2-digit'})}</td>
                <td>${s.items.length}</td>
                <td>${this.formatCurrency(s.total)}</td>
            </tr>
        `).join('') || '<tr class="empty-row"><td colspan="4">No sales yet today</td></tr>';
        document.getElementById('recentSalesTable').innerHTML = recentHtml;

        // Low Stock
        const lowStock = this.products.filter(p => p.stock < 10);
        document.getElementById('lowStockCount').textContent = lowStock.length;
        const stockHtml = lowStock.map(p => `
            <li><span>${p.name}</span><span class="stock-low">${p.stock} left</span></li>
        `).join('') || '<li class="empty-item">All products are well stocked!</li>';
        document.getElementById('lowStockList').innerHTML = stockHtml;
    },

    // Render Page Sections
    renderPOS() {
        document.getElementById('pos').innerHTML = `
            <div class="pos-container">
                <div class="pos-products">
                    <div class="pos-header">
                        <div class="search-box">
                            <span>🔍</span>
                            <input type="text" id="posSearch" placeholder="Search products...">
                        </div>
                        <div class="category-filter">
                            <button class="category-btn active" data-category="all">All</button>
                            <button class="category-btn" data-category="mens">Men's</button>
                            <button class="category-btn" data-category="womens">Women's</button>
                            <button class="category-btn" data-category="kids">Kids</button>
                            <button class="category-btn" data-category="accessories">Accessories</button>
                        </div>
                    </div>
                    <div class="products-grid" id="posProductsGrid"></div>
                </div>
                <div class="pos-cart">
                    <div class="cart-header"><h2>Current Sale</h2><button class="btn-icon" id="clearCart" title="Clear">🗑️</button></div>
                    <div class="cart-items" id="cartItems"></div>
                    <div class="cart-summary">
                        <div class="summary-row"><span>Subtotal</span><span id="cartSubtotal">${this.formatCurrency(0)}</span></div>
                        <div class="summary-row discount-row">
                            <div class="discount-input"><span>Discount</span><input type="number" id="discountAmount" value="0" min="0"><select id="discountType"><option value="percent">%</option><option value="fixed">LKR</option></select></div>
                            <span id="discountValue">- ${this.formatCurrency(0)}</span>
                        </div>
                        <div class="summary-row"><span>Tax (${this.taxRate}%)</span><span id="cartTax">${this.formatCurrency(0)}</span></div>
                        <div class="summary-row total"><span>Total</span><span id="cartTotal">${this.formatCurrency(0)}</span></div>
                    </div>
                    <div class="cart-actions">
                        <select id="paymentMethod" class="payment-select"><option value="cash">Cash</option><option value="card">Card</option><option value="online">Online</option></select>
                        <button class="btn-primary btn-checkout" id="checkoutBtn" disabled>✓ Complete Sale</button>
                    </div>
                </div>
            </div>`;
        POS.init();
    },

    renderProducts() {
        document.getElementById('products').innerHTML = `
            <div class="page-header">
                <div><h1>Products</h1><p class="page-subtitle">Manage your inventory</p></div>
                <button class="btn-primary" id="addProductBtn">+ Add Product</button>
            </div>
            <div class="products-toolbar">
                <div class="search-box"><span>🔍</span><input type="text" id="productSearch" placeholder="Search products..."></div>
                <select id="productCategoryFilter" class="filter-select"><option value="all">All Categories</option><option value="mens">Men's</option><option value="womens">Women's</option><option value="kids">Kids</option><option value="accessories">Accessories</option></select>
            </div>
            <div class="card"><table class="data-table"><thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody id="productsTableBody"></tbody></table></div>`;
        Products.init();
    },

    renderSales() {
        document.getElementById('sales').innerHTML = `
            <div class="page-header"><div><h1>Sales History</h1><p class="page-subtitle">View all transactions</p></div></div>
            <div class="sales-toolbar">
                <div class="search-box"><span>🔍</span><input type="text" id="salesSearch" placeholder="Search invoice..."></div>
                <div class="date-filters">
                    <input type="date" id="salesDateFrom" class="date-input">
                    <span>to</span>
                    <input type="date" id="salesDateTo" class="date-input">
                    <button class="btn-secondary" id="filterSalesBtn">Filter</button>
                </div>
            </div>
            <div class="card"><table class="data-table"><thead><tr><th>Invoice</th><th>Date & Time</th><th>Items</th><th>Payment</th><th>Total</th><th>Actions</th></tr></thead><tbody id="salesTableBody"></tbody></table></div>`;
        Sales.init();
    },

    renderReports() {
        const today = new Date().toISOString().slice(0,10);
        document.getElementById('reports').innerHTML = `
            <div class="page-header"><div><h1>Sales Reports</h1><p class="page-subtitle">Generate and print reports</p></div></div>
            <div class="reports-container">
                <div class="card report-card">
                    <div class="card-header"><h3>📊 Daily Sales Report</h3></div>
                    <div class="card-body">
                        <div class="report-date-picker"><label>Date:</label><input type="date" id="reportDate" class="date-input" value="${today}"></div>
                        <button class="btn-primary" id="generateReportBtn">Generate Report</button>
                    </div>
                </div>
                <div class="card report-preview" id="reportPreview" style="display:none;">
                    <div class="card-header"><h3>Preview</h3><button class="btn-primary" id="printReportBtn">🖨️ Print</button></div>
                    <div class="card-body" id="reportContent"></div>
                </div>
            </div>`;
        Reports.init();
    },

    renderBackup() {
        document.getElementById('backup').innerHTML = `
            <div class="page-header"><div><h1>Backup & Restore</h1><p class="page-subtitle">Manage your data backups</p></div></div>
            <div class="backup-container">
                ${typeof CloudBackup !== 'undefined' ? CloudBackup.renderUI() : ''}
                <div class="card backup-card">
                    <div class="card-header"><h3>⬇️ Export Backup</h3></div>
                    <div class="card-body">
                        <p>Download complete backup of products and sales data.</p>
                        <button class="btn-primary" id="exportBackupBtn" style="margin-top:16px">Download Backup (JSON)</button>
                    </div>
                </div>
                <div class="card backup-card">
                    <div class="card-header"><h3>⬆️ Import Backup</h3></div>
                    <div class="card-body">
                        <p>Restore from a backup file.</p>
                        <input type="file" id="importFile" accept=".json" hidden>
                        <button class="btn-secondary" id="importBackupBtn" style="margin-top:16px">Select Backup File</button>
                        <span id="selectedFileName" style="margin-left:10px;color:var(--text-secondary)"></span>
                    </div>
                </div>
            </div>`;
        Backup.init();
        if (typeof CloudBackup !== 'undefined') {
            CloudBackup.setupEventListeners();
        }
    }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => App.init());
