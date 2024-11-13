// Écouteur pour l'installation de l'extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension RSS installée');
});

// Fonction pour récupérer les flux RSS
async function fetchRSSFeed(url) {
  try {
    const response = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`);
    return await response.json();
  } catch (error) {
    console.error('Erreur lors de la récupération du flux RSS:', error);
    return null;
  }
}

// Écouteur pour les messages depuis le popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fetchRSS') {
    fetchRSSFeed(request.url)
      .then(data => sendResponse(data))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Indique que la réponse sera envoyée de manière asynchrone
  }
});
