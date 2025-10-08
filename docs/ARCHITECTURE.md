# Architecture

> **CV Assist** - Modern Next.js 15 application for AI-powered CV optimization

---

## System Overview

CV Assist is a full-stack web application that helps job seekers optimize their CVs for specific job postings using AI analysis. The system extracts text from PDF resumes, analyzes them against job descriptions using OpenAI's GPT-5-mini, and provides actionable suggestions.

```
┌─────────────┐
│   User      │
│  (Browser)  │
└─────┬───────┘
      │
      │ 1. Upload PDF + Job Description
      ▼
┌─────────────────────────────────────────┐
│         Next.js Frontend                │
│  ┌────────────────────────────────────┐ │
│  │  Multi-Step Workflow UI            │ │
│  │  1. Upload  2. Analyze  3. Results │ │
│  └────────────────────────────────────┘ │
└─────┬───────────────────────┬───────────┘
      │                       │
      │ 2. Parse PDF          │ 4. Analyze CV
      ▼                       ▼
┌─────────────────┐   ┌─────────────────────┐
│  API: /parse/pdf│   │ API: /analyze-cv    │
│                 │   │                     │
│ pdf-parse       │   │ - Rate limiting     │
│ sanitize text   │   │ - GPT-5-mini call   │
│ return text     │   │ - Zod validation    │
└─────┬───────────┘   │ - Retry logic       │
      │               └───────┬─────────────┘
      │                       │
      │ 3. Return text        │ 5. Call OpenAI
      ▼                       ▼
┌─────────────────────────────────────────┐
│         Client State                    │
│  - CV text                              │
│  - Job description                      │
│  - Analysis results                     │
└─────┬───────────────────────────────────┘
      │
      │ 6. Display results
      ▼
┌─────────────────────────────────────────┐
│    PDF Preview with Annotations         │
│  - pdfjs-dist renders PDF               │
│  - Highlights suggestions on PDF        │
│  - Interactive navigation               │
└─────────────────────────────────────────┘
```

---

## Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Icons**: Lucide React
- **Notifications**: Sonner
- **Theming**: next-themes

### Backend (API Routes)
- **Runtime**: Node.js (Next.js serverless functions)
- **PDF Parsing**:
  - `pdf-parse` - Server-side text extraction
  - `pdfjs-dist` - Client-side PDF rendering
- **AI Provider**: OpenAI (GPT-5-mini)
- **Validation**: Zod
- **Rate Limiting**: In-memory (per-IP tracking)

### Testing
- **Test Runner**: Jest
- **React Testing**: React Testing Library
- **Coverage**: Built-in Jest coverage

---

## Directory Structure

```
appli-cv-optimizer/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/                # API routes
│   │   │   ├── analyze-cv/     # AI analysis endpoint
│   │   │   ├── parse/pdf/      # PDF text extraction
│   │   │   └── rate-limit-stats/ # Rate limit info
│   │   ├── app/                # Main application UI
│   │   │   ├── components/     # App-specific components
│   │   │   │   ├── layout/     # Header, Footer
│   │   │   │   ├── pdf/        # PDF preview with annotations
│   │   │   │   ├── steps/      # Upload, Analyze, Results steps
│   │   │   │   └── suggestions/ # Suggestion cards/panels
│   │   │   ├── models/         # Data models & utilities
│   │   │   └── utils/          # App utilities (clipboard, etc.)
│   │   ├── settings/           # Settings page
│   │   ├── layout.tsx          # Root layout
│   │   └── page.tsx            # Landing page
│   ├── components/ui/          # Reusable UI components (shadcn)
│   ├── lib/                    # Shared libraries
│   │   ├── cv-api.ts           # API client functions
│   │   ├── prompts.ts          # Prompt template system
│   │   ├── rate-limit.ts       # Rate limiting middleware
│   │   ├── sanitize.ts         # Text sanitization (zero-width chars)
│   │   └── utils.ts            # General utilities
│   ├── types/                  # TypeScript types
│   │   └── cv-analysis.ts      # Zod schemas & types
│   └── __tests__/              # Test files
├── prompts/                    # AI prompt templates
│   └── cv-analysis.txt         # Main CV analysis prompt
├── public/                     # Static assets
│   └── CV_Louis_Potron_2025.pdf # Example CV for testing
├── docs/                       # Documentation
├── test/                       # Test setup & integration tests
└── scripts/                    # Utility scripts
```

---

## Data Flow

### 1. PDF Upload & Text Extraction

```
User uploads PDF
      ↓
Frontend validates file (type, size)
      ↓
POST /api/parse/pdf
      ↓
pdf-parse extracts text
      ↓
sanitizeInputText() removes:
  - Zero-width characters (U+200B, U+FEFF, etc.)
  - Control characters
  - HTML/script tags
  - Normalizes whitespace
      ↓
Return cleaned text to client
```

**Why sanitization?** PDFs from InDesign/Canva/OCR contain invisible characters that break JSON parsing and AI analysis.

### 2. AI Analysis

```
User enters job description + clicks Analyze
      ↓
Rate limiting check (5 requests/15min per IP)
      ↓
POST /api/analyze-cv
  - CV text (max 5000 chars)
  - Job description (max 3000 chars)
      ↓
Build prompt from template (prompts/cv-analysis.txt)
      ↓
OpenAI GPT-5-mini call
  - Model: gpt-5-mini
  - Response format: JSON
  - Max completion tokens: 4000
  - Retry logic: 3 attempts with exponential backoff
      ↓
Parse JSON response
      ↓
Zod schema validation (CVAnalysisSchema)
      ↓
Return validated analysis to client
```

**Why GPT-5-mini?** Cost-optimized model for fast MVP iteration.

**Why strict token limits?** Prevent runaway API costs while ensuring quality analysis.

### 3. Results Display

```
Analysis received
      ↓
SuggestionsPanel displays:
  - Overall score
  - Strengths/weaknesses
  - Detailed metrics
  - Categorized suggestions
      ↓
PdfPreview component:
  - Loads PDF with pdfjs-dist
  - Extracts text coordinates per page
  - Matches suggestion anchors to PDF locations
  - Renders interactive highlights
  - Shows tooltips on hover/focus
```

---

## Key Components

### API Routes

#### `/api/parse/pdf`
- **Purpose**: Extract text from uploaded PDF
- **Method**: POST (multipart/form-data)
- **Max file size**: 10MB
- **Dependencies**: `pdf-parse`, `sanitizeInputText`
- **Returns**: `{ text, fileName, fileSize, pages, timestamp }`

#### `/api/analyze-cv`
- **Purpose**: AI-powered CV analysis
- **Method**: POST (JSON)
- **Rate limit**: 5 requests per 15 minutes (per IP)
- **Dependencies**: OpenAI SDK, Zod validation
- **Retry logic**: 3 attempts with exponential backoff
- **Returns**: `{ analysis, timestamp, model }`

#### `/api/rate-limit-stats`
- **Purpose**: Check current rate limit status
- **Method**: GET
- **Returns**: `{ requests, limit, resetTime }`

### Frontend Components

#### `UploadStep` (src/app/app/components/steps/UploadStep.tsx)
- PDF file upload
- Example CV option
- Real-time validation

#### `AnalyzeStep` (src/app/app/components/steps/AnalyzeStep.tsx)
- Job description input
- CV text preview
- Analysis trigger

#### `ResultsStep` (src/app/app/components/steps/ResultsStep.tsx)
- Analysis summary
- Metrics dashboard
- Suggestions panel
- PDF preview with annotations

#### `PdfPreview` (src/app/app/components/pdf/PdfPreview.tsx)
- **Most complex component** (~1300 lines)
- PDF rendering with pdfjs-dist
- Text extraction & normalization
- Anchor matching (exact → partial → fallback)
- Interactive highlights with tooltips
- Keyboard navigation
- Filter by suggestion type

---

## State Management

**No external state library** - uses React hooks:
- `useState` for local component state
- `useEffect` for side effects (PDF loading, text extraction)
- `useCallback` for memoized callbacks
- `useMemo` for derived data (filtered suggestions, highlight positions)
- `useRef` for DOM references (canvas, highlight elements)

---

## Type Safety

### Zod Schemas (src/types/cv-analysis.ts)

All AI responses are validated against strict schemas:

```typescript
CVSuggestionSchema
  - type: add | remove | improve | rewrite | correct
  - section: string
  - text: string (excerpt from CV)
  - suggestion: string (what to do)
  - priority: critique | important | recommandé | optionnel
  - rationale?: string (why)
  - impact?: string (expected effect)
  - exactReplacement?: string (copy-paste ready text)
  - anchor: { quote, pageHint?, sectionHint? }

CVAnalysisSchema
  - score: 0-100
  - summary: string
  - strengths: string[]
  - weaknesses: string[]
  - suggestions: CVSuggestion[] (1-10 items)
  - missingSkills: string[]
  - improvementPotential: 0-100
  - jobMatch: { technical, experience, softSkills }
  - detailedMetrics: { experience, education, softSkills, technicalSkills }
```

**Why Zod?** Runtime validation prevents malformed AI responses from breaking the UI.

---

## Error Handling

### API Routes
- **Authentication errors**: "Vérifiez OPENAI_API_KEY"
- **Quota errors**: "Quota dépassé ou limite de taux atteinte"
- **Model errors**: "Modèle indisponible"
- **Token limit errors**: "Le CV ou l'offre est trop long(ue)"
- **JSON parse errors**: "Réponse JSON invalide du modèle"
- **Zod validation errors**: "Réponse du modèle inattendue"

### Frontend
- File validation (type, size)
- Network error handling
- Loading states
- Toast notifications (Sonner)

---

## Performance Considerations

### Rate Limiting
- **Current**: In-memory (Map object)
- **Limitation**: Resets on server restart
- **Future**: Redis for persistence

### Token Usage
- **CV text**: Truncated to 5000 chars
- **Job description**: Truncated to 3000 chars
- **Total tokens**: Hard limit 12,000
- **Completion tokens**: Max 4,000
- **Prompt constraint**: AI instructed to stay under 3,800 tokens

### PDF Rendering
- Canvas-based rendering with pdfjs-dist
- Progressive page loading
- Cleanup on unmount
- devicePixelRatio scaling for retina displays

---

## Security

### Input Validation
- PDF file type check
- File size limits (10MB)
- Text sanitization (removes scripts/HTML)
- Zod schema validation

### Rate Limiting
- Per-IP tracking
- 5 requests per 15 minutes
- Prevents API cost abuse

### Environment Variables
- `OPENAI_API_KEY` stored in `.env.local`
- Not committed to git (`.gitignore`)

---

## Deployment Considerations

### Environment
- Node.js runtime required
- Serverless-compatible (Vercel, Netlify)
- Environment variable: `OPENAI_API_KEY`

### Build
```bash
npm run build    # Uses Next.js turbopack
npm run start    # Production server
```

### Testing
```bash
npm test                # Run all tests
npm run test:coverage   # Coverage report
```

---

## Future Architecture Changes

### Planned Features
1. **User Authentication**
   - Next-Auth or Clerk
   - User-specific CV storage
   - Usage tracking per user

2. **Database Layer**
   - PostgreSQL or Supabase
   - Store CV versions
   - Track analysis history
   - User preferences

3. **Redis for Rate Limiting**
   - Persistent rate limits
   - Multi-server support

4. **Model Selection**
   - User chooses AI model
   - Different pricing tiers

5. **In-place PDF Editing**
   - PDF.js-based editor
   - Apply suggestions directly
   - Export modified PDF

6. **Internationalization (i18n)**
   - English support
   - Multi-language prompts

---

## References

- [Next.js 15 Documentation](https://nextjs.org/docs)
- [OpenAI API](https://platform.openai.com/docs)
- [Zod Documentation](https://zod.dev)
- [PDF.js Documentation](https://mozilla.github.io/pdf.js/)
