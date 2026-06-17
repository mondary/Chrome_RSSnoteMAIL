// ===== POPUP CONTROLLER =====

class PopupController {
    constructor() {
        this.stats = {
            rss: 0,
            gmail: 0,
            unread: 0
        };
        this.recentItems = [];
        this.init();
    }

    async init() {
        console.log('🚀 Popup Controller initializing...');

        // Setup event listeners
        this.setupEventListeners();

        // Load data
        await this.loadData();

        // Render
        this.render();

        console.log('✅ Popup Controller ready');
    }

    setupEventListeners() {
        // Close button
        document.getElementById('closeBtn')?.addEventListener('click', () => {
            window.close();
        });

        // Open new tab
        document.getElementById('openNewTab')?.addEventListener('click', () => {
            chrome.tabs.create({ url: 'chrome://newtab' });
            window.close();
        });

        // Refresh all
        document.getElementById('refreshAll')?.addEventListener('click', async () => {
            await this.refreshAll();
        });

        // Settings
        document.getElementById('settingsBtn')?.addEventListener('click', () => {
            chrome.tabs.create({ url: 'chrome://newtab' });
            window.close();
        });

        // Add feed
        document.getElementById('addFeedBtn')?.addEventListener('click', () => {
            chrome.tabs.create({ url: 'chrome://newtab' });
            window.close();
        });
    }

    async loadData() {
        try {
            // Get all stored data
            const data = await chrome.storage.local.get(['items', 'feeds', 'starred', 'read']);

            const items = data.items || [];
            const feeds = data.feeds || [];
            const starred = new Set(data.starred || []);
            const read = new Set(data.read || []);

            // Calculate stats
            this.stats = {
                rss: items.filter(i => i.type === 'rss').length,
                gmail: items.filter(i => i.type === 'gmail').length,
                unread: items.filter(i => !read.has(i.id)).length
            };

            // Get recent items (last 5)
            this.recentItems = items
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, 5);

            console.log('Data loaded:', this.stats, this.recentItems);
        } catch (error) {
            console.error('Error loading data:', error);
        }
    }

    async refreshAll() {
        const refreshBtn = document.getElementById('refreshAll');
        const originalIcon = refreshBtn.querySelector('.action-icon i').className;

        // Show loading state
        refreshBtn.querySelector('.action-icon i').className = 'fas fa-spinner fa-spin';
        refreshBtn.disabled = true;

        try {
            // Send message to background script to refresh
            chrome.runtime.sendMessage({ action: 'refreshAll' }, (response) => {
                if (response && response.success) {
                    // Reload data and render
                    this.loadData().then(() => {
                        this.render();
                    });
                }
            });

            // Wait a bit for the refresh
            await new Promise(resolve => setTimeout(resolve, 2000));
        } catch (error) {
            console.error('Error refreshing:', error);
        } finally {
            // Reset button
            refreshBtn.querySelector('.action-icon i').className = originalIcon;
            refreshBtn.disabled = false;
        }
    }

    render() {
        this.renderStats();
        this.renderRecentItems();
    }

    renderStats() {
        // Animate numbers
        this.animateValue('rssCount', 0, this.stats.rss, 1000);
        this.animateValue('gmailCount', 0, this.stats.gmail, 1000);
        this.animateValue('unreadCount', 0, this.stats.unread, 1000);
    }

    animateValue(elementId, start, end, duration) {
        const element = document.getElementById(elementId);
        if (!element) return;

        const range = end - start;
        const increment = range / (duration / 16);
        let current = start;

        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
                clearInterval(timer);
            }
            element.textContent = Math.round(current);
        }, 16);
    }

    renderRecentItems() {
        const container = document.getElementById('recentItems');
        if (!container) return;

        if (this.recentItems.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>Aucun message récent</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.recentItems.map(item => {
            const timeAgo = this.getTimeAgo(new Date(item.date));

            return `
                <div class="recent-item" data-id="${item.id}">
                    <div class="recent-item-icon ${item.type}">
                        <i class="fas ${item.type === 'rss' ? 'fa-rss' : 'fa-envelope'}"></i>
                    </div>
                    <div class="recent-item-content">
                        <div class="recent-item-title">${this.escapeHtml(item.title)}</div>
                        <div class="recent-item-source">${this.escapeHtml(item.source)}</div>
                    </div>
                    <div class="recent-item-time">${timeAgo}</div>
                </div>
            `;
        }).join('');

        // Add click listeners
        container.querySelectorAll('.recent-item').forEach(item => {
            item.addEventListener('click', () => {
                const itemId = item.dataset.id;
                chrome.tabs.create({ url: 'chrome://newtab' });
                window.close();
            });
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getTimeAgo(date) {
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 60) return `${diffMins}m`;
        if (diffHours < 24) return `${diffHours}h`;
        if (diffDays < 7) return `${diffDays}j`;
        return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }
}

// ===== INITIALISATION =====
document.addEventListener('DOMContentLoaded', () => {
    window.popupController = new PopupController();
});