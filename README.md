# 📬 Unified Inbox - RSS & Gmail

Une extension Chrome moderne qui unifie vos flux RSS et emails Gmail dans une seule interface élégante.

## ✨ Fonctionnalités

### 🎨 Design Moderne
- **Interface unifiée** : Consultez RSS et Gmail au même endroit
- **Navigation latérale** : Style "rail" comme Gmail moderne
- **Thème clair/sombre** : Basculez selon vos préférences
- **Design responsive** : Fonctionne sur tous les écrans

### 📧 Gestion des Sources
- **Flux RSS** : Ajoutez vos flux préférés
- **Gmail** : Connectez votre compte Google
- **Filtres intelligents** : Tout, RSS, Gmail, Non lus, Favoris, Aujourd'hui
- **Recherche unifiée** : Cherchez dans toutes vos sources

### 🚀 Fonctionnalités Avancées
- **Synchronisation automatique** : Actualisation toutes les 15 minutes (configurable)
- **Système de favoris** : Marquez vos articles/emails importants
- **Marquer comme lu** : Suivez ce que vous avez déjà lu
- **Plusieurs vues** : Grille ou liste selon vos préférences
- **Popup rapide** : Accès rapide via l'icône de l'extension

## 🛠️ Installation

### 1. Cloner le projet

```bash
git clone https://github.com/votre-username/Chrome_RSSnoteMAIL.git
cd Chrome_RSSnoteMAIL
```

### 2. Configuration Gmail API

Pour utiliser la fonctionnalité Gmail, vous devez créer un projet Google Cloud :

1. Allez sur [Google Cloud Console](https://console.cloud.google.com/)
2. Créez un nouveau projet
3. Activez l'API Gmail
4. Créez des identifiants OAuth 2.0 :
   - Type d'application : **Application de bureau**
   - URI de redirection : `https://www.google.com/`

### 3. Mettre à jour le manifest.json

Remplacez `YOUR_CLIENT_ID_HERE` dans le fichier `manifest.json` par votre Client ID Google :

```json
{
  "oauth2": {
    "client_id": "VOTRE_CLIENT_ID_ICI.apps.googleusercontent.com",
    "scopes": [
      "https://www.googleapis.com/auth/gmail.readonly"
    ]
  }
}
```

### 4. Charger l'extension dans Chrome

1. Ouvrez Chrome et allez à `chrome://extensions/`
2. Activez le **Mode développeur** (en haut à droite)
3. Cliquez sur **Charger l'extension non empaquetée**
4. Sélectionnez le dossier du projet

## 📖 Utilisation

### Première utilisation

1. **Ajouter des flux RSS** :
   - Cliquez sur le bouton **+** dans la section "Flux RSS"
   - Entrez l'URL d'un flux RSS (ex: `https://example.com/feed`)
   - Cliquez sur "Ajouter"

2. **Connecter Gmail** :
   - Cliquez sur **"Connecter Gmail"** dans le footer
   - Autorisez l'extension à accéder à vos emails
   - Vos messages apparaîtront automatiquement

### Navigation

- **Sources** : Filtrez par type (Tout, RSS, Gmail)
- **Filtres** : Affichez les non lus, favoris, ou messages d'aujourd'hui
- **Flux individuels** : Cliquez sur un flux spécifique pour voir ses articles

### Actions rapides

- **⭐ Favori** : Cliquez sur l'étoile pour marquer comme favori
- **✓ Lu** : Les articles sont marqués comme lus automatiquement
- **🔗 Ouvrir** : Cliquez sur un article pour le lire dans un nouvel onglet
- **🔄 Actualiser** : Cliquez sur le bouton de rafraîchissement pour mettre à jour

### Raccourcis clavier

- **Ctrl/Cmd + F** : Recherche rapide
- **Ctrl/Cmd + R** : Actualiser tous les flux
- **Échap** : Fermer les modales

## 🎯 Exemples de flux RSS

Voici quelques flux populaires pour commencer :

| Source | URL |
|--------|-----|
| Le Monde | `http://www.lemonde.fr/rss/une.xml` |
| The Verge | `https://www.theverge.com/rss/index.xml` |
| Hacker News | `https://news.ycombinator.com/rss` |
| Design Milk | `https://design-milk.com/feed` |
| Awwwards | `https://www.awwwards.com/feed.xml` |

## 🔧 Personnalisation

### Thème

Le thème s'adapte automatiquement à vos préférences système, mais vous pouvez le forcer :

- **Mode clair** : Fond blanc, texte foncé
- **Mode sombre** : Fond bleu nuit, texte clair

### Densité des cartes

Choisissez entre :
- **Confortable** : Plus d'espace entre les cartes
- **Compacte** : Affichage plus dense

### Fréquence de synchronisation

Configurez l'actualisation automatique :
- 5 minutes
- 15 minutes (par défaut)
- 30 minutes
- 1 heure

## 📁 Structure du projet

```
Chrome_RSSnoteMAIL/
├── manifest.json          # Configuration de l'extension
├── background.js          # Service worker pour la synchronisation
├── index.html             # Page principale (remplace newtab)
├── styles.css             # Styles principaux
├── app.js                 # Logique de l'interface principale
├── popup.html             # Popup de l'extension
├── popup.css              # Styles du popup
├── popup.js               # Logique du popup
├── icons/                 # Icônes de l'extension
└── README.md              # Ce fichier
```

## 🐛 Dépannage

### Gmail ne se connecte pas

1. Vérifiez que vous avez bien configuré le Client ID dans `manifest.json`
2. Assurez-vous que l'API Gmail est activée dans Google Cloud Console
3. Essayez de révoquer l'accès et de vous reconnecter

### Les flux RSS ne s'affichent pas

1. Vérifiez que l'URL du flux est valide
2. Certains flux peuvent nécessiter une autorisation CORS
3. Essayez d'ajouter `https://api.rss2json.com/v1/api.json?rss_url=` devant l'URL

### L'extension est lente

1. Réduisez le nombre de flux RSS
2. Augmentez la fréquence de synchronisation
3. Utilisez le filtre "Aujourd'hui" pour réduire les données affichées

## 🔒 Confidentialité

- **Aucune donnée collectée** : Tout est stocké localement
- **Gmail** : L'extension ne lit que vos emails, rien d'autre
- **RSS** : Les flux sont récupérés directement depuis les sources
- **Stockage** : Vos données restent sur votre ordinateur

## 🚀 Technologies utilisées

- **Chrome Extension Manifest V3**
- **Vanilla JavaScript** (aucun framework)
- **Gmail API** pour les emails
- **Chrome Storage API** pour les données
- **Chrome Alarms API** pour la synchronisation
- **Font Awesome** pour les icônes
- **Google Fonts** (Inter)

## 📝 Notes de développement

### Chrome Extension

Cette extension utilise le **Manifest V3**, la dernière version de Chrome Extension API.

### Gmail API

L'extension utilise le flux OAuth 2.0 de Chrome pour s'authentifier auprès de Google.

### Performance

- Les articles sont mis en cache pour une réponse rapide
- La synchronisation se fait en arrière-plan
- L'interface utilise CSS Grid pour un rendu optimal

## 🤝 Contribution

Les contributions sont les bienvenues ! N'hésitez pas à :

1. Fork le projet
2. Créer une branche (`git checkout -b feature/AmazingFeature`)
3. Commit vos changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📄 Licence

Ce projet est sous licence MIT.

## 🎨 Crédits

- Design inspiré par Gmail et Google Material Design
- Icônes par Font Awesome
- Police : Inter par Riley Cranage

---

**Profitez de votre Unified Inbox ! 📬✨**

Pour toute question ou suggestion, n'hésitez pas à ouvrir une issue sur GitHub.