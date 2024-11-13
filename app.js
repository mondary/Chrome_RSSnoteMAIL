class RSSReader {
    constructor() {
        this.feeds = [];
        this.currentFeed = null;
        this.init();
    }

    async init() {
        await this.loadFeeds();
        this.setupEventListeners();
        this.renderFeeds();
        this.renderArticles();
    }

    async loadFeeds() {
        const saved = await chrome.storage.local.get('feeds');
        this.feeds = saved.feeds || [
            {
                title: "The Economist: Science",
                url: "https://www.economist.com/science-and-technology/rss.xml",
                icon: "🔬"
            }
        ];
    }

    async addFeed(url) {
        try {
            const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`;
            const response = await fetch(proxyUrl);
            const data = await response.json();

            if (data.status === 'ok') {
                const newFeed = {
                    title: data.feed.title,
                    url: url,
                    icon: "📰",
                    items: data.items
                };

                this.feeds.push(newFeed);
                await chrome.storage.local.set({ feeds: this.feeds });
                this.renderFeeds();
                this.renderArticles();
                return true;
            } else {
                alert('Flux RSS invalide ou inaccessible');
                return false;
            }
        } catch (error) {
            console.error('Erreur lors de l\'ajout du flux:', error);
            alert('Erreur lors de l\'ajout du flux RSS');
            return false;
        }
    }

    setupEventListeners() {
        document.getElementById('addFeedBtn').addEventListener('click', () => {
            this.showAddFeedDialog();
        });

        const searchInput = document.querySelector('.search-bar input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterArticles(e.target.value);
            });
        }
    }

    async renderArticles() {
        const container = document.getElementById('articlesContainer');
        container.innerHTML = '';

        for (const feed of this.feeds) {
            if (this.currentFeed && this.currentFeed !== feed.url) {
                continue;
            }

            try {
                const articles = await this.fetchArticles(feed.url);
                articles.forEach(article => {
                    const articleElement = this.createArticleElement(article, feed.title);
                    container.appendChild(articleElement);
                });
            } catch (error) {
                console.error(`Erreur lors du chargement des articles pour ${feed.url}:`, error);
            }
        }
    }

    createArticleElement(article, feedTitle) {
        const div = document.createElement('div');
        div.className = 'article-card';
        
        div.innerHTML = `
            ${article.thumbnail ? `<img src="${article.thumbnail}" alt="${article.title}">` : ''}
            <div class="article-content">
                <div class="article-source">${feedTitle}</div>
                <h3>${article.title}</h3>
                <p>${article.description?.substring(0, 150)}...</p>
                <div class="article-meta">
                    <span>${new Date(article.pubDate).toLocaleDateString()}</span>
                    <a href="${article.link}" target="_blank">Lire plus</a>
                </div>
            </div>
        `;
        return div;
    }

    renderFeeds() {
        const feedsList = document.getElementById('feedsList');
        
        feedsList.innerHTML = `
            <div class="feed-item ${!this.currentFeed ? 'active' : ''}" data-feed="all">
                <span class="feed-icon">📰</span>
                <span class="feed-title">Tous mes feeds</span>
            </div>
            ${this.feeds.map(feed => `
                <div class="feed-item ${this.currentFeed === feed.url ? 'active' : ''}" data-feed="${feed.url}">
                    <span class="feed-icon">${feed.icon}</span>
                    <span class="feed-title">${feed.title}</span>
                    <button class="delete-feed" data-url="${feed.url}">×</button>
                </div>
            `).join('')}
        `;

        document.querySelectorAll('.feed-item').forEach(item => {
            item.addEventListener('click', () => {
                const feedUrl = item.dataset.feed;
                this.selectFeed(feedUrl);
            });
        });

        document.querySelectorAll('.delete-feed').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteFeed(button.dataset.url);
            });
        });
    }

    async deleteFeed(url) {
        if (confirm('Voulez-vous vraiment supprimer ce flux ?')) {
            this.feeds = this.feeds.filter(feed => feed.url !== url);
            await chrome.storage.local.set({ feeds: this.feeds });
            this.renderFeeds();
            this.renderArticles();
        }
    }

    filterArticles(searchTerm) {
        const articles = document.querySelectorAll('.article-card');
        searchTerm = searchTerm.toLowerCase();

        articles.forEach(article => {
            const title = article.querySelector('h3').textContent.toLowerCase();
            const description = article.querySelector('p').textContent.toLowerCase();
            
            if (title.includes(searchTerm) || description.includes(searchTerm)) {
                article.style.display = '';
            } else {
                article.style.display = 'none';
            }
        });
    }

    showAddFeedDialog() {
        const url = prompt('Entrez l\'URL du flux RSS:');
        if (url) {
            this.addFeed(url);
        }
    }

    async fetchArticles(feedUrl) {
        try {
            const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}`);
            const data = await response.json();
            return data.items || [];
        } catch (error) {
            console.error('Erreur lors de la récupération des articles:', error);
            return [];
        }
    }

    selectFeed(feedUrl) {
        if (feedUrl === 'all' || feedUrl === this.currentFeed) {
            this.currentFeed = null;
        } else {
            this.currentFeed = feedUrl;
        }

        document.querySelectorAll('.feed-item').forEach(item => {
            item.classList.toggle('active', 
                (feedUrl === 'all' && !this.currentFeed) || 
                (item.dataset.feed === this.currentFeed));
        });

        this.renderArticles();
    }
}

// Initialiser l'application
document.addEventListener('DOMContentLoaded', () => {
    new RSSReader();
}); 