// Backup Module
const Backup = {
    init() {
        document.getElementById('exportBackupBtn').addEventListener('click', () => this.export());
        document.getElementById('importBackupBtn').addEventListener('click', () => document.getElementById('importFile').click());
        document.getElementById('importFile').addEventListener('change', (e) => this.import(e));
    },

    export() {
        try {
            const data = {
                metadata: {
                    version: '1.1',
                    generatedAt: new Date().toISOString(),
                    appName: App.storeName
                },
                data: {
                    products: App.products || [],
                    sales: App.sales || []
                }
            };

            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            
            // Format: SamadhiTexPOS-Backup-YYYY-MM-DD-HHmm.json
            const now = new Date();
            const dateStr = now.toISOString().slice(0,10);
            const timeStr = now.getHours().toString().padStart(2, '0') + now.getMinutes().toString().padStart(2, '0');
            const fileName = `SamadhiTexPOS-Backup-${dateStr}-${timeStr}.json`;

            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            App.toast(`Backup saved: ${fileName}`);
        } catch (err) {
            console.error('Export failed:', err);
            App.toast('Export failed: ' + err.message, 'error');
        }
    },

    import(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Reset file input so same file can be selected again
        const fileInput = event.target;
        
        document.getElementById('selectedFileName').textContent = file.name;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const json = JSON.parse(e.target.result);
                
                // Validate structure
                if (!json.data || !Array.isArray(json.data.products) || !Array.isArray(json.data.sales)) {
                    // Try legacy format (flat structure)
                    if (Array.isArray(json.products) && Array.isArray(json.sales)) {
                        console.log('Detected legacy backup format');
                        this.restoreData(json.products, json.sales, json.exportDate || new Date().toISOString());
                        return;
                    }
                    throw new Error('Invalid backup file structure. Missing products or sales arrays.');
                }

                this.restoreData(json.data.products, json.data.sales, json.metadata.generatedAt);

            } catch (err) {
                console.error('Import failed:', err);
                App.toast('Invalid backup file: ' + err.message, 'error');
                document.getElementById('selectedFileName').textContent = 'Error loading file';
            } finally {
                fileInput.value = ''; // Reset input
            }
        };
        reader.onerror = () => {
            App.toast('Error reading file', 'error');
            fileInput.value = '';
        };
        reader.readAsText(file);
    },

    restoreData(newProducts, newSales, dateStr) {
        const dateDisplay = new Date(dateStr).toLocaleString();
        const msg = `Found: ${newProducts.length} products, ${newSales.length} sales.\nBackup from: ${dateDisplay}\n\n⚠️ WARNING: This will REPLACE all current data. Are you sure?`;
        
        if (confirm(msg)) {
            App.products = newProducts;
            App.sales = newSales;
            App.saveProducts();
            App.saveSales();
            
            // Re-render everything to reflect changes
            App.renderDashboard();
            if (document.getElementById('pos').classList.contains('active')) App.renderPOS();
            if (document.getElementById('products').classList.contains('active')) App.renderProducts();
            if (document.getElementById('sales').classList.contains('active')) App.renderSales();
            
            App.toast('System restored successfully!');
            document.getElementById('selectedFileName').textContent = '';
        } else {
             document.getElementById('selectedFileName').textContent = 'Restore cancelled';
        }
    }
};
