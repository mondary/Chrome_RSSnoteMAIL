# 📬 Unified Inbox - RSS & Gmail

![Project icon](icon.png)

[🇫🇷 FR](README.md) · [🇬🇧 EN](README_en.md)

> **Projet archivé** — développement arrêté en juin 2026 (dernière version : 2.0). Conservé pour référence, sans maintenance.

Extension Chrome (Manifest V3) qui unifie flux RSS et emails Gmail dans une seule interface, affichée à chaque nouvel onglet.

## ✨ Fonctionnalités

- **Nouvel onglet unifié** : la page principale remplace le nouvel onglet de Chrome (`chrome_url_overrides.newtab`)
- **Flux RSS** : ajout / suppression de flux, récupération directe via `fetch`
- **Gmail en lecture seule** : connexion OAuth 2.0 via `chrome.identity` (scope `gmail.readonly`)
- **Filtres** : Tout, RSS, Gmail, Non lus, Favoris, Aujourd'hui, ou par flux individuel
- **Recherche** : filtrage instantané sur titre, description et source
- **Favoris et lus** : étoile et suivi des articles déjà lus
- **Thème clair / sombre** et densité des cartes (confortable / compacte)
- **Rafraîchissement automatique** : alarmes `chrome.alarms`, 15 min par défaut (configurable)
- **Popup** : compteurs RSS / Gmail / non lus, actions rapides (ouvrir, actualiser, ajouter un flux)

## 🛠️ Installation

1. Cloner le dépôt :

```bash
git clone https://github.com/mondary/Chrome_RSSnoteMAIL.git
cd Chrome_RSSnoteMAIL
```

2. Configurer Gmail (optionnel, requis seulement pour la partie Gmail) :
   - Créer un projet sur [Google Cloud Console](https://console.cloud.google.com/)
   - Activer l'API Gmail
   - Créer des identifiants OAuth 2.0 (application de bureau, redirection `https://www.google.com/`)
3. Remplacer `YOUR_CLIENT_ID_HERE` dans `manifest.json` :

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

4. Charger l'extension dans Chrome :
   - `chrome://extensions/` → activer le **Mode développeur**
   - **Charger l'extension non empaquetée** → sélectionner le dossier du projet
   - Ouvrir un nouvel onglet

Aucun script de build : l'extension se charge telle quelle.

## 📁 Structure

```
Chrome_RSSnoteMAIL/
├── manifest.json     # Manifest V3, OAuth Gmail, newtab override
├── background.js     # Service worker : alarmes de rafraîchissement, synchronisation
├── index.html        # Page principale (nouvel onglet)
├── styles.css        # Styles principaux
├── app.js            # Logique de l'interface unifiée
├── popup.html / popup.css / popup.js  # Popup de l'extension
├── icons/            # Icônes 16 / 48 / 128
└── icon.png
```

## 🌿 Branches

| Branche | Contenu |
| --- | --- |
| `main` | Version canonique **2.0 — Unified Inbox** (RSS + Gmail) |
| `archive/fix-main-sync` | Tentative abandonnée de réorganisation de l'ancien lecteur RSS v3.1 (sans Gmail), conservée pour mémoire — non mergée |

## 🔒 Confidentialité

- Données stockées localement via `chrome.storage.local`
- Gmail : accès en lecture seule (`gmail.readonly`), aucune donnée collectée
- RSS : récupérés directement depuis leurs sources

## 🚀 Technologies

- Chrome Extension Manifest V3
- Vanilla JavaScript (aucun framework)
- Gmail API (OAuth 2.0), Chrome Storage / Alarms / Identity APIs
- Font Awesome, Google Fonts (Inter)
