# Guide d'Installation et Déploiement

## Web
L'application est configurée pour Firebase Hosting.
Commande : `npm run build && npx firebase-tools deploy --only hosting`

## Android
Généré via Capacitor :
1. `npm run build`
2. `npx cap sync android`
3. Ouvrir dans Android Studio pour générer l'APK / App Bundle (.aab)
