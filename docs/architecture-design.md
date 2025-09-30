# Architecture & Design – CV Assist

## 1. Vue d'ensemble
CV Assist est une application Next.js 15 (App Router) destinée à analyser un CV PDF face à une offre d'emploi et à restituer des recommandations JSON issues d'OpenAI. Le front est en TypeScript et Tailwind CSS, avec des composants shadcn/ui adaptés au thème interne "Earth".

## 2. Structure applicative
- `src/app/page.tsx` : landing page marketing.
- `src/app/app/page.tsx` : application principale (étapes Upload → Analyse → Résultats).
- `src/app/settings/page.tsx` : page d'informations.
- `src/app/app/components/` : UI spécifique (étapes, layout, suggestions, PDF preview).
- `src/app/api/analyze-cv/route.ts` : endpoint qui orchestre l'appel OpenAI (`gpt-5-mini`).
- `src/app/api/parse/pdf/route.ts` : extraction PDF avec `pdf-parse`.
- `src/lib/` : helpers (client API, rate limiting, sanitisation, prompts).
- `src/types/cv-analysis.ts` : schémas Zod + types pour les réponses IA.
- `test/data/` : données d'exemple et sorties de validation.

### Flux principal
1. L'utilisateur charge un PDF (`UploadStep`).
2. `extractTextFromFile` appelle `POST /api/parse/pdf` et normalise le texte.
3. L'utilisateur colle la fiche de poste (`AnalyzeStep`).
4. `analyzeCV` appelle `POST /api/analyze-cv` en injectant le prompt `prompts/cv-analysis.txt`.
5. La réponse JSON validée (Zod) est classée et affichée (`ResultsStep`, `SuggestionsPanel`, `PdfPreview`).

### Gestion d'état & utilitaires
- `AppPage` garde un état local (`AppState`) suffisant pour l'enchaînement des étapes.
- `sanitizeInputText` nettoie systématiquement les entrées (retours Windows, zero-width, HTML).
- `withRateLimit` (docs/rate-limiting.md) protège l'API d'analyse (5 requêtes/semaine/IP).
- `scripts/run-sample-analysis.mjs` permet de rejouer une analyse complète hors UI.

## 3. API & Validation
- **OpenAI** : `gpt-5-mini`, JSON mode, `max_completion_tokens = 4000`, nombre total limité à 12 000 pour l'analyse.
- **Retry** : backoff exponentiel (3 tentatives) sauf erreurs d'authentification/quota.
- **Validation** : `CVAnalysisSchema` vérifie la structure reçue et alimente le client.
- **Sanitisation** : chaque payload (CV, job description) est nettoyé avant d'être tronqué (5 K/3 K caractères).

## 4. Système de design "Earth"

### Palette (extraits `globals.css`)
- Primaires : `--earth-primary` (#2d1810), `--earth-secondary` (#4a2c1a), `--earth-accent` (#8b5a3c).
- Gold : `--earth-gold`, `--earth-gold-light`, gradient `--earth-gold-gradient`.
- Texte : `--earth-text`, `--earth-text-secondary`, `--earth-text-muted`.
- Surfaces : `--earth-bg`, `--earth-surface`, `--earth-surface-elevated`, `--earth-border`, `--earth-border-strong`.

### Typographie
- **Headings** : Outfit (variable `--font-heading`, classe `heading-gradient`).
- **Body** : Inter (`--font-body`).
- Accentuation via gradient texte pour les titres clés.

### Composants clés
- **Boutons** (`@/components/ui/button`) : variantes primary (gradient or), outline, ghost, etc., avec focus ring doré.
- **Cartes** : `card-modern`, `card-elevated` (fonds clairs, ombres dosées, bords arrondis).
- **Étapes** : cards + progress bars animées (`UploadStep`, `AnalyzeStep`, `ResultsStep`).
- **Suggestions** : `SuggestionsPanel` organise les tabs (Résumé, Ajout, Optimisation, Réécriture, Correction, Suppression) avec badges.
- **PdfPreview** : viewer PDF.js custom avec highlights (ordre, type de suggestion, contexte).

### Animations & transitions
- Animations personnalisées `bounce-gentle`, `fade-in-up` pour donner du mouvement.
- Transitions CSS ~300ms (cubic-bezier 0.4/0/0.2/1) sur hover/focus.
- Focus visible : anneau de 3px couleur or (`focus-ring`).

### Layout & responsive
- Conteneur principal `max-w-4xl` à `max-w-7xl` selon les sections.
- Grilles `grid-cols-1` → `lg:grid-cols-2` pour s'adapter mobile/desktop.
- Navigation simplifiée sur mobile ; zone d'upload plus compacte.

### États & feedback
- **Loading** : icône `Loader2`, toasts `Sonner`, progress bars.
- **Succès** : toasts verts, messages courts.
- **Erreurs** : toasts + cartes signalétiques (AlertCircle), copy des messages d'API.
- **Accessibilité** : contraste soigné, parcours clavier vérifié ; alt/ARIA en cours d'amélioration.
- **Dark mode** : variables préparées mais toggle encore absent.

## 5. Roadmap synthétique
- **Court terme** : finaliser interactions des suggestions (undo/apply), améliorer PdfPreview (toggle annotations), automatiser les tests de prompt.
- **Moyen terme** : support DOCX/TXT, intégration d'un modèle Mistral en alternative, générateur de lettre d'accompagnement.
- **Monétisation & personnalisation** : ajouter un système d'authentification + paiement (Stripe), gérer CV/offres via IDs persistants et exposer une fenêtre de préférences/règles + choix du modèle d'analyse.
- **Feedback IA** : capturer un vote « bonne/mauvaise modification » par suggestion pour constituer un dataset d'entraînement et affiner le moteur.
- **Qualité** : compléter les tests unitaires/shéma (sanitize, prompts) et introduire un mode sombre.

## 6. Références utiles
- Nettoyage texte : `docs/text-sanitizer-notes.md`.
- Rate limiting : `docs/rate-limiting.md`.
- Prompt d'analyse : `prompts/cv-analysis.txt` (+ script `scripts/run-sample-analysis.mjs`).
