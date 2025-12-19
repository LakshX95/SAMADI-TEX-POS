// POS Terminal Module
const POS = {
    init() {
        this.setupSearch();
        this.setupCategories();
        this.setupCart();
        this.setupSizeModal();
        this.setupBillModal();
        this.refresh();
    },

    setupSearch() {
        document.getElementById('posSearch').addEventListener('input', (e) => this.filterProducts(e.target.value));
    },

    setupCategories() {
        document.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filterProducts(null, btn.dataset.category);
            });
        });
    },

    setupCart() {
        document.getElementById('clearCart').addEventListener('click', () => this.clearCart());
        document.getElementById('discountAmount').addEventListener('input', () => this.updateTotals());
        document.getElementById('discountType').addEventListener('change', () => this.updateTotals());
        document.getElementById('checkoutBtn').addEventListener('click', () => this.checkout());
    },

    setupSizeModal() {
        document.getElementById('sizeModal').innerHTML = `
            <div class="modal-overlay"></div>
            <div class="modal-content modal-sm">
                <div class="modal-header"><h2>Select Size</h2><button class="btn-icon modal-close">✕</button></div>
                <div class="modal-body"><input type="hidden" id="selectedProductId"><div class="size-options" id="sizeOptions"></div></div>
            </div>`;
        document.querySelectorAll('#sizeModal .modal-close, #sizeModal .modal-overlay').forEach(el => {
            el.addEventListener('click', () => App.closeModal('sizeModal'));
        });
    },

    setupBillModal() {
        document.getElementById('billModal').innerHTML = `
            <div class="modal-overlay"></div>
            <div class="modal-content modal-lg">
                <div class="modal-header"><h2>Receipt</h2><div class="modal-actions"><button class="btn-primary" id="printBillBtn">🖨️ Print</button><button class="btn-icon modal-close">✕</button></div></div>
                <div class="modal-body"><div class="receipt" id="receiptContent"></div></div>
            </div>`;
        document.getElementById('printBillBtn').addEventListener('click', () => this.printBill());
        document.querySelectorAll('#billModal .modal-close, #billModal .modal-overlay').forEach(el => {
            el.addEventListener('click', () => App.closeModal('billModal'));
        });
    },

    refresh() {
        this.renderProducts(App.products);
    },

    filterProducts(search = null, category = null) {
        let filtered = [...App.products];
        const searchVal = search ?? document.getElementById('posSearch').value;
        const catBtn = document.querySelector('.category-btn.active');
        const catVal = category ?? (catBtn ? catBtn.dataset.category : 'all');
        
        if (searchVal) {
            const s = searchVal.toLowerCase();
            filtered = filtered.filter(p => p.name.toLowerCase().includes(s) || p.sku.toLowerCase().includes(s));
        }
        if (catVal && catVal !== 'all') {
            filtered = filtered.filter(p => p.category === catVal);
        }
        this.renderProducts(filtered);
    },

    renderProducts(products) {
        const emojis = { mens: '👔', womens: '👗', kids: '🧒', accessories: '👜' };
        const html = products.map(p => `
            <div class="product-card ${p.stock <= 0 ? 'out-of-stock' : ''}" onclick="POS.selectProduct('${p.id}')">
                <span class="emoji">${emojis[p.category] || '📦'}</span>
                <div class="name">${p.name}</div>
                <div class="price">${App.formatCurrency(p.price)}</div>
                <div class="stock">${p.stock > 0 ? p.stock + ' in stock' : 'Out of stock'}</div>
            </div>
        `).join('') || '<p style="grid-column:1/-1;text-align:center;color:var(--text-secondary);padding:40px">No products found</p>';
        document.getElementById('posProductsGrid').innerHTML = html;
    },

    selectProduct(id) {
        const product = App.products.find(p => p.id === id);
        if (!product || product.stock <= 0) return;
        
        if (product.sizes && product.sizes.length > 1) {
            document.getElementById('selectedProductId').value = id;
            const sizesHtml = product.sizes.map(s => `<button class="size-btn" onclick="POS.addToCart('${id}', '${s}')">${s}</button>`).join('');
            document.getElementById('sizeOptions').innerHTML = sizesHtml;
            App.openModal('sizeModal');
        } else {
            this.addToCart(id, product.sizes?.[0] || 'One Size');
        }
    },

    addToCart(productId, size) {
        App.closeModal('sizeModal');
        const product = App.products.find(p => p.id === productId);
        if (!product) return;

        const existingIdx = App.cart.findIndex(i => i.productId === productId && i.size === size);
        if (existingIdx !== -1) {
            if (App.cart[existingIdx].qty < product.stock) {
                App.cart[existingIdx].qty++;
            } else {
                App.toast('Not enough stock', 'warning');
                return;
            }
        } else {
            App.cart.push({ productId, name: product.name, size, price: product.price, qty: 1 });
        }
        this.renderCart();
        App.toast(`${product.name} added to cart`);
    },

    renderCart() {
        if (App.cart.length === 0) {
            document.getElementById('cartItems').innerHTML = `<div class="empty-cart"><span style="font-size:48px">🛒</span><p>Cart is empty</p><span>Add products to start a sale</span></div>`;
            document.getElementById('checkoutBtn').disabled = true;
        } else {
            const html = App.cart.map((item, idx) => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-meta">Size: ${item.size}</div>
                        <div class="cart-item-price">${App.formatCurrency(item.price * item.qty)}</div>
                    </div>
                    <div class="cart-item-qty">
                        <button onclick="POS.updateQty(${idx}, -1)">-</button>
                        <span>${item.qty}</span>
                        <button onclick="POS.updateQty(${idx}, 1)">+</button>
                    </div>
                    <span class="cart-item-remove" onclick="POS.removeItem(${idx})">✕</span>
                </div>
            `).join('');
            document.getElementById('cartItems').innerHTML = html;
            document.getElementById('checkoutBtn').disabled = false;
        }
        this.updateTotals();
    },

    updateQty(idx, delta) {
        const item = App.cart[idx];
        const product = App.products.find(p => p.id === item.productId);
        const newQty = item.qty + delta;
        
        if (newQty <= 0) {
            this.removeItem(idx);
        } else if (newQty <= product.stock) {
            App.cart[idx].qty = newQty;
            this.renderCart();
        } else {
            App.toast('Not enough stock', 'warning');
        }
    },

    removeItem(idx) {
        App.cart.splice(idx, 1);
        this.renderCart();
    },

    clearCart() {
        if (App.cart.length === 0) return;
        if (confirm('Clear all items from cart?')) {
            App.cart = [];
            document.getElementById('discountAmount').value = 0;
            this.renderCart();
        }
    },

    updateTotals() {
        const subtotal = App.cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
        const discountVal = parseFloat(document.getElementById('discountAmount').value) || 0;
        const discountType = document.getElementById('discountType').value;
        
        let discount = discountType === 'percent' ? (subtotal * discountVal / 100) : discountVal;
        discount = Math.min(discount, subtotal);
        
        const afterDiscount = subtotal - discount;
        const tax = afterDiscount * (App.taxRate / 100);
        const total = afterDiscount + tax;

        document.getElementById('cartSubtotal').textContent = App.formatCurrency(subtotal);
        document.getElementById('discountValue').textContent = '- ' + App.formatCurrency(discount);
        document.getElementById('cartTax').textContent = App.formatCurrency(tax);
        document.getElementById('cartTotal').textContent = App.formatCurrency(total);

        return { subtotal, discount, tax, total };
    },

    checkout() {
        if (App.cart.length === 0) return;
        
        const totals = this.updateTotals();
        const invoiceId = App.generateInvoiceId();
        const paymentMethod = document.getElementById('paymentMethod').value;

        // Deduct stock
        App.cart.forEach(item => {
            const product = App.products.find(p => p.id === item.productId);
            if (product) product.stock -= item.qty;
        });
        App.saveProducts();

        // Create sale record
        const sale = {
            id: invoiceId,
            date: new Date().toISOString(),
            items: App.cart.map(i => ({ ...i })),
            subtotal: totals.subtotal,
            discount: totals.discount,
            tax: totals.tax,
            total: totals.total,
            paymentMethod
        };
        App.sales.push(sale);
        App.saveSales();

        // Show receipt
        this.showReceipt(sale);

        // Clear cart
        App.cart = [];
        document.getElementById('discountAmount').value = 0;
        this.renderCart();
        this.refresh();

        App.toast('Sale completed successfully!');
    },

    showReceipt(sale) {
        const itemsHtml = sale.items.map(i => `
            <tr><td>${i.name} (${i.size})</td><td>${i.qty}</td><td class="text-right">${App.formatCurrency(i.price * i.qty)}</td></tr>
        `).join('');

        document.getElementById('receiptContent').innerHTML = `
            <div class="receipt-header">
                <h2>${App.storeName}</h2>
                <p>Thank you for your purchase!</p>
            </div>
            <div class="receipt-info">
                <p><strong>Invoice:</strong> ${sale.id}</p>
                <p><strong>Date:</strong> ${new Date(sale.date).toLocaleString()}</p>
                <p><strong>Payment:</strong> ${sale.paymentMethod.toUpperCase()}</p>
            </div>
            <div class="receipt-items">
                <table><thead><tr><th>Item</th><th>Qty</th><th class="text-right">Amount</th></tr></thead><tbody>${itemsHtml}</tbody></table>
            </div>
            <div class="receipt-totals">
                <div class="row"><span>Subtotal</span><span>${App.formatCurrency(sale.subtotal)}</span></div>
                <div class="row"><span>Discount</span><span>- ${App.formatCurrency(sale.discount)}</span></div>
                <div class="row"><span>Tax (${App.taxRate}%)</span><span>${App.formatCurrency(sale.tax)}</span></div>
                <div class="row total"><span>TOTAL</span><span>${App.formatCurrency(sale.total)}</span></div>
            </div>
            <div class="receipt-footer"><p>Thank you for shopping with us!</p><p>Visit again soon</p></div>
        `;
        this.currentSale = sale;
        App.openModal('billModal');
    },

    printBill() {
        const printArea = document.getElementById('printArea');
        printArea.innerHTML = document.getElementById('receiptContent').innerHTML;
        window.print();
    }
};
