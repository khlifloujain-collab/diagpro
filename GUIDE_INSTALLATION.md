# DiagPro - Guide d'installation et d'utilisation

Plateforme web de maintenance biomédicale hospitalière : fiches équipements, diagnostic guidé,
documentation, formation, simulateur, QCM, historique et administration.

## 1. Prérequis

| Outil | Version | Vérification |
|---|---|---|
| Node.js | 18 ou plus (20 LTS conseillé) | `node -v` |
| npm | 9 ou plus (fourni avec Node) | `npm -v` |
| Git | toute version récente | `git --version` |
| Navigateur | Chrome, Edge ou Firefox récent | - |

Une connexion Internet est nécessaire une seule fois, pour télécharger les dépendances (`npm install`).
Le site doit être ouvert via `localhost` ou HTTPS (le hachage des mots de passe utilise l'API Web Crypto).

## 2. Installation

```bash
# 1. Décompresser l'archive DiagPro-App.zip, puis entrer dans le dossier
cd DiagPro-App

# 2. Installer les dépendances
npm install
```

## 3. Configuration

Aucune configuration n'est obligatoire. Le fichier `.env.example` est fourni pour un futur
branchement sur un vrai backend :

```bash
cp .env.example .env     # facultatif
```

Le "serveur" de cette version est simulé dans le navigateur (`src/lib/remote.js`) : les données
de démonstration sont créées automatiquement au premier lancement.

## 4. Lancement

**Mode développement** (rechargement automatique) :

```bash
npm run dev
```
Ouvrir ensuite http://localhost:5173

**Mode production et test hors connexion** (installation PWA + service worker) :

```bash
npm run build
npm run preview
```
Ouvrir http://localhost:4173 (le service worker n'est actif qu'en production).

## 5. Utilisation

### Comptes
- Administrateur de démonstration : `admin@diagpro.local` / `Admin123!`
- Tout autre compte est créé depuis l'onglet « Créer un compte » (rôle utilisateur ;
  mot de passe de 8 caractères minimum avec une lettre et un chiffre).

### Parcours conseillé pour la démonstration
1. **Tableau de bord** : indicateurs, répartition par famille, points de vigilance.
2. **Équipements & fiches** : filtres, fiche détaillée à onglets, bouton « Lancer un diagnostic ».
3. **Diagnostic & symptômes** : Équipement, Symptôme, Questions, Conclusion. Niveau de confiance affiché,
   case de confirmation, enregistrement (référence `DIAG-...`) puis export PDF.
4. **Formation** : lire un module, marquer les sections comme vues (progression enregistrée).
5. **Simulateur** et **QCM et examens** : notation, correction commentée, score conservé.
6. **Historique** : diagnostics et évaluations, réédition du PDF.
7. **Administration** (compte admin) : créer équipements, composants, symptômes, questions, formations,
   scénarios ; **éditeur d'arbres** visuel ; validation des fiches (brouillon, à valider, validée).

### Tester le mode hors connexion
1. Se connecter en ligne (préchargement automatique des données).
2. Dans les outils de développement du navigateur : onglet Réseau, choisir « Hors connexion ».
3. Enregistrer un diagnostic : le bandeau indique « Mode hors connexion » et « 1 opération en attente ».
4. Repasser en ligne : la file est envoyée automatiquement ; le succès n'est annoncé qu'après
   confirmation du serveur. En cas d'échec ou de conflit, le détail apparaît dans le bandeau
   (réessayer, appliquer ma version, abandonner).

## 6. Structure du projet

```
DiagPro-App/
├── index.html                 Point d'entrée HTML
├── package.json               Dépendances et scripts
├── vite.config.js             Configuration Vite
├── tailwind.config.js         Jetons de design (couleurs, polices, ombres)
├── public/                    manifest.webmanifest, sw.js (hors ligne), icon.svg
└── src/
    ├── main.jsx               Démarrage, thème, service worker
    ├── App.jsx                Routes, préchargement, accès admin
    ├── index.css              Variables de thème clair / sombre, grain de papier
    ├── components/            ui.jsx, Layout.jsx, AdminCrud.jsx, TreeEditor.jsx
    ├── pages/                 Une page par rubrique (Dashboard, Equipements, Diagnostic...)
    └── lib/
        ├── remote.js          Serveur simulé : SEUL fichier à remplacer pour un vrai backend
        ├── db.js              CRUD, cache local, file hors connexion, synchronisation
        ├── auth.jsx           Comptes, rôles, hachage des mots de passe
        ├── validate.js        Validation et nettoyage des entrées
        ├── adminConfig.js     Formulaires d'administration pilotés par la configuration
        ├── seed.js            Données de démonstration (toutes marquées « Démonstration »)
        ├── pdf.js             Export PDF (jsPDF)
        └── labels.js, hooks.js
```

## 7. Travail en équipe avec Git

```bash
git init
git add .
git commit -m "Version initiale de DiagPro"
git branch -M main
git remote add origin <URL-du-depot>
git push -u origin main
# Une branche par fonctionnalité :
git checkout -b feature/nom-de-la-fonction
```
Le fichier `.gitignore` exclut `node_modules`, `dist` et `.env`.

## 8. Sécurité (règles appliquées)

- Validation des entrées côté client (`validate.js`) et suppression des chevrons `< >`.
- React échappe l'affichage ; aucun `dangerouslySetInnerHTML` n'est utilisé.
- Mots de passe hachés (SHA-256 salé), jamais stockés en clair.
- Accès : contenu de référence en lecture pour tous, écriture réservée aux admins ;
  sessions, progressions et résultats visibles uniquement par leur auteur et les admins.
- Données locales effacées à la déconnexion et au changement d'utilisateur.
- Règles métier : une cause n'est jamais présentée comme certaine (confiance plafonnée à 90 %),
  aucune pièce déclarée défectueuse sur hypothèse, exemples pédagogiques signalés « Démonstration ».

## 9. Limites de cette version (à mentionner à l'oral)

- Le serveur est **simulé** dans le navigateur (localStorage) : les données ne sont pas partagées
  entre appareils. Pour un usage réel, remplacer `src/lib/remote.js` par des appels à un backend
  (Base44, Supabase, API REST...) en conservant les mêmes fonctions `list`, `create`, `update`, `remove`.
- La connexion Google n'est pas incluse (elle nécessite un vrai backend OAuth).
- Le hachage côté client ne remplace pas une authentification serveur en production.
- Les fichiers de documentation joints sont limités à 800 Ko (stockés dans le navigateur).
- Les données de démonstration sont des exemples pédagogiques, pas des pannes documentées.

## 10. Dépannage

| Problème | Solution |
|---|---|
| `npm install` échoue | Vérifier la version de Node (`node -v`) et la connexion Internet |
| Page blanche | Ouvrir la console du navigateur (F12) ; supprimer les données du site puis recharger |
| « Données non préchargées » | Ouvrir l'application une première fois en ligne |
| Connexion impossible | Utiliser `localhost` ou HTTPS ; vérifier la majuscule de `Admin123!` |
| Repartir de zéro | Outils de développement, onglet Application, « Effacer les données du site » |
