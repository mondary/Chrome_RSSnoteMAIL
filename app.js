class UnifiedInbox {
    constructor() {
        this.feeds = [];
        this.items = []; // Unified items (RSS + Gmail)
        this.currentFilter = 'all';
        this.currentView = 'grid'; // grid | list
        this.isAuthenticated = false;
        this.theme = 'light';
        this.starredItems = new Set();
        this.readItems = new Set();

        this.init();
    }

    async init() {
        console.log('🚀 Initializing Unified Inbox...');

        // Load settings
        await this.loadSettings();

        // Setup UI
        this.setupEventListeners();
        this.applyTheme();

        // Initialize components
        await this.loadFeeds();
        await this.checkGmailAuth();

        // Fetch all articles on startup
        await this.refreshAll();

        // Initial render
        this.render();

        console.log('✅ Unified Inbox ready!');
    }

    // ===== SETTINGS & STORAGE =====
    async loadSettings() {
        try {
            const data = await chrome.storage.local.get(['settings', 'feeds', 'starred', 'read']);
            this.settings = data.settings || this.getDefaultSettings();
            this.feeds = data.feeds || [];
            this.starredItems = new Set(data.starred || []);
            this.readItems = new Set(data.read || []);
            this.theme = this.settings.theme || 'light';
        } catch (error) {
            console.error('Error loading settings:', error);
            this.settings = this.getDefaultSettings();
        }
    }

    getDefaultSettings() {
        return {
            theme: 'light',
            cardDensity: 'comfortable',
            autoRefresh: true,
            refreshFrequency: 15,
            darkMode: false
        };
    }

    async saveSettings() {
        await chrome.storage.local.set({
            settings: this.settings,
            feeds: this.feeds,
            starred: Array.from(this.starredItems),
            read: Array.from(this.readItems)
        });
    }

    // ===== EVENT LISTENERS =====
    setupEventListeners() {
        // Theme toggle
        document.getElementById('themeToggle')?.addEventListener('click', () => {
            this.toggleTheme();
        });

        // Search
        document.getElementById('searchInput')?.addEventListener('input', (e) => {
            this.filterItems(e.target.value);
        });

        // View toggle
        document.getElementById('viewToggle')?.addEventListener('click', () => {
            this.toggleView();
        });

        // Settings
        document.getElementById('settingsBtn')?.addEventListener('click', () => {
            this.toggleSettings();
        });

        document.getElementById('closeSettings')?.addEventListener('click', () => {
            document.getElementById('settingsPanel')?.classList.remove('active');
        });

        // Add feed modal
        document.getElementById('addFeedBtn')?.addEventListener('click', () => {
            this.showAddFeedModal();
        });

        document.getElementById('addFirstFeed')?.addEventListener('click', () => {
            this.showAddFeedModal();
        });

        document.getElementById('closeAddFeedModal')?.addEventListener('click', () => {
            this.hideAddFeedModal();
        });

        document.getElementById('cancelAddFeed')?.addEventListener('click', () => {
            this.hideAddFeedModal();
        });

        // Add feed form
        document.getElementById('addFeedForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.addFeed(e.target);
        });

        // Gmail auth
        document.querySelectorAll('.gmail-auth-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.authenticateGmail();
            });
        });

        // Navigation items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const filter = e.currentTarget.dataset.filter;
                this.setFilter(filter);
            });
        });

        // Refresh button
        document.getElementById('refreshBtn')?.addEventListener('click', () => {
            this.refreshAll();
        });

        // Detail modal
        document.getElementById('closeDetailModal')?.addEventListener('click', () => {
            this.hideDetailModal();
        });

        // Settings toggles
        document.getElementById('darkModeToggle')?.addEventListener('change', (e) => {
            this.settings.darkMode = e.target.checked;
            this.theme = e.target.checked ? 'dark' : 'light';
            this.applyTheme();
            this.saveSettings();
        });

        document.getElementById('clearData')?.addEventListener('click', () => {
            if (confirm('Êtes-vous sûr de vouloir effacer toutes les données ?')) {
                this.clearAllData();
            }
        });
    }

    // ===== THEME =====
    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        this.settings.theme = this.theme;
        this.applyTheme();
        this.saveSettings();
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.innerHTML = this.theme === 'dark'
                ? '<i class="fas fa-sun"></i>'
                : '<i class="fas fa-moon"></i>';
        }
    }

    // ===== RSS FEEDS =====
    async loadFeeds() {
        try {
            const data = await chrome.storage.local.get('feeds');
            this.feeds = data.feeds || [];
            await this.renderFeedsList();
        } catch (error) {
            console.error('Error loading feeds:', error);
        }
    }

    async addFeed(form) {
        const urlInput = form.querySelector('input[type="url"]');
        const nameInput = form.querySelector('input[type="text"]');

        const url = urlInput.value.trim();
        const name = nameInput.value.trim();

        if (!url) return;

        // Vérifier si le flux existe déjà
        if (this.feeds.some(feed => feed.url === url)) {
            alert('Ce flux existe déjà !');
            return;
        }

        try {
            // Validate RSS feed
            const response = await fetch(url);
            const text = await response.text();
            const parser = new DOMParser();
            const xml = parser.parseFromString(text, 'text/xml');

            if (!xml.querySelector('rss')) {
                throw new Error('URL invalide : ce n\'est pas un flux RSS valide');
            }

            const feedName = name || xml.querySelector('channel > title')?.textContent || url;

            this.feeds.push({
                url,
                name: feedName,
                addedAt: Date.now()
            });

            await this.saveSettings();
            await this.refreshAll();
            this.hideAddFeedModal();

            // Reset form
            urlInput.value = '';
            nameInput.value = '';

        } catch (error) {
            alert('Erreur : ' + error.message);
        }
    }

    async removeFeed(url) {
        this.feeds = this.feeds.filter(feed => feed.url !== url);
        await this.saveSettings();
        await this.fetchRSSFeeds();
        this.render();
    }

    async fetchRSSFeeds() {
        const rssItems = [];

        for (const feed of this.feeds) {
            try {
                const response = await fetch(feed.url);
                const text = await response.text();
                const parser = new DOMParser();
                const xml = parser.parseFromString(text, 'text/xml');
                const items = xml.querySelectorAll('item');

                items.forEach(item => {
                    rssItems.push({
                        id: `rss-${this.generateId()}`,
                        type: 'rss',
                        source: feed.name,
                        sourceUrl: feed.url,
                        title: item.querySelector('title')?.textContent || '',
                        description: this.stripHtml(item.querySelector('description')?.textContent || ''),
                        content: item.querySelector('description')?.textContent || '',
                        link: item.querySelector('link')?.textContent || '',
                        date: item.querySelector('pubDate')?.textContent || new Date().toISOString(),
                        thumbnail: this.extractThumbnail(item),
                        createdAt: Date.now()
                    });
                });
            } catch (error) {
                console.error(`Error fetching feed ${feed.url}:`, error);
            }
        }

        return rssItems;
    }

    extractThumbnail(item) {
        const enclosure = item.querySelector('enclosure[type^="image"]');
        if (enclosure?.getAttribute('url')) {
            return enclosure.getAttribute('url');
        }

        const description = item.querySelector('description')?.textContent || '';
        const imgMatch = description.match(/<img[^>]+src="([^">]+)"/);
        return imgMatch ? imgMatch[1] : null;
    }

    // ===== GMAIL =====
    async checkGmailAuth() {
        try {
            const token = await chrome.identity.getAuthToken({ interactive: false });
            this.isAuthenticated = !!token;
            if (this.isAuthenticated) {
                await this.fetchGmailMessages();
            }
            this.updateAuthUI();
        } catch (error) {
            this.isAuthenticated = false;
            this.updateAuthUI();
        }
    }

    async authenticateGmail() {
        try {
            const token = await chrome.identity.getAuthToken({ interactive: true });
            this.isAuthenticated = !!token;

            if (this.isAuthenticated) {
                await this.fetchGmailMessages();
                this.render();
            }

            this.updateAuthUI();
        } catch (error) {
            console.error('Gmail authentication failed:', error);
            this.isAuthenticated = false;
            this.updateAuthUI();
            alert('Erreur lors de l\'authentification Gmail');
        }
    }

    async fetchGmailMessages() {
        if (!this.isAuthenticated) return [];

        try {
            const token = await chrome.identity.getAuthToken({ interactive: false });
            const response = await fetch(
                'https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=20&q=is:inbox',
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();
            const messages = data.messages || [];

            const gmailItems = [];

            for (const message of messages) {
                try {
                    const msgResponse = await fetch(
                        `https://www.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=full`,
                        {
                            headers: {
                                'Authorization': `Bearer ${token}`
                            }
                        }
                    );

                    const msgData = await msgResponse.json();
                    const headers = {};

                    msgData.payload.headers.forEach(header => {
                        headers[header.name] = header.value;
                    });

                    gmailItems.push({
                        id: `gmail-${message.id}`,
                        type: 'gmail',
                        source: 'Gmail',
                        sourceUrl: headers['From'] || '',
                        title: headers['Subject'] || '(Sans objet)',
                        description: this.stripHtml(this.getEmailBody(msgData.payload)),
                        content: this.getEmailBody(msgData.payload),
                        link: `https://mail.google.com/mail/u/0/#inbox/${message.id}`,
                        date: headers['Date'] || new Date().toISOString(),
                        thumbnail: null,
                        createdAt: Date.now(),
                        from: headers['From'] || '',
                        to: headers['To'] || '',
                        labels: msgData.labelIds || []
                    });
                } catch (error) {
                    console.error('Error fetching message details:', error);
                }
            }

            return gmailItems;
        } catch (error) {
            console.error('Error fetching Gmail messages:', error);
            return [];
        }
    }

    getEmailBody(payload) {
        if (payload.body?.data) {
            return atob(payload.body.data.replace(/-/g, '+').replace(/_/g, '/'));
        }

        if (payload.parts) {
            for (const part of payload.parts) {
                if (part.mimeType === 'text/html' || part.mimeType === 'text/plain') {
                    if (part.body?.data) {
                        return atob(part.body.data.replace(/-/g, '+').replace(/_/g, '/'));
                    }
                }
            }
        }

        return '';
    }

    // ===== UNIFIED ITEMS =====
    async refreshAll() {
        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.classList.add('spinning');
            refreshBtn.querySelector('i').style.animation = 'spin 1s linear infinite';
        }

        try {
            const [rssItems, gmailItems] = await Promise.all([
                this.fetchRSSFeeds(),
                this.fetchGmailMessages()
            ]);

            this.items = [...rssItems, ...gmailItems];
            this.items.sort((a, b) => new Date(b.date) - new Date(a.date));

            this.render();
        } catch (error) {
            console.error('Error refreshing:', error);
        } finally {
            if (refreshBtn) {
                refreshBtn.classList.remove('spinning');
                refreshBtn.querySelector('i').style.animation = '';
            }
        }
    }

    // ===== RENDERING =====
    render() {
        this.renderContent();
        this.renderFeedsList();
        this.updateCounts();
        this.updateEmptyState();
    }

    renderContent() {
        const container = document.getElementById('contentArea');
        const emptyState = document.getElementById('emptyState');

        if (!container) return;

        let filteredItems = this.getFilteredItems();

        if (filteredItems.length === 0) {
            container.innerHTML = '';
            if (emptyState) emptyState.classList.remove('hidden');
            return;
        }

        if (emptyState) emptyState.classList.add('hidden');

        const viewClass = this.currentView === 'grid' ? 'items-grid' : 'items-list';
        container.className = viewClass;

        container.innerHTML = filteredItems.map(item => this.renderItem(item)).join('');

        // Add click listeners
        container.querySelectorAll('.item-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.item-action-btn')) {
                    const itemId = card.dataset.id;
                    this.showItemDetail(itemId);
                }
            });
        });

        // Star buttons
        container.querySelectorAll('.star-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const itemId = e.currentTarget.dataset.id;
                this.toggleStar(itemId);
            });
        });

        // Mark as read
        container.querySelectorAll('.item-card').forEach(card => {
            card.addEventListener('click', () => {
                const itemId = card.dataset.id;
                this.markAsRead(itemId);
            });
        });
    }

    renderItem(item) {
        const isRead = this.readItems.has(item.id);
        const isStarred = this.starredItems.has(item.id);
        const timeAgo = this.getTimeAgo(new Date(item.date));

        return `
            <article class="item-card ${item.type}-item ${isRead ? '' : 'unread'}" data-id="${item.id}">
                <div class="item-header">
                    <div class="item-source-badge ${item.type}">
                        <i class="fas ${item.type === 'rss' ? 'fa-rss' : 'fa-envelope'}"></i>
                        <span>${item.type === 'rss' ? 'RSS' : 'Gmail'}</span>
                    </div>
                    <div class="item-source-icon" style="background: ${this.getFavicon(item.sourceUrl)}"></div>
                    <span class="item-date">${timeAgo}</span>
                </div>

                <h3 class="item-title">${this.escapeHtml(item.title)}</h3>

                ${item.description ? `<p class="item-preview">${this.escapeHtml(item.description.substring(0, 150))}...</p>` : ''}

                <div class="item-actions">
                    <button class="item-action-btn star-btn ${isStarred ? 'starred' : ''}" data-id="${item.id}" title="Favori">
                        <i class="${isStarred ? 'fas' : 'far'} fa-star"></i>
                    </button>
                    <button class="item-action-btn" title="Marquer comme lu">
                        <i class="fas fa-check"></i>
                    </button>
                    ${item.type === 'gmail' ? `
                        <button class="item-action-btn" title="Répondre">
                            <i class="fas fa-reply"></i>
                        </button>
                    ` : `
                        <button class="item-action-btn" title="Ouvrir">
                            <i class="fas fa-external-link-alt"></i>
                        </button>
                    `}
                </div>
            </article>
        `;
    }

    renderFeedsList() {
        const container = document.getElementById('feedsList');
        if (!container) return;

        container.innerHTML = this.feeds.map(feed => `
            <button class="nav-item" data-filter="feed-${feed.url}">
                <img src="${this.getFavicon(feed.url)}" class="feed-icon" alt="">
                <span>${this.escapeHtml(feed.name)}</span>
                <button class="delete-feed-btn" data-url="${feed.url}" title="Supprimer">
                    <i class="fas fa-times"></i>
                </button>
            </button>
        `).join('');

        // Add delete listeners
        container.querySelectorAll('.delete-feed-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const url = e.currentTarget.dataset.url;
                if (confirm('Supprimer ce flux ?')) {
                    this.removeFeed(url);
                }
            });
        });
    }

    updateCounts() {
        const total = this.items.length;
        const rss = this.items.filter(i => i.type === 'rss').length;
        const gmail = this.items.filter(i => i.type === 'gmail').length;
        const unread = this.items.filter(i => !this.readItems.has(i.id)).length;
        const starred = this.starredItems.size;

        const totalEl = document.getElementById('totalCount');
        const rssEl = document.getElementById('rssCount');
        const gmailEl = document.getElementById('gmailCount');
        const unreadEl = document.getElementById('unreadCount');
        const starredEl = document.getElementById('starredCount');

        if (totalEl) totalEl.textContent = total;
        if (rssEl) rssEl.textContent = rss;
        if (gmailEl) gmailEl.textContent = gmail;
        if (unreadEl) unreadEl.textContent = unread;
        if (starredEl) starredEl.textContent = starred;
    }

    updateEmptyState() {
        const emptyState = document.getElementById('emptyState');
        const hasContent = this.items.length > 0 || this.feeds.length > 0 || this.isAuthenticated;

        if (emptyState) {
            emptyState.classList.toggle('hidden', hasContent);
        }
    }

    updateAuthUI() {
        document.querySelectorAll('.gmail-auth-btn').forEach(btn => {
            if (this.isAuthenticated) {
                btn.classList.add('authenticated');
                btn.innerHTML = '<i class="fas fa-check-circle"></i><span>Gmail connecté</span>';
            } else {
                btn.classList.remove('authenticated');
                btn.innerHTML = '<i class="fab fa-google"></i><span>Connecter Gmail</span>';
            }
        });
    }

    // ===== FILTERING =====
    setFilter(filter) {
        this.currentFilter = filter;

        // Update nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.filter === filter);
        });

        this.renderContent();
    }

    getFilteredItems() {
        let items = [...this.items];

        switch (this.currentFilter) {
            case 'rss':
                items = items.filter(i => i.type === 'rss');
                break;
            case 'gmail':
                items = items.filter(i => i.type === 'gmail');
                break;
            case 'unread':
                items = items.filter(i => !this.readItems.has(i.id));
                break;
            case 'starred':
                items = items.filter(i => this.starredItems.has(i.id));
                break;
            case 'today':
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                items = items.filter(i => new Date(i.date) >= today);
                break;
            default:
                if (this.currentFilter.startsWith('feed-')) {
                    const url = this.currentFilter.replace('feed-', '');
                    items = items.filter(i => i.sourceUrl === url);
                }
        }

        return items;
    }

    filterItems(query) {
        if (!query) {
            this.renderContent();
            return;
        }

        const searchQuery = query.toLowerCase();
        const container = document.getElementById('contentArea');

        let filteredItems = this.items.filter(item => {
            const titleMatch = item.title.toLowerCase().includes(searchQuery);
            const descMatch = item.description?.toLowerCase().includes(searchQuery);
            const sourceMatch = item.source.toLowerCase().includes(searchQuery);
            return titleMatch || descMatch || sourceMatch;
        });

        // Re-render with filtered items
        const viewClass = this.currentView === 'grid' ? 'items-grid' : 'items-list';
        container.className = viewClass;

        container.innerHTML = filteredItems.map(item => this.renderItem(item)).join('');

        // Re-attach listeners
        container.querySelectorAll('.item-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('.item-action-btn')) {
                    const itemId = card.dataset.id;
                    this.showItemDetail(itemId);
                }
            });
        });
    }

    // ===== ITEM ACTIONS =====
    showItemDetail(itemId) {
        const item = this.items.find(i => i.id === itemId);
        if (!item) return;

        this.markAsRead(itemId);

        const modal = document.getElementById('detailModal');
        const title = document.getElementById('detailTitle');
        const source = document.getElementById('detailSource');
        const date = document.getElementById('detailDate');
        const content = document.getElementById('detailContent');
        const link = document.getElementById('detailLink');

        if (title) title.textContent = item.title;
        if (source) {
            source.textContent = item.type === 'rss' ? 'RSS' : 'Gmail';
            source.className = `item-source ${item.type}`;
        }
        if (date) date.textContent = this.getTimeAgo(new Date(item.date));
        if (content) {
            content.innerHTML = item.content || item.description || '';
        }
        if (link) link.href = item.link;

        if (modal) modal.classList.add('active');
    }

    hideDetailModal() {
        const modal = document.getElementById('detailModal');
        if (modal) modal.classList.remove('active');
    }

    toggleStar(itemId) {
        if (this.starredItems.has(itemId)) {
            this.starredItems.delete(itemId);
        } else {
            this.starredItems.add(itemId);
        }

        this.saveSettings();
        this.render();
    }

    markAsRead(itemId) {
        this.readItems.add(itemId);
        this.saveSettings();
        this.updateCounts();

        // Update card UI
        const card = document.querySelector(`[data-id="${itemId}"]`);
        if (card) {
            card.classList.remove('unread');
        }
    }

    // ===== MODALS =====
    showAddFeedModal() {
        const modal = document.getElementById('addFeedModal');
        if (modal) modal.classList.add('active');
    }

    hideAddFeedModal() {
        const modal = document.getElementById('addFeedModal');
        if (modal) modal.classList.remove('active');
    }

    toggleSettings() {
        const panel = document.getElementById('settingsPanel');
        if (panel) panel.classList.toggle('active');
    }

    // ===== VIEW TOGGLE =====
    toggleView() {
        this.currentView = this.currentView === 'grid' ? 'list' : 'grid';

        const btn = document.getElementById('viewToggle');
        if (btn) {
            btn.innerHTML = this.currentView === 'grid'
                ? '<i class="fas fa-th-large"></i>'
                : '<i class="fas fa-list"></i>';
        }

        this.renderContent();
    }

    // ===== UTILITY FUNCTIONS =====
    stripHtml(html) {
        const div = document.createElement('div');
        div.innerHTML = html;
        return div.textContent || div.innerText || '';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getFavicon(url) {
        try {
            const domain = new URL(url).hostname;
            return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
        } catch {
            return 'https://www.google.com/s2/favicons?domain=example.com&sz=32';
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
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

    async clearAllData() {
        this.feeds = [];
        this.items = [];
        this.starredItems.clear();
        this.readItems.clear();
        this.isAuthenticated = false;

        await chrome.storage.local.clear();

        // Revoke Google token
        try {
            const token = await chrome.identity.getAuthToken({ interactive: false });
            if (token) {
                await chrome.identity.removeCachedAuthToken({ token });
            }
        } catch (error) {
            console.error('Error revoking token:', error);
        }

        location.reload();
    }
}

// ===== INITIALISATION =====
document.addEventListener('DOMContentLoaded', () => {
    window.unifiedInbox = new UnifiedInbox();
});