class RSSReader {
    constructor() {
        console.log('Initializing RSSReader');
        this.feeds = [];
        this.articles = [];
        this.currentView = 'grid';
        this.currentFeed = 'all';
        this.fullscreenIndex = 0;
        this.init();
    }

    async init() {
        await this.loadFeeds();
        
        // Ajouter un flux RSS exemple si aucun flux n'existe
        if (this.feeds.length === 0) {
            this.feeds.push({ 
                url: 'https://www.lemonde.fr/rss/une.xml', 
                title: 'Le Monde - Une' 
            });
            await this.saveFeeds();
        }
        
        this.setupEventListeners();
        await this.fetchAllArticles();
        this.setupDrawer();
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

        // Bouton d'ajout de flux
        const addButton = document.querySelector('.add-feed');
        if (addButton) {
            addButton.addEventListener('click', () => {
                this.openAddFeedModal();
            });
        }

        // Drawer latéral
        const drawerToggle = document.querySelector('.drawer-toggle');
        const drawerClose = document.querySelector('.drawer-close');
        const drawerOverlay = document.querySelector('.drawer-overlay');
        
        if (drawerToggle) {
            drawerToggle.addEventListener('click', () => {
                document.querySelector('.drawer').classList.add('open');
                document.querySelector('.drawer-overlay').classList.add('open');
            });
        }
        
        if (drawerClose) {
            drawerClose.addEventListener('click', () => {
                document.querySelector('.drawer').classList.remove('open');
                document.querySelector('.drawer-overlay').classList.remove('open');
            });
        }
        
        if (drawerOverlay) {
            drawerOverlay.addEventListener('click', () => {
                document.querySelector('.drawer').classList.remove('open');
                document.querySelector('.drawer-overlay').classList.remove('open');
            });
        }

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

        // Navigation clavier pour le mode fullscreen
        document.addEventListener('keydown', (e) => {
            if (this.currentView === 'fullscreen') {
                if (e.key === 'ArrowRight' || e.key === ' ') {
                    e.preventDefault();
                    this.nextFullscreenArticle();
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    this.prevFullscreenArticle();
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    this.switchView('grid');
                }
            }
        });

        // Gestionnaire pour le champ de recherche
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterArticles(e.target.value);
            });
        }
    }

    setupDrawer() {
        const drawerContent = document.querySelector('.drawer-content');
        const feedsList = document.getElementById('drawer-feeds-list');
        const allItem = drawerContent.querySelector('.drawer-feed-item[data-feed="all"]');
        
        // Mettre à jour le compteur d'articles
        const allCount = document.getElementById('all-articles-count');
        if (allCount) {
            allCount.textContent = this.articles.length;
        }
        
        // Créer les items de flux dans le drawer
        feedsList.innerHTML = '';
        
        this.feeds.forEach(feed => {
            const feedArticles = this.articles.filter(a => a.feedTitle === feed.title);
            const item = document.createElement('div');
            item.className = `drawer-feed-item ${this.currentFeed === feed.url ? 'active' : ''}`;
            item.dataset.feed = feed.url;
            item.innerHTML = `
                <img src="${this.getFavicon(feed.url)}" class="drawer-feed-icon" alt="">
                <span class="drawer-feed-title">${feed.title}</span>
                <span class="drawer-feed-count">${feedArticles.length}</span>
            `;
            item.addEventListener('click', () => {
                this.switchFeed(feed.url);
                document.querySelector('.drawer').classList.remove('open');
                document.querySelector('.drawer-overlay').classList.remove('open');
            });
            feedsList.appendChild(item);
        });
        
        // Gestionnaire pour le bouton "Tous les flux"
        if (allItem) {
            allItem.className = `drawer-feed-item ${this.currentFeed === 'all' ? 'active' : ''}`;
            allItem.onclick = () => {
                this.switchFeed('all');
                document.querySelector('.drawer').classList.remove('open');
                document.querySelector('.drawer-overlay').classList.remove('open');
            };
        }
    }

    switchFeed(feedUrl) {
        this.currentFeed = feedUrl;
        this.setupDrawer();
        this.renderArticles();
    }

    async loadFeeds() {
        try {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                const data = await chrome.storage.local.get('feeds');
                this.feeds = data.feeds || [];
            } else {
                const data = localStorage.getItem('feeds');
                this.feeds = data ? JSON.parse(data) : [];
            }
            console.log('Feeds loaded:', this.feeds);
        } catch (error) {
            console.error('Error loading feeds:', error);
            this.feeds = [];
        }
    }

    async addFeed(url) {
        try {
            const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`);
            const data = await response.json();
            
            if (data.status !== 'ok') {
                throw new Error('URL invalide : ce n\'est pas un flux RSS valide');
            }

            const title = data.feed?.title || url;
            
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
        if (typeof chrome !== 'undefined' && chrome.storage) {
            await chrome.storage.local.set({ feeds: this.feeds });
        } else {
            localStorage.setItem('feeds', JSON.stringify(this.feeds));
        }
    }

    async fetchAllArticles() {
        this.articles = [];
        for (const feed of this.feeds) {
            try {
                const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`);
                const data = await response.json();
                
                if (data.status === 'ok') {
                    data.items.forEach(item => {
                        this.articles.push({
                            title: item.title || '',
                            description: item.description || '',
                            content: item.content || '',
                            link: item.link || '',
                            pubDate: item.pubDate || '',
                            feedTitle: feed.title,
                            feedUrl: feed.url,
                            thumbnail: item.thumbnail || item.enclosure?.link || this.extractImageFromDescription(item.description) || this.extractImageFromDescription(item.content)
                        });
                    });
                }
            } catch (error) {
                console.error(`Erreur lors de la récupération du flux ${feed.url}:`, error);
            }
        }
        
        this.articles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
        this.setupDrawer();
    }

    renderFullscreen() {
        const container = document.querySelector('.content-container');
        if (!container) return;

        let filteredArticles = this.articles;
        if (this.currentFeed !== 'all') {
            filteredArticles = this.articles.filter(article => {
                const feed = this.feeds.find(f => f.url === this.currentFeed);
                return feed && article.feedTitle === feed.title;
            });
        }

        if (filteredArticles.length === 0) {
            container.innerHTML = '<div style="color: white; text-align: center; padding-top: 40vh;">Aucun article à afficher</div>';
            return;
        }

        const article = filteredArticles[this.fullscreenIndex];
        const bgImage = article.thumbnail || 'https://via.placeholder.com/1920x1080/111/ffffff?text=No+Image';
        
        container.innerHTML = `
            <div class="fullscreen">
                <button class="fullscreen-close" title="Fermer">
                    <svg viewBox="0 0 24 24" width="22" height="22">
                        <path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                    </svg>
                </button>
                
                <button class="fullscreen-prev" title="Article précédent">
                    <svg viewBox="0 0 24 24" width="32" height="32">
                        <path fill="currentColor" d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/>
                    </svg>
                </button>
                
                <button class="fullscreen-next" title="Article suivant">
                    <svg viewBox="0 0 24 24" width="32" height="32">
                        <path fill="currentColor" d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
                    </svg>
                </button>
                
                <div id="np-stage">
                    <div id="np-bg" style="background-image: url('${bgImage}'); opacity: 0;"></div>
                    <div id="np-bottom">
                        <div id="np-meta">
                            ${article.feedTitle}   ·   ${this.getTimeAgo(new Date(article.pubDate))}
                        </div>
                        <h2 id="np-title">${article.title}</h2>
                        <div id="np-text">
                            <p>${this.stripHtml(article.description)}</p>
                        </div>
                        <a id="np-readmore" href="${article.link}" target="_blank" rel="noopener noreferrer">
                            Lire l'article complet &rarr;
                        </a>
                    </div>
                </div>
                
                <div class="fullscreen-counter">
                    ${this.fullscreenIndex + 1} / ${filteredArticles.length}
                </div>
            </div>
        `;

        // Fade in animation for background
        setTimeout(() => {
            const bg = container.querySelector('#np-bg');
            if (bg) bg.style.opacity = '1';
        }, 250);

        // Reset scroll to top
        const stage = container.querySelector('#np-stage');
        if (stage) stage.scrollTop = 0;

        container.querySelector('.fullscreen-prev').addEventListener('click', () => this.prevFullscreenArticle());
        container.querySelector('.fullscreen-next').addEventListener('click', () => this.nextFullscreenArticle());
        container.querySelector('.fullscreen-close').addEventListener('click', () => this.switchView('grid'));
    }

    nextFullscreenArticle() {
        let filteredArticles = this.articles;
        if (this.currentFeed !== 'all') {
            filteredArticles = this.articles.filter(article => {
                const feed = this.feeds.find(f => f.url === this.currentFeed);
                return feed && article.feedTitle === feed.title;
            });
        }
        
        this.fullscreenIndex = (this.fullscreenIndex + 1) % filteredArticles.length;
        this.renderFullscreen();
    }

    prevFullscreenArticle() {
        let filteredArticles = this.articles;
        if (this.currentFeed !== 'all') {
            filteredArticles = this.articles.filter(article => {
                const feed = this.feeds.find(f => f.url === this.currentFeed);
                return feed && article.feedTitle === feed.title;
            });
        }
        
        this.fullscreenIndex = (this.fullscreenIndex - 1 + filteredArticles.length) % filteredArticles.length;
        this.renderFullscreen();
    }

    stripHtml(html) {
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        return tmp.textContent || tmp.innerText || '';
    }

    extractImageFromDescription(description) {
        if (!description) return null;
        const imgMatch = description.match(/<img[^>]+src="([^">]+)"/);
        return imgMatch ? imgMatch[1] : null;
    }

    switchView(viewType) {
        document.querySelectorAll('.view-button').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-view="${viewType}"]`)?.classList.add('active');

        this.currentView = viewType;
        
        if (viewType === 'fullscreen') {
            this.fullscreenIndex = 0;
            this.renderFullscreen();
        } else {
            this.renderArticles();
        }
    }

    renderArticles(articles = this.articles) {
        const container = document.querySelector('.content-container');
        if (!container) return;

        // Filtrer par source si nécessaire
        let filteredArticles = articles;
        if (this.currentFeed !== 'all') {
            filteredArticles = articles.filter(article => {
                const feed = this.feeds.find(f => f.url === this.currentFeed);
                return feed && article.feedTitle === feed.title;
            });
        }

        container.className = `content-container ${this.currentView}`;
        container.innerHTML = filteredArticles.map(article => this.articleTemplate(article)).join('');
    }

    openAddFeedModal() {
        const url = prompt('Entrez l\'URL du flux RSS :');
        if (url && url.trim()) {
            this.addFeed(url.trim());
        }
    }

    renderFeedsList() {
        const feedsList = document.querySelector('.feeds-list');
        if (!feedsList) return;

        feedsList.innerHTML = this.feeds.map(feed => {
            const feedArticles = this.articles.filter(a => a.feedTitle === feed.title);
            return `
                <div class="feed-item">
                    <div class="feed-info">
                        <img src="${this.getFavicon(feed.url)}" class="feed-favicon" alt="">
                        <div class="feed-details">
                            <div class="feed-title">${feed.title}</div>
                            <div class="feed-url">${feed.url}</div>
                        </div>
                    </div>
                    <button class="delete-feed" data-url="${feed.url}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
        }).join('');

        // Ajouter les gestionnaires d'événements pour la suppression
        feedsList.querySelectorAll('.delete-feed').forEach(button => {
            button.addEventListener('click', async (e) => {
                const url = e.currentTarget.dataset.url;
                if (confirm('Voulez-vous vraiment supprimer ce flux ?')) {
                    this.feeds = this.feeds.filter(f => f.url !== url);
                    await this.saveFeeds();
                    await this.fetchAllArticles();
                    this.setupDrawer();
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