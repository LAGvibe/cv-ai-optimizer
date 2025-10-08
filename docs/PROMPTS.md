# Prompt Engineering

> **CV Assist** - AI prompt design and defensive fixing strategies

---

## Philosophy

**This wasn't careful prompt engineering - it was defensive prompt fixing.**

The current prompt structure evolved through **reactive debugging** to prevent specific failures encountered during development. Each constraint, character limit, and explicit instruction was added after observing broken AI responses.

---

## The Prompt Template System

### Location
`prompts/cv-analysis.txt`

### Template Variables
```javascript
{{cvText}}           // User's CV content (max 5000 chars)
{{jobDescription}}   // Job posting (max 3000 chars)
{{analysisDate}}     // Current ISO timestamp
```

### Loading System
```javascript
// src/lib/prompts.ts
export function getPrompt(name: string, variables: Record<string, string>): string {
  const template = fs.readFileSync(`prompts/${name}.txt`, 'utf-8');
  return Object.entries(variables).reduce(
    (result, [key, value]) => result.replace(`{{${key}}}`, value),
    template
  );
}
```

---

## Current Prompt Structure

### 1. Role Definition
```
Tu es un expert en recrutement et optimisation de CV avec une expertise en correction linguistique.
```

**Why this matters:** Sets the AI's expertise domain - recruiting, CV optimization, AND language correction (critical for French CVs).

### 2. Task Description
```
Analyse le CV ci-dessous par rapport à l'offre d'emploi donnée et fournis des suggestions concrètes et actionnables.
```

**Key words:**
- "concrètes" - Not vague advice
- "actionnables" - User can immediately apply the suggestion

### 3. Input Data
```
DONNÉES ENTRÉE
- CV du candidat :
{{cvText}}

- Offre d'emploi :
{{jobDescription}}
```

Clear delineation prevents the AI from confusing CV content with job description.

### 4. Analysis Objectives
```
OBJECTIFS DE L'ANALYSE
1. Correction linguistique : Identifier et corriger toutes les fautes (orthographe, syntaxe, grammaire).
2. Optimisation ciblée : Adapter le contenu pour mieux correspondre au poste.
3. Suggestions précises : Proposer du texte prêt à l'emploi (copier-coller) et indiquer quoi reformuler.
```

**Why 3 objectives?**
1. **Language correction** - French CVs often have typos that harm credibility
2. **Job matching** - Align CV with specific job requirements
3. **Copy-paste ready** - The `exactReplacement` field gives users text they can directly use

### 5. JSON Schema (The Critical Part)
```json
{
  "score": 0-100,
  "summary": "Résumé de l'analyse en 2-3 phrases (≤ 250 caractères)",
  "strengths": ["≤ 12 mots", "≤ 12 mots", "≤ 12 mots"],
  // ... full schema
}
```

**Every field includes character/word limits** - See "Why Character Limits" section below.

### 6. Strict Constraints
```
CONTRAINTES STRICTES
- Ne produire que du JSON valide (aucun texte avant ou après).
- Suggestions ≤ 5 éléments (prioriser les plus critiques).
- Si aucune compétence ne manque, utiliser "missingSkills": [].
- ... etc.
```

**Why so strict?** See "Failure Modes" below.

### 7. Token Budget Warning
```
Viser une réponse totale < 3800 tokens (hard limit absolu : 4000)
```

**Why 3800?** Leaves buffer before the 4000 completion token limit. If exceeded, the response gets truncated mid-JSON.

---

## Why Character Limits Everywhere?

### The Problem
Early versions had no limits. The AI would:
- Write paragraph-long suggestions (unusable in UI)
- Generate 15+ suggestions (token limit hit)
- Create verbose rationales that didn't fit in tooltips

### The Solution
Every field has explicit limits:

| Field | Limit | Reason |
|-------|-------|--------|
| `summary` | ≤ 250 chars | Fits in dashboard card |
| `strengths` | ≤ 12 words each | Clean bullet points |
| `suggestion` | ≤ 200 chars | Readable in suggestion card |
| `text` (excerpt) | ≤ 120 chars | Fits in anchor quote |
| `rationale` | ≤ 200 chars | Tooltip space constraint |
| `impact` | ≤ 200 chars | Tooltip space constraint |
| `exactReplacement` | ≤ 200 chars | Copy-paste convenience |
| `anchor.quote` | ≤ 200 chars | PDF highlighting matching |

### Did it work?
**Mostly.** The AI now respects limits ~90% of the time. When it doesn't, Zod validation catches it.

---

## Suggestion Types: The REST Metaphor

The 5 suggestion types mirror CRUD operations:

| Type | REST Analogy | Example Use Case |
|------|--------------|------------------|
| `add` | POST/CREATE | Add missing skills, certifications, projects |
| `remove` | DELETE | Remove outdated tech, irrelevant experience |
| `improve` | PATCH/UPDATE | Enhance phrasing, add metrics (partial update) |
| `rewrite` | PUT/REPLACE | Restructure entire section (full replacement) |
| `correct` | PATCH (bugfix) | Fix spelling, grammar, formatting |

**Why this worked:** Clear semantic meaning. The AI rarely confuses when to use which type.

---

## Priority Levels (French)

```javascript
'critique' | 'important' | 'recommandé' | 'optionnel'
```

**Why French?**
- User is French
- Target audience is French job market
- **Future plan:** i18n for English users

**Semantic hierarchy:**
1. **critique** - Must fix (typos, major gaps that disqualify candidate)
2. **important** - Should fix (missing key skills from job description)
3. **recommandé** - Nice to have (better phrasing, additional details)
4. **optionnel** - Low priority (minor polish)

---

## The Anchor System

### Purpose
Allow the UI to highlight **exactly where** in the PDF each suggestion applies.

### Structure
```typescript
{
  quote: string,        // Exact text from CV (≤ 200 chars)
  pageHint: number?,    // Page number (1-indexed) if known
  sectionHint: string?  // Section name hint (e.g., "Expérience")
}
```

### Matching Strategy (Frontend)
The PDF preview component tries 3 levels:

1. **Exact match** - Find `anchor.quote` in PDF text
2. **Partial match** - Find first word of quote
3. **Fallback** - Use `pageHint` + position estimate

**Why this approach?**
- PDFs extract text with varying whitespace
- Normalization helps but isn't perfect
- Fallback ensures all suggestions are visible even if exact match fails

---

## Failure Modes & Fixes

### Failure: JSON with text before/after
**Example:**
```
Here's the analysis:
{"score": 75, ...}
I hope this helps!
```

**Fix Added:**
```
Ne produire que du JSON valide (aucun texte avant ou après).
```

**Result:** 95% compliance. Remaining 5% caught by JSON.parse() error handling.

---

### Failure: Missing required fields
**Example:**
```json
{
  "score": 80,
  "summary": "Good CV",
  "strengths": ["Experience"],
  // Missing weaknesses, suggestions, etc.
}
```

**Fix Added:**
- Explicit schema in prompt
- Zod validation with clear error messages
- "At least one weakness is required"

**Result:** Rare now. When it happens, Zod validation rejects response → user sees retry prompt.

---

### Failure: Invented anchor quotes
**Example:**
```json
{
  "anchor": {
    "quote": "5 years of React experience"  // NOT in actual CV
  }
}
```

**Fix Added:**
```
Utiliser anchor.quote pour pointer un passage réellement présent dans le CV (aucun texte inventé).
```

**Result:** Much better. AI usually quotes exact text now. Frontend fallback handles edge cases.

---

### Failure: Token limit exceeded
**Early symptom:** JSON cut off mid-response
```json
{
  "score": 75,
  "summary": "...",
  "suggestions": [
    {
      "type": "add",
      "section": "Compétences",
      "text": "React, TypeS
```

**Fixes Added:**
1. Truncate input (CV ≤ 5000 chars, JD ≤ 3000 chars)
2. Limit suggestions to ≤ 5
3. Character limits on all fields
4. Explicit token budget warning in prompt
5. Backend check: if `finish_reason === 'length'`, return 413 error

**Result:** Haven't hit limit in testing with these constraints.

---

### Failure: Too many suggestions (15+)
**Problem:**
- UI gets cluttered
- Token limit risk
- User overwhelmed

**Fix Added:**
```
Suggestions ≤ 5 éléments (prioriser les plus critiques).
```

**Result:** AI typically returns 3-5 suggestions. Perfect for UI.

---

## Prompt Iteration Process

### Day 3 Reality Check
From README.md:
> "itérations sur le prompt JSON. Plusieurs tests manuels ont montré que la moindre variation faisait sauter la validation Zod, d'où la structure très prescriptive conservée dans `prompts/cv-analysis.txt`."

**Translation:** We tested many variations. Almost all broke Zod validation. The current "prescriptive" (strict) structure is what survived.

### Testing Method
1. Upload test CV
2. Run analysis
3. Check if response validates
4. **If failure:** Add constraint to prompt
5. Repeat

**No automation** - all manual. This is a known pain point (see Future Work).

---

## What Makes the Current Prompt Work

### 1. Extreme Explicitness
- Full JSON schema shown
- Every field has type + constraint
- No ambiguity

### 2. Constraints on Constraints
- Character limits prevent verbosity
- Count limits (≤ 5 suggestions) prevent token overflow
- Required fields prevent incomplete responses

### 3. Examples Baked In
The JSON structure itself serves as an example:
```json
{
  "type": "add|remove|improve|rewrite|correct",  // Shows all options
  "priority": "critique|important|recommandé|optionnel",
  // ...
}
```

### 4. Escape Hatches
```
Si aucune compétence ne manque, utiliser "missingSkills": [].
```
Tells AI how to handle edge cases (no missing skills, no weaknesses, etc.).

### 5. Token Budget Awareness
```
Viser une réponse totale < 3800 tokens (hard limit absolu : 4000)
```
Makes AI self-regulate output length.

---

## Future Improvements

### 1. Automated Validation Testing
**Problem:** Manual testing is slow and error-prone.

**Proposed Solution:**
```bash
# Test script that validates prompt against 10+ test CVs
npm run test:prompt
```

Output:
```
✓ Test CV 1: Valid response (3 suggestions, 2847 tokens)
✗ Test CV 2: Zod validation failed (missing weaknesses)
✓ Test CV 3: Valid response (5 suggestions, 3654 tokens)
...
Success rate: 90% (9/10)
```

### 2. Prompt Versioning
Track prompt changes like code:
```
prompts/
  cv-analysis.txt       # Current version
  versions/
    cv-analysis-v1.txt  # Original
    cv-analysis-v2.txt  # Added character limits
    cv-analysis-v3.txt  # Added anchor system
```

### 3. A/B Testing
Compare prompt variations:
```javascript
const promptVariants = {
  current: getPrompt('cv-analysis'),
  experimental: getPrompt('cv-analysis-experimental'),
};

// Randomly assign users to variants
const variant = Math.random() < 0.5 ? 'current' : 'experimental';
```

Track success rates in database.

### 4. Few-Shot Examples
Add 1-2 examples of perfect responses to the prompt:

```
EXEMPLE DE BONNE RÉPONSE :
{
  "score": 75,
  "summary": "CV solide mais quelques ajustements nécessaires.",
  "strengths": ["5 ans d'expérience pertinente", "Technologies maîtrisées"],
  ...
}
```

**Trade-off:** Increases prompt tokens, but may improve consistency.

### 5. User Feedback Loop
Collect which suggestions users found helpful:
```typescript
interface SuggestionFeedback {
  suggestionId: string;
  helpful: boolean;  // Thumbs up/down
  applied: boolean;  // Did user actually apply it?
}
```

Use this data to:
- Improve prompt over time
- Train custom model eventually

---

## Lessons Learned

### 1. Strict beats flexible
Early attempts at "friendly" prompts ("Please analyze this CV...") failed. The AI needs **explicit instructions**.

### 2. Character limits prevent cascading failures
Without limits, one verbose suggestion triggers token overflow → incomplete JSON → validation failure.

### 3. Show, don't tell
Showing the full JSON schema is more effective than describing it in prose.

### 4. Escape hatches matter
Telling the AI how to handle edge cases ("if no skills missing, use []") prevents hallucination.

### 5. Token budgets work
Explicitly warning about the 4000 token limit makes the AI self-regulate.

### 6. Manual testing is unsustainable
Every prompt change requires testing with multiple CVs. Automation is critical for iteration speed.

---

## Reference: Full Prompt

See `prompts/cv-analysis.txt` for the complete, current prompt.

**Character count:** ~2100 characters
**Estimated tokens:** ~600-700 tokens (French text)
**Leaves for input:** ~6000-7000 tokens (CV + job description)
**Leaves for output:** ~4000 tokens (AI response)

---

## Related Documentation

- [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) - Common prompt-related issues
- [ARCHITECTURE.md](./ARCHITECTURE.md) - How prompts fit into the system
- [DECISIONS.md](./DECISIONS.md) - Why we chose this approach
