class RSSReader {
    constructor() {
        console.log('Initializing RSSReader');
        this.feeds = [];
        this.articles = [];
        this.currentView = 'grid';
        this.init();
    }

    async init() {
        await this.loadFeeds();
        this.setupEventListeners();
        await this.fetchAllArticles();
        this.renderArticles();
    }

    setupEventListeners() {
        // Boutons de vue
        document.querySelectorAll('.view-button').forEach(button => {
            button.addEventListener('click', (e) => {
                const viewType = e.currentTarget.dataset.view;
                this.switchView(viewType);
            });
        });

        // Bouton d'ouverture du panneau
        const manageButton = document.querySelector('.manage-feeds');
        if (manageButton) {
            manageButton.addEventListener('click', () => {
                document.querySelector('.side-panel').classList.add('open');
                this.renderFeedsList();
            });
        }

        // Bouton de fermeture du panneau
        const closeButton = document.querySelector('.close-panel');
        if (closeButton) {
            closeButton.addEventListener('click', () => {
                document.querySelector('.side-panel').classList.remove('open');
            });
        }

        // Formulaire d'ajout de flux
        const addFeedForm = document.querySelector('.add-feed-form');
        if (addFeedForm) {
            addFeedForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const input = e.target.querySelector('.add-feed-input');
                const url = input.value.trim();
                
                if (url) {
                    try {
                        await this.addFeed(url);
                        input.value = '';
                    } catch (error) {
                        alert('Erreur : ' + error.message);
                    }
                }
            });
        }

        // Gestionnaire pour le champ de recherche
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterArticles(e.target.value);
            });
        }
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

    async addFeed(url) {
        try {
            const response = await fetch(url);
            const text = await response.text();
            const parser = new DOMParser();
            const xml = parser.parseFromString(text, 'text/xml');
            
            if (!xml.querySelector('rss')) {
                throw new Error('URL invalide : ce n\'est pas un flux RSS valide');
            }

            const title = xml.querySelector('channel > title')?.textContent || url;
            
            this.feeds.push({ url, title });
            await this.saveFeeds();
            await this.fetchAllArticles();
            this.renderArticles();
            this.renderFeedsList();
            
            return true;
        } catch (error) {
            throw new Error('Impossible de charger le flux RSS');
        }
    }

    async saveFeeds() {
        await chrome.storage.local.set({ feeds: this.feeds });
    }

    async fetchAllArticles() {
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
        
        this.articles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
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

    switchView(viewType) {
        document.querySelectorAll('.view-button').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-view="${viewType}"]`)?.classList.add('active');

        this.currentView = viewType;
        this.renderArticles();
    }

    renderArticles() {
        const container = document.querySelector('.content-container');
        if (!container) return;

        container.className = `content-container ${this.currentView}`;
        container.innerHTML = this.articles.map(article => this.articleTemplate(article)).join('');

        // Ajoutez un gestionnaire d'événements pour chaque article
        container.querySelectorAll('.article-card').forEach(card => {
            card.addEventListener('click', () => {
                this.openPreviewModal(card);
            });
        });
    }

    openPreviewModal(card) {
        const title = card.querySelector('.article-title').innerText;
        const description = card.querySelector('.article-description').innerText;
        const link = card.querySelector('a').href;

        document.querySelector('.preview-title').innerText = title;
        document.querySelector('.preview-description').innerText = description;
        document.querySelector('.preview-link').href = link;

        document.querySelector('.preview-modal').style.display = 'flex';
    }

    // Gestionnaire pour fermer le popup
    document.querySelector('.close-preview-modal').addEventListener('click', () => {
        document.querySelector('.preview-modal').style.display = 'none';
    });

    renderFeedsList() {
        const feedsList = document.querySelector('.feeds-list');
        if (!feedsList) return;

        feedsList.innerHTML = this.feeds.map(feed => `
            <div class="feed-item">
                <div class="feed-info">
                    <img src="${this.getFavicon(feed.url)}" class="feed-favicon" alt="">
                    <span class="feed-title">${feed.title}</span>
                </div>
                <button class="delete-feed" data-url="${feed.url}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');

        // Ajouter les gestionnaires d'événements pour la suppression
        feedsList.querySelectorAll('.delete-feed').forEach(button => {
            button.addEventListener('click', async (e) => {
                const url = e.currentTarget.dataset.url;
                if (confirm('Voulez-vous vraiment supprimer ce flux ?')) {
                    this.feeds = this.feeds.filter(f => f.url !== url);
                    await this.saveFeeds();
                    await this.fetchAllArticles();
                    this.renderArticles();
                    this.renderFeedsList();
                }
            });
        });
    }

    getFavicon(url) {
        try {
            const domain = new URL(url).hostname;
            return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
        } catch {
            return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23DDD" width="100" height="100"/></svg>';
        }
    }

    articleTemplate(article) {
        return `
            <article class="article-card">
                <div class="article-header">
                    <img src="${this.getFavicon(article.link)}" class="feed-icon" alt="">
                    <span class="feed-name">${article.feedTitle}</span>
                    <span class="article-date">${this.getTimeAgo(new Date(article.pubDate))}</span>
                </div>
                <div class="article-image">
                    ${article.thumbnail ? `<img src="${article.thumbnail}" alt="${article.title}">` : ''}
                </div>
                <h2 class="article-title">
                    <a href="${article.link}" target="_blank">${article.title}</a>
                </h2>
            </article>
        `;
    }

    getTimeAgo(date) {
        const now = new Date();
        const diffMinutes = Math.floor((now - date) / (1000 * 60));
        
        if (diffMinutes < 60) return `${diffMinutes}m`;
        if (diffMinutes < 1440) return `${Math.floor(diffMinutes/60)}h`;
        return `${Math.floor(diffMinutes/1440)}j`;
    }

    filterArticles(query) {
        const filteredArticles = this.articles.filter(article => {
            const titleMatch = article.title.toLowerCase().includes(query.toLowerCase());
            const descriptionMatch = article.description.toLowerCase().includes(query.toLowerCase());
            return titleMatch || descriptionMatch; // Filtre par titre ou description
        });

        this.renderArticles(filteredArticles); // Rendre les articles filtrés
    }
}

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    window.rssReader = new RSSReader();
});