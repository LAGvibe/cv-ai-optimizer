# Internationalization Migration Guide

> **Status:** Setup complete, migration in progress

---

## What's Been Done

✅ Installed `next-intl` library
✅ Created middleware for locale routing
✅ Created i18n configuration (`src/i18n.ts`)
✅ Created translation files:
  - `messages/fr.json` (French - complete)
  - `messages/en.json` (English - complete)
✅ Updated `next.config.ts` with next-intl plugin
✅ Created new locale layout (`src/app/[locale]/layout.tsx`)
✅ Created Language Switcher component

---

## What Needs To Be Done

### 1. Restructure App Directory

The app directory needs to be reorganized to support locale routing:

**Current structure:**
```
src/app/
├── layout.tsx
├── page.tsx
├── app/
├── settings/
└── api/
```

**Target structure:**
```
src/app/
├── [locale]/          # New: locale-specific routes
│   ├── layout.tsx     # ✅ Created
│   ├── page.tsx       # Need to move & update
│   ├── app/           # Need to move entire folder
│   └── settings/      # Need to move entire folder
├── api/               # Stays at root (no i18n needed)
└── layout.tsx         # DELETE (replaced by [locale]/layout.tsx)
```

**Migration steps:**

```bash
# 1. Move pages into [locale] directory
mv src/app/page.tsx src/app/[locale]/page.tsx
mv src/app/app src/app/[locale]/app
mv src/app/settings src/app/[locale]/settings

# 2. Delete old root layout
rm src/app/layout.tsx

# 3. API routes stay at root (no locale needed)
# src/app/api/ - leave as is
```

---

### 2. Update Home Page

**File:** `src/app/[locale]/page.tsx`

Add translations:

```tsx
import { useTranslations } from 'next-intl';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export default function HomePage() {
  const t = useTranslations('home');
  const tNav = useTranslations('navigation');
  const tCommon = useTranslations('common');

  return (
    <div className="min-h-screen earth-theme">
      <header>
        {/* ... */}
        <LanguageSwitcher /> {/* Add language switcher */}
        {/* ... */}
      </header>

      <main>
        <h1>{t('hero.title')}<span>{t('hero.titleHighlight')}</span></h1>
        <p>{t('hero.subtitle')}</p>
        <Button>{t('hero.cta')}</Button>

        {/* Features */}
        <div>
          <h3>{t('features.modern.title')}</h3>
          <p>{t('features.modern.description')}</p>
        </div>
        {/* ... */}
      </main>
    </div>
  );
}
```

**Key pattern:**
```tsx
const t = useTranslations('namespace');
// Then use: t('key')
// For nested: t('category.key')
```

---

### 3. Update App Pages

**Files to update:**
- `src/app/[locale]/app/page.tsx`
- `src/app/[locale]/app/components/steps/UploadStep.tsx`
- `src/app/[locale]/app/components/steps/AnalyzeStep.tsx`
- `src/app/[locale]/app/components/steps/ResultsStep.tsx`
- All other UI components with hard-coded strings

**Example - UploadStep.tsx:**

```tsx
"use client";

import { useTranslations } from 'next-intl';

export function UploadStep() {
  const t = useTranslations('upload');

  return (
    <div>
      <h2>{t('title')}</h2>
      <p>{t('subtitle')}</p>

      {/* Dropzone */}
      <div>
        <p>{t('dropzone')}</p>
        <p>{t('fileTypes')}</p>
      </div>

      <button>{t('exampleCv')}</button>
    </div>
  );
}
```

---

### 4. Update API to Support Language

**File:** `src/app/api/analyze-cv/route.ts`

Add language parameter to request:

```typescript
async function analyzeCVHandler(request: NextRequest) {
  const payload = await request.json();
  const locale = payload.locale || 'fr'; // Get locale from request

  // Use different prompt based on locale
  const prompt = getPrompt(`cv-analysis-${locale}`, {
    cvText: safeCvText,
    jobDescription: safeJobDescription,
    analysisDate: new Date().toISOString(),
  });

  // ...
}
```

---

### 5. Create English AI Prompt

**File:** `prompts/cv-analysis-en.txt`

Copy `prompts/cv-analysis.txt` and translate to English:

```
You are a recruitment expert and CV optimization specialist with expertise in linguistic correction.
Analyze the resume below against the given job posting and provide concrete, actionable suggestions.

---

INPUT DATA
- Candidate's resume:
{{cvText}}

- Job posting:
{{jobDescription}}

---

ANALYSIS OBJECTIVES
1. Linguistic correction: Identify and correct all errors (spelling, syntax, grammar).
2. Targeted optimization: Adapt content to better match the position.
3. Precise suggestions: Provide ready-to-use text (copy-paste) and indicate what to rewrite.

---

EXCLUSIVE OUTPUT FORMAT
Respond ONLY with strictly valid JSON according to the structure below:

{
  "score": 0-100,
  "summary": "Analysis summary in 2-3 sentences (≤ 250 characters)",
  "strengths": ["≤ 12 words", "≤ 12 words", "≤ 12 words"],
  "weaknesses": ["≤ 12 words", "≤ 12 words"],
  "suggestions": [
    {
      "type": "add|remove|improve|rewrite|correct",
      "section": "section name",
      "text": "excerpt ≤ 120 characters",
      "suggestion": "≤ 200 characters",
      "priority": "critical|important|recommended|optional",
      "rationale": "≤ 200 characters or null",
      "impact": "≤ 200 characters or null",
      "exactReplacement": "exact wording ≤ 200 characters or null",
      "anchor": {
        "quote": "exact quote from resume ≤ 200 characters",
        "pageHint": 1,
        "sectionHint": "section hint or null"
      }
    }
  ],
  "missingSkills": ["Missing skill 1", "Missing skill 2"],
  "improvementPotential": 0-100,
  "analysisDate": "{{analysisDate}}",
  "jobMatch": {
    "technicalMatch": 0-100,
    "experienceMatch": 0-100,
    "softSkillsMatch": 0-100
  },
  "detailedMetrics": {
    "experience": {
      "score": 0-10,
      "maxScore": 10,
      "comment": "≤ 180 characters"
    },
    "education": {
      "score": 0-10,
      "maxScore": 10,
      "comment": "≤ 180 characters"
    },
    "softSkills": {
      "score": 0-10,
      "maxScore": 10,
      "comment": "≤ 180 characters"
    },
    "technicalSkills": {
      "score": 0-10,
      "maxScore": 10,
      "comment": "≤ 180 characters"
    }
  }
}

---

STRICT CONSTRAINTS
- Produce only valid JSON (no text before or after).
- Suggestions ≤ 5 elements (prioritize the most critical).
- If no missing skills, use "missingSkills": [].
- Fields rationale, impact, exactReplacement must always exist (null value if unavailable).
- Each suggestion must contain an anchor object with: quote (exact excerpt from resume), pageHint (number if identifiable else null) and sectionHint (concise hint or null).
- Use anchor.quote to point to a passage actually present in the resume (no invented text).
- Always correct language errors as priority.
- Maintain conciseness: no entire paragraphs, only targeted excerpts.
- Aim for total response < 3800 tokens (hard absolute limit: 4000); reduce content (e.g. suggestions) if necessary.
```

**Note:** Keep the character limits and structure identical to French version - only translate text.

---

### 6. Update Priority Levels in Types

**File:** `src/types/cv-analysis.ts`

The priority enum needs to stay the same for consistency with prompts, but UI will translate them:

```typescript
// Keep this as-is (French values from prompt)
priority: z.enum(['critique', 'important', 'recommandé', 'optionnel'])

// Translation happens in UI layer:
// fr: critique → "Critique"
// en: critique → "Critical"
```

**Update suggestion metadata:**

**File:** `src/app/[locale]/app/models/suggestions.ts`

```typescript
import { useTranslations } from 'next-intl';

export function useSuggestionTypeMeta() {
  const t = useTranslations('suggestions.types');

  return {
    add: {
      label: t('add'),
      // ... colors stay same
    },
    remove: {
      label: t('remove'),
      // ...
    },
    // ...
  } as const;
}

export function usePriorityLabel(priority: string) {
  const t = useTranslations('suggestions.priorities');
  return t(priority as any);
}
```

---

### 7. Update Links to Include Locale

All internal links need locale:

```tsx
import { Link } from '@/navigation'; // Create this helper

// Old
<Link href="/app">Application</Link>

// New - automatically includes locale
<Link href="/app">Application</Link>
```

**Create navigation helper:**

**File:** `src/navigation.ts`

```typescript
import { createSharedPathnamesNavigation } from 'next-intl/navigation';
import { locales } from './i18n';

export const { Link, redirect, usePathname, useRouter } =
  createSharedPathnamesNavigation({ locales });
```

**Then update all imports:**
```tsx
// Old
import Link from 'next/link';

// New
import { Link } from '@/navigation';
```

---

## Testing Checklist

After migration:

- [ ] Home page loads in French (default): `http://localhost:3000/`
- [ ] Home page loads in English: `http://localhost:3000/en`
- [ ] Language switcher toggles correctly
- [ ] All strings are translated (no hard-coded French)
- [ ] Upload flow works in both languages
- [ ] Analysis works with locale parameter
- [ ] French prompt used for `fr` locale
- [ ] English prompt used for `en` locale
- [ ] Results display with correct translations
- [ ] Priority levels translate correctly
- [ ] PDF preview annotations work
- [ ] Error messages show in correct language
- [ ] Toast notifications use correct language

---

## Known Issues & Solutions

### Issue: 404 on `/` route after migration

**Solution:** Middleware redirects `/` to `/fr` (default locale). This is expected.

### Issue: API routes return 404

**Solution:** API routes should stay at `/app/api/`, NOT `/app/[locale]/api/`.

### Issue: Hard to find all strings to translate

**Solution:** Search codebase for French strings:
```bash
# Find potential untranslated strings
grep -r "Télécharger\|Analyser\|Résultat" src/app/[locale]
```

### Issue: Suggestion types don't translate

**Solution:** Don't change the Zod enum. Translate in UI layer using hooks.

---

## Quick Start Script

```bash
#!/bin/bash
# i18n-migrate.sh

echo "🌍 Starting i18n migration..."

# 1. Create locale directory
mkdir -p src/app/[locale]

# 2. Move pages
echo "📦 Moving pages to [locale] directory..."
mv src/app/page.tsx src/app/[locale]/page.tsx
mv src/app/app src/app/[locale]/app
mv src/app/settings src/app/[locale]/settings

# 3. Remove old layout
echo "🗑️  Removing old root layout..."
rm src/app/layout.tsx

# 4. Create navigation helper
echo "🔗 Creating navigation helper..."
cat > src/navigation.ts << 'EOF'
import { createSharedPathnamesNavigation } from 'next-intl/navigation';
import { locales } from './i18n';

export const { Link, redirect, usePathname, useRouter } =
  createSharedPathnamesNavigation({ locales });
EOF

echo "✅ Basic structure migrated!"
echo "⚠️  Next steps:"
echo "   1. Update all components to use useTranslations()"
echo "   2. Replace 'next/link' imports with '@/navigation'"
echo "   3. Create prompts/cv-analysis-en.txt"
echo "   4. Test in both languages"
```

---

## Gradual Migration Strategy

Don't migrate everything at once. Suggested order:

**Phase 1: Core Setup (DONE)**
- ✅ Install next-intl
- ✅ Create translation files
- ✅ Setup routing

**Phase 2: Home & Layout**
- [ ] Move pages to [locale] directory
- [ ] Update home page with translations
- [ ] Add language switcher to header

**Phase 3: App Pages**
- [ ] UploadStep
- [ ] AnalyzeStep
- [ ] ResultsStep

**Phase 4: Components**
- [ ] SuggestionCard
- [ ] PdfPreview
- [ ] All other components

**Phase 5: API & Prompts**
- [ ] Add locale parameter to API
- [ ] Create English prompt
- [ ] Update API to select prompt by locale

**Phase 6: Testing & Polish**
- [ ] Test all flows
- [ ] Fix bugs
- [ ] Update documentation

---

## Resources

- [next-intl Documentation](https://next-intl-docs.vercel.app/)
- [Next.js 15 i18n Guide](https://nextjs.org/docs/app/building-your-application/routing/internationalization)
- Translation files: `messages/fr.json`, `messages/en.json`
- Migration script: See above

---

## Questions?

If you get stuck:
1. Check next-intl docs for App Router
2. Look at translation file structure (`messages/*.json`)
3. Verify middleware is working (`src/middleware.ts`)
4. Check console for locale-related errors

---

**Last updated:** 2025-10-08
**Migration status:** Setup complete, pages need migration
