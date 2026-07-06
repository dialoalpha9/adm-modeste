# Guide de Compilation et de Génération de l'APK Android 📱🇬🇳

Ce document détaille la procédure pas à pas pour transformer l'application de Recensement National Web en une **application native Android (fichier APK)** prête à être installée sur les terminaux mobiles des agents recenseurs sur le terrain.

Nous utilisons **Capacitor** d'Ionic, la solution moderne, performante et recommandée pour packager des applications Web réactives (React + Vite) en applications natives haute performance.

---

## 1. Prérequis Système

Pour compiler l'APK Android localement, vous devez disposer des outils suivants installés sur votre ordinateur de développement :

1. **Node.js** (version 18 ou supérieure)
2. **Java Development Kit (JDK)** version 17 (obligatoire pour Android Gradle Tooling)
3. **Android Studio** (avec SDK Android 13+ / API 33+)
4. **Android SDK Command-line Tools** (installés via le SDK Manager d'Android Studio pour accéder à `zipalign` et `apksigner`)

---

## 2. Processus de Compilation Rapide (Automatisé)

Nous avons préparé un script bash complet qui gère le nettoyage, la compilation Web optimisée, et la synchronisation avec la couche native Android.

Exécutez simplement la commande suivante dans votre terminal :

```bash
# Rendre le script exécutable
chmod +x scripts/build-android.sh

# Lancer la build
./scripts/build-android.sh
```

---

## 3. Détails des Étapes Manuelles (Pas à Pas)

Si vous préférez exécuter les commandes individuellement ou si vous devez configurer le projet pour la première fois sur une nouvelle machine :

### Étape 3.1 : Compiler l'Application React
Générez les fichiers HTML/JS/CSS statiques hautement compressés dans le dossier `dist/` :
```bash
npm run build
```

### Étape 3.2 : Ajouter la Plateforme Android (Une seule fois)
Si le dossier `android/` n'existe pas encore dans le projet :
```bash
npx cap add android
```

### Étape 3.3 : Synchroniser les Fichiers Web
Copiez les fichiers compilés du dossier `dist/` vers l'application native Android :
```bash
npx cap sync android
```

### Étape 3.4 : Ouvrir le Projet dans Android Studio
Pour lancer un émulateur, debugger en temps réel ou compiler l'APK visuellement :
```bash
npx cap open android
```

---

## 4. Génération de l'APK Finale et Signature de Sécurité

Google Play et le système d'exploitation Android exigent que toutes les applications de production soient signées cryptographiquement avant d'être installées sur un téléphone physique.

### Étape A : Compiler l'APK Non Signée avec Gradle
Depuis la racine du projet, lancez l'assemblage Gradle de production :
```bash
cd android
./gradlew assembleRelease
cd ..
```
*Le fichier généré se situera dans : `android/app/build/outputs/apk/release/app-release-unsigned.apk`.*

### Étape B : Créer un Magasin de Clés (Keystore)
Si vous ne possédez pas encore de clé de signature gouvernementale officielle, générez une clé cryptographique RSA hautement sécurisée :
```bash
keytool -genkey -v -keystore ravec-production-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias ravec-alias
```
*Conservez ce fichier `ravec-production-key.jks` et son mot de passe en lieu sûr. Si vous perdez cette clé, il vous sera impossible de publier des mises à jour de l'application.*

### Étape C : Aligner l'APK pour les Performances
L'alignement garantit que les données non compressées de l'APK soient alignées par rapport au début du fichier, réduisant drastiquement l'usage de la RAM lors de l'exécution sur le mobile :
```bash
zipalign -v 4 android/app/build/outputs/apk/release/app-release-unsigned.apk RavecGuinee-aligned.apk
```

### Étape D : Signer l'APK avec apksigner
Appliquez votre signature cryptographique sur l'APK alignée :
```bash
apksigner sign --keystore ravec-production-key.jks RavecGuinee-aligned.apk
```

### Étape E : Vérifier la Signature
Confirmez que la signature est valide et conforme aux exigences de sécurité Android :
```bash
apksigner verify RavecGuinee-aligned.apk
```

Vous possédez maintenant un fichier **`RavecGuinee-aligned.apk`** entièrement signé et sécurisé, prêt à être installé par clé USB, par téléchargement ou via un MDM (Mobile Device Management) sur tous les téléphones Android de vos agents de terrain !

---

## 5. Déploiement Direct sur Émulateur ou Téléphone de Test (Développement)

Pour tester rapidement l'application sur un appareil connecté en USB (avec le "Débogage USB" activé dans les options développeur) ou sur un émulateur Android Studio :

```bash
# Compiler le code et l'injecter sur l'appareil connecté
npx cap run android
```
