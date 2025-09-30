# CV Assist

> **MVP - Day 4** - Assistant IA pour l'analyse de CV

## 📖 Description

Application web moderne développée avec Next.js 15, TypeScript et Tailwind CSS. Interface propre et intuitive pour la gestion de CV avec architecture extensible.

## ✨ Fonctionnalités actuelles

- **Landing page** moderne avec design responsive
- **Upload de fichiers** PDF avec extraction de texte
- **Analyse IA** avec OpenAI GPT-4o-mini pour l'optimisation de CV
- **Suggestions détaillées** avec priorités et types d'amélioration
- **Validation robuste** avec Zod et retry automatique
- **Interface intuitive** avec loading states et gestion d'erreurs
- **Architecture** Next.js App Router avec TypeScript
- **UI/UX** soignée avec Tailwind CSS et Lucide icons
- **CV d'exemple** inclus pour tester immédiatement

## 🎯 Demo rapide

1. Aller sur la page d'accueil → Cliquer **"Voir la démo"**
2. Uploader un CV (PDF) ou utiliser le **CV d'exemple** fourni
3. Ajouter une description de poste
4. Lancer l'analyse IA
5. Consulter les suggestions détaillées

### 📄 CV d'exemple inclus

Le projet inclut un CV d'exemple dans `public/CV_Louis_Potron_2025.pdf` que vous pouvez utiliser pour tester l'application immédiatement sans avoir besoin de votre propre CV.

**Contenu du CV d'exemple :**
- **Nom** : Louis Potron
- **Profil** : Développeur Full Stack
- **Expérience** : Développement web, technologies modernes
- **Compétences** : React, Node.js, TypeScript, etc.
- **Format** : PDF professionnel

Ce CV permet de tester toutes les fonctionnalités de l'application avec un document réaliste.

## 🛠 Installation

```bash
# Cloner le projet
git clone https://github.com/votre-username/cv-assist.git
cd cv-assist

# Installer les dépendances
npm install

# Configurer l'API OpenAI
cp .env.example .env.local
# Éditer .env.local et ajouter votre clé API OpenAI

# Lancer l'application
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000) dans le navigateur.

### 🔑 Configuration API

1. Obtenez une clé API sur [OpenAI Platform](https://platform.openai.com/api-keys)
2. Créez un fichier `.env.local` avec :
   ```
   OPENAI_API_KEY=sk-votre-cle-ici
   ```

## 📱 Stack technique

- **Framework** : Next.js 15 (App Router)
- **Language** : TypeScript
- **Styling** : Tailwind CSS
- **UI Components** : shadcn/ui
- **Icons** : Lucide React
- **Notifications** : Sonner
- **IA** : OpenAI GPT-5o-mini (performant et économique)
- **Validation** : Zod
- **Testing** : Jest + React Testing Library
- **PDF Processing** : pdf-parse

## 🧪 Tests

Le projet inclut une suite de tests complète :

```bash
# Lancer tous les tests
npm test

# Tests en mode watch
npm run test:watch

# Tests avec couverture
npm run test:coverage
```

**Tests implémentés :**
- ✅ **Composants UI** : Button, Card avec React Testing Library
- ✅ **Types & Validation** : Schémas Zod pour l'analyse CV
- ✅ **Utilitaires** : Fonctions helper (cn, etc.)
- ✅ **API Routes** : Tests des endpoints d'analyse
- ✅ **Intégration** : Workflow complet upload → analyse → résultats

## 🎨 Architecture

- **Landing page** (`/`) : Présentation moderne avec call-to-action
- **Application** (`/app`) : Interface d'upload, analyse et résultats
- **API Routes** (`/api`) : Extraction de texte et analyse IA
- **Paramètres** (`/settings`) : Informations sur l'application

## 🎭 Objectifs du projet

**Démonstration technique :**
- Maîtrise de Next.js 15 et TypeScript
- Intégration d'APIs externes (OpenAI)
- Traitement de fichiers (PDF)
- Architecture moderne avec App Router
- Composants réutilisables et patterns modernes
- UI/UX professionnelle et responsive

**Fonctionnalités implémentées :**
- Extraction de texte depuis les fichiers PDF
- Analyse IA avec suggestions détaillées
- Gestion d'erreurs robuste
- Interface intuitive et moderne

## 🧭 Journal de bord

- **Jour 2** : premiers essais d'extraction PDF → apparition de caractères invisibles (zéro-width) qui cassent les analyses ; décision de créer un utilitaire de nettoyage dédié.
- **Jour 3** : itérations sur le prompt JSON. Plusieurs tests manuels ont montré que la moindre variation faisait sauter la validation Zod, d'où la structure très prescriptive conservée dans `prompts/cv-analysis.txt`.
- **Jour 4** : mise en place de l'interface multi-étapes. Le design final vient d'un wireframe rapide Figma et de captures de l'ancienne UI pour garder la cohérence visuelle.

## 🚧 Limites connues

- Le réglage précis du prompt nécessite aujourd'hui beaucoup de tests manuels : vérifier chaque réponse JSON demande une analyse ligne par ligne, ce qui ralentit l'amélioration continue.
- Le rate limiting est toujours en mémoire : un redémarrage du serveur efface l'historique d'utilisation.

## 🔮 Travaux futurs

- Mettre en place un espace compte payant : authentification sécurisée, abonnement Stripe, stockage persistant des CV et offres via IDs dédiés, sélection du modèle d'analyse préférée et fenêtre de préférences/règles personnalisées.
- Ajouter un système de feedback sur chaque suggestion (bonne/mauvaise modification) pour construire un dataset d'entraînement supervisé et améliorer l'IA sur la base des retours utilisateurs.
- Automatiser la validation du prompt (tests snapshot ou scripts de comparaison) afin de réduire le temps passé à rejouer les scénarios à la main.

---

💡 **MVP fonctionnel démontrant des compétences en développement web moderne et intégration IA.**
