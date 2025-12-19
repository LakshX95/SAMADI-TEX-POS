// Products Management Module
const Products = {
    init() {
        document.getElementById('addProductBtn').addEventListener('click', () => this.openForm());
        document.getElementById('productSearch').addEventListener('input', (e) => this.filter(e.target.value));
        document.getElementById('productCategoryFilter').addEventListener('change', (e) => this.filter(null, e.target.value));
        this.setupModal();
        this.refresh();
    },

    setupModal() {
        document.getElementById('productModal').innerHTML = `
            <div class="modal-overlay"></div>
            <div class="modal-content">
                <div class="modal-header"><h2 id="productModalTitle">Add Product</h2><button class="btn-icon modal-close">✕</button></div>
                <form id="productForm" class="modal-body">
                    <input type="hidden" id="productId">
                    <div class="form-group"><label>Product Name *</label><input type="text" id="productName" required placeholder="e.g., Cotton T-Shirt"></div>
                    <div class="form-row">
                        <div class="form-group"><label>SKU *</label><input type="text" id="productSku" required placeholder="e.g., TS-001"></div>
                        <div class="form-group"><label>Category *</label><select id="productCategory" required><option value="">Select</option><option value="mens">Men's</option><option value="womens">Women's</option><option value="kids">Kids</option><option value="accessories">Accessories</option></select></div>
                    </div>
                    <div class="form-row">
                        <div class="form-group"><label>Price (LKR) *</label><input type="number" id="productPrice" required min="0" step="0.01"></div>
                        <div class="form-group"><label>Stock *</label><input type="number" id="productStock" required min="0"></div>
                    </div>
                    <div class="form-group"><label>Sizes (comma separated)</label><input type="text" id="productSizes" placeholder="S, M, L, XL"></div>
                    <div class="form-group"><label>Colors (comma separated)</label><input type="text" id="productColors" placeholder="White, Black"></div>
                </form>
                <div class="modal-footer"><button class="btn-secondary modal-close">Cancel</button><button class="btn-primary" id="saveProductBtn">Save</button></div>
            </div>`;
        
        document.getElementById('saveProductBtn').addEventListener('click', () => this.save());
        document.querySelectorAll('#productModal .modal-close, #productModal .modal-overlay').forEach(el => {
            el.addEventListener('click', () => App.closeModal('productModal'));
        });
    },

    refresh() {
        this.render(App.products);
    },

    filter(search = null, category = null) {
        let filtered = [...App.products];
        const searchVal = search ?? document.getElementById('productSearch').value;
        const catVal = category ?? document.getElementById('productCategoryFilter').value;
        
        if (searchVal) {
            const s = searchVal.toLowerCase();
            filtered = filtered.filter(p => p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s));
        }
        if (catVal && catVal !== 'all') {
            filtered = filtered.filter(p => p.category === catVal);
        }
        this.render(filtered);
    },

    render(products) {
        const categoryLabels = { mens: "Men's", womens: "Women's", kids: "Kids", accessories: "Accessories" };
        const emojis = { mens: '👔', womens: '👗', kids: '🧒', accessories: '👜' };
        
        // Desktop Table View
        const tableHtml = products.map(p => `
            <tr>
                <td><div class="product-info"><span class="emoji">${emojis[p.category] || '📦'}</span><span>${p.name}</span></div></td>
                <td>${p.sku}</td>
                <td>${categoryLabels[p.category] || p.category}</td>
                <td>${App.formatCurrency(p.price)}</td>
                <td><span style="color:${p.stock < 10 ? 'var(--warning)' : 'var(--success)'}">${p.stock}</span></td>
                <td><div class="action-btns">
                    <button class="btn-secondary btn-sm" onclick="Products.edit('${p.id}')">Edit</button>
                    <button class="btn-secondary btn-sm btn-danger" onclick="Products.delete('${p.id}')">Delete</button>
                </div></td>
            </tr>
        `).join('') || '<tr class="empty-row"><td colspan="6">No products found</td></tr>';
        
        document.getElementById('productsTableBody').innerHTML = tableHtml;

        // Mobile Card View
        const cardsHtml = products.map(p => `
            <div class="product-mobile-card">
                <div class="product-mobile-header">
                    <span class="product-mobile-emoji">${emojis[p.category] || '📦'}</span>
                    <div class="product-mobile-info">
                        <span class="product-mobile-name">${p.name}</span>
                        <span class="product-mobile-sku">${p.sku}</span>
                    </div>
                    <span class="product-mobile-price">${App.formatCurrency(p.price)}</span>
                </div>
                <div class="product-mobile-details">
                    <span class="product-mobile-category">${categoryLabels[p.category] || p.category}</span>
                    <span class="product-mobile-stock" style="color:${p.stock < 10 ? 'var(--warning)' : 'var(--success)'}">Stock: ${p.stock}</span>
                </div>
                <div class="product-mobile-actions">
                    <button class="btn-secondary btn-sm" onclick="Products.edit('${p.id}')">✏️ Edit</button>
                    <button class="btn-secondary btn-sm btn-danger" onclick="Products.delete('${p.id}')">🗑️ Delete</button>
                </div>
            </div>
        `).join('') || '<div class="empty-item">No products found</div>';

        // Insert or update mobile cards container
        let mobileContainer = document.getElementById('productsMobileCards');
        if (!mobileContainer) {
            mobileContainer = document.createElement('div');
            mobileContainer.id = 'productsMobileCards';
            mobileContainer.className = 'products-mobile-cards';
            const tableCard = document.querySelector('#products .card');
            if (tableCard) {
                tableCard.parentNode.insertBefore(mobileContainer, tableCard.nextSibling);
            }
        }
        mobileContainer.innerHTML = cardsHtml;
    },

    openForm(product = null) {
        document.getElementById('productModalTitle').textContent = product ? 'Edit Product' : 'Add Product';
        document.getElementById('productId').value = product?.id || '';
        document.getElementById('productName').value = product?.name || '';
        document.getElementById('productSku').value = product?.sku || '';
        document.getElementById('productCategory').value = product?.category || '';
        document.getElementById('productPrice').value = product?.price || '';
        document.getElementById('productStock').value = product?.stock || '';
        document.getElementById('productSizes').value = product?.sizes?.join(', ') || '';
        document.getElementById('productColors').value = product?.colors?.join(', ') || '';
        App.openModal('productModal');
    },

    edit(id) {
        const product = App.products.find(p => p.id === id);
        if (product) this.openForm(product);
    },

    save() {
        const id = document.getElementById('productId').value;
        const name = document.getElementById('productName').value.trim();
        const sku = document.getElementById('productSku').value.trim();
        const category = document.getElementById('productCategory').value;
        const price = parseFloat(document.getElementById('productPrice').value) || 0;
        const stock = parseInt(document.getElementById('productStock').value) || 0;
        const sizes = document.getElementById('productSizes').value.split(',').map(s => s.trim()).filter(Boolean);
        const colors = document.getElementById('productColors').value.split(',').map(c => c.trim()).filter(Boolean);

        if (!name || !sku || !category || price <= 0) {
            App.toast('Please fill all required fields', 'error');
            return;
        }

        if (id) {
            const idx = App.products.findIndex(p => p.id === id);
            if (idx !== -1) {
                App.products[idx] = { id, name, sku, category, price, stock, sizes, colors };
            }
        } else {
            const newId = 'P' + Date.now();
            App.products.push({ id: newId, name, sku, category, price, stock, sizes, colors });
        }

        App.saveProducts();
        App.closeModal('productModal');
        this.refresh();
        App.toast(id ? 'Product updated!' : 'Product added!');
    },

    delete(id) {
        if (confirm('Are you sure you want to delete this product?')) {
            App.products = App.products.filter(p => p.id !== id);
            App.saveProducts();
            this.refresh();
            App.toast('Product deleted');
        }
    }
};
