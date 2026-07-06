# Guide de Préparation et de Déploiement en Production 🇨🇮

Ce document détaille l'ensemble des étapes et des configurations nécessaires pour déployer le système de **Recensement Administratif à Vocation d'État Civil (RAVEC Côte d'Ivoire)** dans un environnement de production réel et sécurisé.

---

## 1. Optimisation des Performances Web

La version Web a été optimisée à travers des configurations avancées situées dans `vite.config.ts`, `Dockerfile`, et `nginx.conf` :

### A. Découpage du Code (Code-Splitting)
Pour éviter un fichier bundle JS initial volumineux, nous avons configuré le découpage de bundle dans `rollupOptions` au niveau de `vite.config.ts` :
- **vendor-react** : Contient `react` et `react-dom`.
- **vendor-motion** : Contient les utilitaires d'animation de `motion` (`motion/react`).
- **vendor-icons** : Isole la bibliothèque d'icônes `lucide-react`.
- **vendor-others** : Regroupe les autres utilitaires complémentaires.

### B. Compression Gzip et Décompression Serveur
Notre configuration `nginx.conf` intègre la compression Gzip dynamique pour les fichiers textes, CSS, XML, et JS. Cela permet de réduire la taille des fichiers transférés par le réseau jusqu'à **70%**, accélérant le chargement de l'application dans les zones de faible connectivité (très fréquent en dehors des grands centres urbains de Côte d'Ivoire).

### C. Gestion du Cache Statique
- Les assets compilés (`/assets/*`) possèdent un tag d'immuabilité et expirent au bout d'**un an** (`Cache-Control: public, max-age=31536000, immutable`).
- Le fichier `index.html` n'est jamais mis en cache (`Cache-Control: no-store`) pour garantir que les utilisateurs reçoivent toujours la version la plus récente du code lors d'une mise à jour de la plateforme.

---

## 2. Vérification et Audit de la Sécurité

Le système manipule des données démographiques et d'identification sensibles. La sécurité a été blindée sur trois couches stratégiques :

### A. Règles de Sécurité Firestore (`firestore.rules`)
Les règles Firestore ont été auditées et restructurées pour le **Portail Citoyen** en libre-service :
1. **Zéro Élévation de Privilèges** : Un citoyen anonyme peut créer un dossier mais uniquement avec le statut `'En attente'`. Il lui est impossible de soumettre un dossier marqué comme `'Validé'` ou `'Rejeté'`.
2. **Consultation Restreinte** : Les citoyens peuvent consulter un dossier existant uniquement si son statut actuel est `'En attente'` et qu'ils fournissent les identifiants d'enrôlement appropriés.
3. **Mise à Jour Sécurisée** : Les modifications autonomes par le citoyen sont autorisées uniquement si le dossier est toujours en statut `'En attente'`. Dès qu'un superviseur ou un agent valide ou gèle le dossier, toute modification publique est instantanément bloquée.
4. **Validation Administrative Strict** : Les agents du recensement créent les dossiers physiques, mais seuls les profils de niveau `Superviseur` ont l'autorisation d'approuver ou de valider administrativement une identité civile.

### B. chiffrement et Clés de Sécurité (Simulation & Réalité)
Le portail citoyen utilise un **Code PIN à 4 chiffres** comme clé d'autorisation asymétrique :
- **En Production** : Ne stockez jamais le code PIN en clair dans Firestore. Calculez un hash cryptographique à sens unique (ex: **SHA-256** salé ou **bcrypt**) côté serveur avant de stocker l'empreinte de sécurité.
- **Canal de Communication** : Forcez l'usage strict du protocole **HTTPS** avec **TLS 1.3** pour empêcher les interceptions d'identité au niveau du réseau (attaques Man-in-the-Middle).

### C. Index Firestore Obligatoires
Pour garantir des performances de requête élevées à l'échelle nationale (> 500 000 dossiers), configurez les index composites suivants dans la console Firebase ou via `firestore.indexes.json` :

```json
{
  "indexes": [
    {
      "collectionGroup": "citizens",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "region", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "reports",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "agentId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

---

## 3. Déploiement Étape par Étape

### Option A : Déploiement Firebase (Recommandé pour l'application Web)

Firebase Hosting offre un réseau CDN mondial ultra-rapide.

1. Installez l'outil global Firebase :
   ```bash
   npm install -g firebase-tools
   ```
2. Connectez-vous à votre compte Google Cloud/Firebase :
   ```bash
   firebase login
   ```
3. Initialisez les services requis :
   ```bash
   firebase init
   ```
   *Sélectionnez : `Hosting` et `Firestore`. Configurez le répertoire public sur `dist` et configurez l'application comme une Single Page Application (Rewrite all URLs to /index.html).*
4. Lancez le script de build et déploiement automatisé :
   ```bash
   chmod +x scripts/deploy-firebase.sh
   ./scripts/deploy-firebase.sh
   ```

### Option B : Déploiement Conteneurisé sur Google Cloud Run

Idéal pour intégrer l'application dans des infrastructures gouvernementales conteneurisées existantes (Docker, Kubernetes).

1. Assurez-vous d'avoir le kit SDK Google Cloud (`gcloud`) installé et configuré.
2. Exécutez le script de déploiement Cloud Run :
   ```bash
   chmod +x scripts/deploy-cloudrun.sh
   ./scripts/deploy-cloudrun.sh
   ```

Le script s'occupe de compiler l'image Docker multi-stage optimisée, de la pousser sur l'Artifact Registry et de configurer Cloud Run pour servir l'application sur le port sécurisé `3000`.

---

## 4. Maintenance et Monitoring en Production

- **Journaux d'Audit** : Toutes les écritures et modifications de données civiles doivent être enregistrées dans une collection séparée `audit_logs` pour des raisons de conformité légale et administrative.
- **Mode Hors-ligne (PWA)** : En production, configurez un Service Worker pour mettre en cache l'application afin qu'elle puisse se charger instantanément même en l'absence totale de réseau internet, permettant aux agents de recenser dans les villages reculés sans interruption.
