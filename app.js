class RSSReader {
    constructor() {
        console.log('RSSReader initialized');
        this.feeds = [];
        this.articles = [];
        this.currentView = 'grid';
        this.init();
    }

    async init() {
        console.log('Initializing RSSReader');
        await this.loadFeeds();
        console.log('Feeds loaded:', this.feeds);
        this.setupEventListeners();
        await this.fetchAllArticles();
        this.renderArticles();
    }

    async fetchAllArticles() {
        console.log('Fetching all articles');
        this.articles = [];
        for (const feed of this.feeds) {
            try {
                const response = await fetch(feed.url);
                const text = await response.text();
                const parser = new DOMParser();
                const xml = parser.parseFromString(text, 'text/xml');
                const items = xml.querySelectorAll('item');
                
                items.forEach(item => {
                    this.articles.push({
                        title: item.querySelector('title')?.textContent || '',
                        description: item.querySelector('description')?.textContent || '',
                        link: item.querySelector('link')?.textContent || '',
                        pubDate: item.querySelector('pubDate')?.textContent || '',
                        feedTitle: feed.title,
                        thumbnail: this.extractThumbnail(item)
                    });
                });
            } catch (error) {
                console.error(`Erreur lors de la récupération du flux ${feed.url}:`, error);
            }
        }
        
        // Trier les articles par date
        this.articles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
        console.log('Articles fetched:', this.articles.length);
    }

    setupFeedActions() {
        console.log('Setting up feed actions');
        // Éditer un flux
        document.querySelectorAll('.feed-action-button.edit').forEach(button => {
            button.addEventListener('click', (e) => {
                const feedItem = e.target.closest('.feed-item');
                const url = feedItem.dataset.url;
                const feed = this.feeds.find(f => f.url === url);
                this.showEditModal(feed);
            });
        });

        // Supprimer un flux
        document.querySelectorAll('.feed-action-button.delete').forEach(button => {
            button.addEventListener('click', async (e) => {
                const feedItem = e.target.closest('.feed-item');
                const url = feedItem.dataset.url;
                
                if (confirm('Voulez-vous vraiment supprimer ce flux ?')) {
                    await this.deleteFeed(url);
                    this.renderFeedsList();
                }
            });
        });
    }

    extractThumbnail(item) {
        // Essayer de trouver une image dans l'enclosure
        const enclosure = item.querySelector('enclosure[type^="image"]');
        if (enclosure?.getAttribute('url')) {
            return enclosure.getAttribute('url');
        }

        // Essayer de trouver une image dans la description
        const description = item.querySelector('description')?.textContent || '';
        const imgMatch = description.match(/<img[^>]+src="([^">]+)"/);
        return imgMatch ? imgMatch[1] : null;
    }

    renderArticles() {
        console.log('Rendering articles');
        const container = document.querySelector('.content-container');
        if (!container) return;

        container.innerHTML = `
            <div class="${this.currentView}-view">
                ${this.articles.map(article => this.articleTemplate(article)).join('')}
            </div>
        `;
    }

    articleTemplate(article) {
        return `
            <div class="article-card">
                <div class="article-header">
                    <img src="${this.getFavicon(article.feedTitle)}" class="source-icon" alt="">
                    <span class="article-source">${article.feedTitle}</span>
                </div>
                ${article.thumbnail ? `
                    <div class="article-image">
                        <img src="${article.thumbnail}" alt="${article.title}">
                    </div>
                ` : ''}
                <div class="article-content">
                    <h2 class="article-title">
                        <a href="${article.link}" target="_blank">${article.title}</a>
                    </h2>
                    <p class="article-description">${article.description?.substring(0, 150)}...</p>
                </div>
                <div class="article-footer">
                    <span class="article-time">${this.getTimeAgo(new Date(article.pubDate))}</span>
                </div>
            </div>
        `;
    }

    getTimeAgo(date) {
        const now = new Date();
        const diffMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffMinutes < 60) return `${diffMinutes}m`;
        if (diffMinutes < 1440) return `${Math.floor(diffMinutes/60)}h`;
        return `${Math.floor(diffMinutes/1440)}j`;
    }

    async deleteFeed(url) {
        try {
            this.feeds = this.feeds.filter(f => f.url !== url);
            await this.saveFeeds();
            await this.fetchAllArticles();
            this.renderArticles();
            return true;
        } catch (error) {
            console.error('Erreur lors de la suppression du flux :', error);
            throw new Error('Impossible de supprimer le flux');
        }
    }

    setupEventListeners() {
        console.log('Setting up event listeners');
        
        // Gestionnaire du bouton de gestion des flux
        const manageButton = document.querySelector('.manage-feeds');
        if (manageButton) {
            console.log('Manage feeds button found');
            manageButton.addEventListener('click', () => {
                console.log('Manage feeds clicked');
                this.toggleSidePanel();
            });
        }

        // Gestionnaire des boutons de vue
        const viewButtons = document.querySelectorAll('.view-button');
        console.log('View buttons found:', viewButtons.length);
        
        viewButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                console.log('View button clicked:', e.currentTarget.dataset.view);
                this.switchView(e.currentTarget.dataset.view);
            });
        });

        // Gestionnaire de recherche
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            console.log('Search input found');
            searchInput.addEventListener('input', (e) => {
                console.log('Search input changed:', e.target.value);
                this.filterArticles(e.target.value);
            });
        }
    }

    toggleSidePanel() {
        console.log('Toggling side panel');
        const panel = document.querySelector('.side-panel');
        if (panel) {
            panel.classList.toggle('open');
            if (panel.classList.contains('open')) {
                this.renderFeedsList();
            }
        }
    }

    switchView(viewType) {
        console.log('Switching to view:', viewType);
        // Mettre à jour les boutons
        document.querySelectorAll('.view-button').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-view="${viewType}"]`)?.classList.add('active');

        // Mettre à jour la vue
        this.currentView = viewType;
        this.renderArticles();
    }

    async loadFeeds() {
        try {
            const data = await chrome.storage.local.get('feeds');
            this.feeds = data.feeds || [];
            console.log('Feeds loaded:', this.feeds);
        } catch (error) {
            console.error('Error loading feeds:', error);
            this.feeds = [];
        }
    }

    renderFeedsList() {
        console.log('Rendering feeds list');
        const feedsList = document.querySelector('.feeds-list');
        if (!feedsList) return;

        feedsList.innerHTML = this.feeds.map(feed => `
            <div class="feed-item" data-url="${feed.url}">
                <div class="feed-info">
                    <img src="${this.getFavicon(feed.url)}" class="feed-favicon" alt="">
                    <div class="feed-details">
                        <div class="feed-title">${feed.title}</div>
                        <div class="feed-url">${feed.url}</div>
                    </div>
                </div>
                <div class="feed-actions">
                    <button class="feed-action-button edit" title="Modifier">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="feed-action-button delete" title="Supprimer">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        this.setupFeedActions();
    }

    async saveFeeds() {
        try {
            await chrome.storage.local.set({ feeds: this.feeds });
        } catch (error) {
            console.error('Erreur lors de la sauvegarde des flux :', error);
            throw new Error('Impossible de sauvegarder les modifications');
        }
    }

    async addFeed(url, title = '') {
        try {
            const response = await fetch(url);
            const text = await response.text();
            const parser = new DOMParser();
            const xml = parser.parseFromString(text, 'text/xml');
            
            if (!xml.querySelector('rss')) {
                throw new Error('URL invalide : ce n\'est pas un flux RSS valide');
            }

            const feedTitle = title || xml.querySelector('channel > title')?.textContent || 'Flux sans titre';
            
            this.feeds.push({ 
                url, 
                title: feedTitle,
                favicon: this.getFavicon(url)
            });

            await this.saveFeeds();
            await this.fetchAllArticles();
            this.renderArticles();
            
            return true;
        } catch (error) {
            console.error('Erreur lors de l\'ajout du flux :', error);
            throw new Error('Impossible de charger le flux RSS');
        }
    }

    async updateFeed(oldUrl, newTitle, newUrl) {
        try {
            // Valider le nouveau flux si l'URL a changé
            if (oldUrl !== newUrl) {
                await this.validateFeed(newUrl);
            }

            // Mettre à jour le flux
            const index = this.feeds.findIndex(f => f.url === oldUrl);
            if (index !== -1) {
                this.feeds[index] = {
                    url: newUrl,
                    title: newTitle,
                    favicon: this.getFavicon(newUrl)
                };

                await this.saveFeeds();
                await this.fetchAllArticles();
                this.renderArticles();
                return true;
            }
            throw new Error('Flux non trouvé');
        } catch (error) {
            console.error('Erreur lors de la mise à jour du flux :', error);
            throw error;
        }
    }

    async deleteFeed(url) {
        try {
            this.feeds = this.feeds.filter(f => f.url !== url);
            await this.saveFeeds();
            await this.fetchAllArticles();
            this.renderArticles();
            return true;
        } catch (error) {
            console.error('Erreur lors de la suppression du flux :', error);
            throw new Error('Impossible de supprimer le flux');
        }
    }

    getFavicon(url) {
        try {
            const domain = new URL(url).hostname;
            return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
        } catch {
            return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23DDD" width="100" height="100"/></svg>';
        }
    }

    showEditModal(feed) {
        const modal = document.createElement('div');
        modal.className = 'edit-feed-modal';
        modal.innerHTML = `
            <div class="edit-feed-content">
                <div class="edit-feed-header">
                    <h3>Modifier le flux RSS</h3>
                    <button class="close-edit-modal">&times;</button>
                </div>
                <form class="edit-feed-form">
                    <div class="form-group">
                        <label for="editFeedTitle">Titre</label>
                        <input type="text" id="editFeedTitle" value="${feed.title}" required>
                    </div>
                    <div class="form-group">
                        <label for="editFeedUrl">URL</label>
                        <input type="url" id="editFeedUrl" value="${feed.url}" required>
                    </div>
                    <div class="edit-feed-actions">
                        <button type="button" class="cancel-edit">Annuler</button>
                        <button type="submit" class="save-edit">Enregistrer</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        const form = modal.querySelector('.edit-feed-form');
        const closeBtn = modal.querySelector('.close-edit-modal');
        const cancelBtn = modal.querySelector('.cancel-edit');

        const closeModal = () => modal.remove();

        closeBtn.addEventListener('click', closeModal);
        cancelBtn.addEventListener('click', closeModal);

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newTitle = document.getElementById('editFeedTitle').value;
            const newUrl = document.getElementById('editFeedUrl').value;

            try {
                await this.updateFeed(feed.url, newTitle, newUrl);
                closeModal();
            } catch (error) {
                alert('Erreur lors de la modification du flux : ' + error.message);
            }
        });
    }
}

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing app');
    window.rssReader = new RSSReader();
});