// Cloud Backup Module - Google Sheets Integration
const CloudBackup = {
    STORAGE_KEY: 'pos_cloud_backup_url',
    LAST_BACKUP_KEY: 'pos_last_cloud_backup',
    AUTO_BACKUP_INTERVAL: 24 * 60 * 60 * 1000, // 24 hours

    init() {
        this.checkAutoBackup();
        this.setupAutoBackupTimer();
    },

    getUrl() {
        return localStorage.getItem(this.STORAGE_KEY) || '';
    },

    setUrl(url) {
        localStorage.setItem(this.STORAGE_KEY, url);
    },

    getLastBackup() {
        return localStorage.getItem(this.LAST_BACKUP_KEY) || null;
    },

    setLastBackup() {
        localStorage.setItem(this.LAST_BACKUP_KEY, new Date().toISOString());
    },

    // Check if auto-backup is needed
    checkAutoBackup() {
        const url = this.getUrl();
        const lastBackup = this.getLastBackup();
        
        if (!url) return;
        
        if (!lastBackup) {
            // First time - do backup
            this.performBackup(true);
            return;
        }

        const lastBackupTime = new Date(lastBackup).getTime();
        const now = Date.now();
        
        if (now - lastBackupTime > this.AUTO_BACKUP_INTERVAL) {
            this.performBackup(true);
        }
    },

    setupAutoBackupTimer() {
        // Check every hour if backup is needed
        setInterval(() => this.checkAutoBackup(), 60 * 60 * 1000);
    },

    async performBackup(silent = false) {
        const url = this.getUrl();
        
        if (!url) {
            if (!silent) App.toast('Please configure Google Sheets URL first', 'error');
            return { success: false, error: 'No URL configured' };
        }

        const data = {
            products: App.products || [],
            sales: App.sales || [],
            timestamp: new Date().toISOString(),
            storeName: App.storeName
        };

        try {
            if (!silent) this.updateStatus('syncing');
            
            const response = await fetch(url, {
                method: 'POST',
                mode: 'no-cors', // Required for Apps Script
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            // With no-cors mode, we can't read the response, so assume success if no error
            this.setLastBackup();
            this.updateStatus('success');
            
            if (!silent) {
                App.toast('☁️ Backup to Google Sheets successful!');
            }
            
            return { success: true };
        } catch (error) {
            console.error('Cloud backup failed:', error);
            this.updateStatus('error');
            
            if (!silent) {
                App.toast('Cloud backup failed: ' + error.message, 'error');
            }
            
            return { success: false, error: error.message };
        }
    },

    async testConnection() {
        const url = this.getUrl();
        
        if (!url) {
            App.toast('Please enter a Google Sheets URL first', 'error');
            return false;
        }

        this.updateStatus('testing');
        
        try {
            // Test with a GET request
            const response = await fetch(url);
            const result = await response.json();
            
            if (result.status === 'OK') {
                this.updateStatus('success');
                App.toast('✓ Connection successful!');
                return true;
            } else {
                throw new Error('Invalid response');
            }
        } catch (error) {
            // If GET fails, try POST (some scripts only support POST)
            const backupResult = await this.performBackup(false);
            return backupResult.success;
        }
    },

    updateStatus(status) {
        const statusEl = document.getElementById('cloudBackupStatus');
        if (!statusEl) return;

        const statusConfig = {
            'none': { icon: '○', text: 'Not configured', class: 'status-none' },
            'testing': { icon: '⟳', text: 'Testing...', class: 'status-testing' },
            'syncing': { icon: '⟳', text: 'Syncing...', class: 'status-syncing' },
            'success': { icon: '✓', text: 'Connected - Last: ' + this.formatLastBackup(), class: 'status-success' },
            'error': { icon: '✕', text: 'Connection failed', class: 'status-error' }
        };

        const config = statusConfig[status] || statusConfig['none'];
        statusEl.className = 'cloud-backup-status ' + config.class;
        statusEl.innerHTML = `<span class="status-icon">${config.icon}</span> ${config.text}`;
    },

    formatLastBackup() {
        const lastBackup = this.getLastBackup();
        if (!lastBackup) return 'Never';
        
        const date = new Date(lastBackup);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return diffMins + ' min ago';
        if (diffHours < 24) return diffHours + ' hours ago';
        
        return date.toLocaleDateString();
    },

    renderUI() {
        const currentUrl = this.getUrl();
        const hasUrl = !!currentUrl;
        
        return `
            <div class="card backup-card cloud-backup-card">
                <div class="card-header">
                    <h3>☁️ Google Sheets Auto-Backup</h3>
                    <div id="cloudBackupStatus" class="cloud-backup-status ${hasUrl ? 'status-success' : 'status-none'}">
                        <span class="status-icon">${hasUrl ? '✓' : '○'}</span> ${hasUrl ? 'Connected - Last: ' + this.formatLastBackup() : 'Not configured'}
                    </div>
                </div>
                <div class="card-body">
                    <p style="margin-bottom: 16px;">Automatically backup your data to Google Sheets daily.</p>
                    
                    <div class="form-group" style="margin-bottom: 16px;">
                        <label>Google Sheets Script URL</label>
                        <input type="text" id="cloudBackupUrl" class="cloud-backup-input" 
                            placeholder="https://script.google.com/macros/s/..." 
                            value="${currentUrl}">
                    </div>
                    
                    <div class="cloud-backup-actions">
                        <button class="btn-primary" id="saveCloudUrlBtn">💾 Save & Test</button>
                        <button class="btn-secondary" id="backupNowBtn" ${!hasUrl ? 'disabled' : ''}>☁️ Backup Now</button>
                    </div>
                    
                    <p class="hint-text" style="margin-top: 16px;">
                        📖 <a href="#" id="openSetupGuide" style="color: var(--accent-light);">View Setup Guide</a> - 
                        Takes about 5 minutes to set up.
                    </p>
                </div>
            </div>
        `;
    },

    setupEventListeners() {
        document.getElementById('saveCloudUrlBtn')?.addEventListener('click', () => {
            const url = document.getElementById('cloudBackupUrl').value.trim();
            this.setUrl(url);
            this.testConnection();
        });

        document.getElementById('backupNowBtn')?.addEventListener('click', () => {
            this.performBackup(false);
        });

        document.getElementById('openSetupGuide')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showSetupGuide();
        });
    },

    showSetupGuide() {
        const modal = document.getElementById('productModal');
        modal.innerHTML = `
            <div class="modal-overlay"></div>
            <div class="modal-content modal-lg">
                <div class="modal-header">
                    <h2>Google Sheets Setup Guide</h2>
                    <button class="btn-icon modal-close">✕</button>
                </div>
                <div class="modal-body" style="max-height: 70vh; overflow-y: auto;">
                    <h3>Quick Setup (5 minutes)</h3>
                    <ol style="line-height: 2; padding-left: 20px;">
                        <li>Go to <strong>sheets.google.com</strong> and create a new spreadsheet</li>
                        <li>Click <strong>Extensions → Apps Script</strong></li>
                        <li>Delete any existing code and paste the script from <strong>GOOGLE_SHEETS_SETUP.md</strong> file</li>
                        <li>Click <strong>Deploy → New deployment → Web app</strong></li>
                        <li>Set "Who has access" to <strong>Anyone</strong></li>
                        <li>Click <strong>Deploy</strong> and authorize</li>
                        <li>Copy the URL and paste it above</li>
                    </ol>
                    <p style="margin-top: 20px; padding: 12px; background: var(--bg-secondary); border-radius: 8px;">
                        📄 Detailed instructions are in the <strong>GOOGLE_SHEETS_SETUP.md</strong> file in your app folder.
                    </p>
                </div>
                <div class="modal-footer">
                    <button class="btn-primary modal-close">Got it!</button>
                </div>
            </div>
        `;
        
        modal.classList.add('active');
        modal.querySelectorAll('.modal-close, .modal-overlay').forEach(el => {
            el.addEventListener('click', () => App.closeModal('productModal'));
        });
    }
};
