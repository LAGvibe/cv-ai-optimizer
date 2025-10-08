# Architecture Decision Records (ADRs)

> **CV Assist** - Key technical decisions and their rationale

---

## ADR-001: Use GPT-5-mini for CV Analysis

**Status:** Accepted
**Date:** September 2025
**Context:** Need to choose an AI model for CV analysis

### Decision
Use OpenAI's GPT-5-mini model for all CV analysis requests.

### Rationale
- **Cost-optimized:** Significantly cheaper than GPT-4o or GPT-5 full
- **Fast response times:** 2-5 second average latency
- **Sufficient quality:** Structured analysis works well with this model
- **MVP focus:** Don't overthink the system, ship fast

### Alternatives Considered
- **GPT-4o:** Higher quality but 10x more expensive
- **GPT-3.5-turbo:** Cheaper but lower quality, worse at following JSON schema
- **GPT-5 (full):** Overkill for this use case

### Consequences
- Lower operational costs during MVP phase
- Can upgrade to GPT-5 later if quality issues emerge
- Good enough for demonstration/portfolio purposes

### Future Review
- If users report quality issues, A/B test against GPT-4o
- Monitor: success rate of Zod validation (indicator of model reliability)

---

## ADR-002: In-Memory Rate Limiting for MVP

**Status:** Accepted
**Date:** September 2025
**Context:** Need to prevent API cost abuse from malicious users

### Decision
Use in-memory rate limiting (JavaScript Map) with IP-based tracking.

**Limit:** 5 requests per 15 minutes per IP address

### Rationale
- **Simplicity:** No external dependencies (Redis, database)
- **MVP appropriate:** Good enough for low-traffic demo
- **Cost control:** Prevents someone from draining OpenAI credits
- **Known limitation:** Resets on server restart (acceptable for MVP)

### Alternatives Considered
- **Redis:** More robust but adds complexity and cost
- **Database-based:** Persistent but slower
- **No rate limiting:** Too risky (API cost abuse)

### Consequences
**Pros:**
- Zero configuration required
- Works immediately
- Free

**Cons:**
- Rate limit history lost on server restart
- Won't work with multiple server instances (load balancing)
- IP-based tracking can affect users behind shared NAT

### Migration Path
When moving to production:
```javascript
// Replace in-memory Map with Redis
import Redis from 'ioredis';
const redis = new Redis(process.env.REDIS_URL);

async function checkRateLimit(ip: string) {
  const key = `rate_limit:${ip}`;
  const count = await redis.incr(key);
  if (count === 1) {
    await redis.expire(key, 900); // 15 minutes
  }
  return count <= 5;
}
```

**Cost:** Upstash Redis free tier (10k requests/day) is sufficient.

---

## ADR-003: Text Sanitization for PDF Parsing

**Status:** Accepted
**Date:** September 2025 (Day 2)
**Context:** PDFs from InDesign/Canva/OCR contain invisible characters that break AI analysis

### The Problem
During testing, certain PDFs caused:
- JSON parsing failures
- Zod validation errors
- AI returning malformed responses

**Root cause:** Zero-width characters and control characters embedded in PDF text extraction.

### Decision
Create a dedicated `sanitizeInputText()` utility that removes:
- Zero-width characters (U+200B, U+200C, U+200D, U+2060, U+FEFF)
- Control characters (U+0000-U+001F)
- HTML/script tags (some PDF converters leave these)
- Line separators (U+2028, U+2029)

### Evidence
**Problematic PDF sources:**
1. InDesign exports - off-canvas text frames included in PDF structure
2. Canva PDFs - hidden design elements
3. OCR'd PDFs - garbage characters from optical recognition

### Implementation
See `src/lib/sanitize.ts`

### Consequences
- **Stable AI responses:** No more JSON parse errors from invisible chars
- **Consistent validation:** Zod schemas work reliably
- **Trade-off:** Very minimal - removed characters are truly invisible/harmful

### Lessons Learned
PDF text extraction is **not deterministic**. Different tools export PDFs differently. Always sanitize external input.

---

## ADR-004: Zod for Runtime Validation

**Status:** Accepted
**Date:** September 2025
**Context:** AI responses are unpredictable and can break the UI

### Decision
Use Zod schemas to validate all AI responses before passing to frontend.

### Rationale
- **Runtime safety:** TypeScript can't validate AI responses at runtime
- **Clear error messages:** Zod provides detailed validation errors
- **Schema as documentation:** `CVAnalysisSchema` serves as API contract
- **Fail fast:** Invalid responses rejected immediately, not in UI

### Example
```typescript
// Without Zod (dangerous)
const analysis = JSON.parse(aiResponse);
// If AI returns wrong types, app crashes in UI

// With Zod (safe)
const analysis = CVAnalysisSchema.parse(JSON.parse(aiResponse));
// Throws clear error if schema doesn't match
```

### Alternatives Considered
- **Manual validation:** Error-prone, verbose
- **TypeScript only:** No runtime protection
- **JSON Schema:** More verbose, less TypeScript integration

### Consequences
**Pros:**
- Frontend never receives malformed data
- Clear error boundaries
- Self-documenting API contracts

**Cons:**
- Slightly larger bundle size (~14KB)
- Schemas must be kept in sync with prompt expectations

---

## ADR-005: Defensive Prompt Engineering

**Status:** Accepted
**Date:** September 2025 (Day 3)
**Context:** AI responses frequently failed validation during initial testing

### Decision
Use a "defensive" prompt strategy with:
- Explicit character limits on every field
- Full JSON schema shown in prompt
- Strict constraints ("no text before/after JSON")
- Token budget warnings
- Required field declarations

### Philosophy
**This is not elegant prompt engineering.** It's reactive debugging turned into a system.

### Process
1. Test CV analysis
2. Note failures (missing fields, JSON corruption, verbosity)
3. Add constraint to prompt
4. Repeat

### Rationale
- **Validation success rate:** 90%+ after these fixes
- **Predictable output:** AI stays within token limits
- **UI compatibility:** Character limits ensure text fits in components

### Trade-offs
- **Long prompt:** ~600-700 tokens used for structure
- **Less "natural":** Feels rigid compared to conversational prompts
- **Manual iteration:** No automation (pain point)

### Why It Works
From testing:
> "La moindre variation faisait sauter la validation Zod"

Translation: Any deviation from the strict structure broke validation. This prescriptive approach is what survived testing.

### Future Evolution
When/if moving to fine-tuned model:
- Can relax constraints
- Model learns desired output format
- Shorter prompts possible

---

## ADR-006: Multi-Step UI Workflow

**Status:** Accepted
**Date:** September 2025 (Day 4)
**Context:** Need to design user flow for CV upload and analysis

### Decision
Implement a 3-step workflow:
1. **Upload** - PDF file selection and text extraction
2. **Analyze** - Job description input and AI analysis trigger
3. **Results** - Display analysis with PDF preview

### Rationale
- **Progressive disclosure:** Don't overwhelm user with all inputs at once
- **Clear progress:** User knows where they are in the flow
- **Error isolation:** Each step has its own validation/error handling
- **Natural mental model:** Matches user's task flow

### Alternatives Considered
**Single-page form:**
- Pros: Fewer clicks
- Cons: Cluttered, harder to validate, overwhelming

**Why multi-step won:**
- Better UX for complex input (CV + job description)
- Clearer error states
- Opportunity for loading states between steps

### User's Question
> "do you think one page would have been better?"

**Answer:** For this use case, multi-step is appropriate because:
1. CV upload requires file handling (different UX from text input)
2. Analysis has significant latency (5-10 seconds) - needs dedicated loading state
3. Results are complex (scores, suggestions, PDF preview) - deserve full page
4. Error handling is clearer when isolated per step

**However:** For a simpler tool, single-page might work. Trade-offs:
- **Multi-step:** Better for complex flows, clearer states
- **Single-page:** Better for quick edits, power users

---

## ADR-007: pdf-parse vs pdfjs-dist (Both)

**Status:** Accepted
**Date:** September 2025
**Context:** Need PDF text extraction and PDF rendering

### Decision
Use **both** libraries for different purposes:
- **pdf-parse:** Server-side text extraction (API route)
- **pdfjs-dist:** Client-side PDF rendering (preview component)

### Rationale
**pdf-parse:**
- Runs in Node.js (server)
- Simple text extraction
- Fast, reliable
- Used in `/api/parse/pdf`

**pdfjs-dist:**
- Runs in browser
- Full PDF rendering to canvas
- Extracts text with coordinates (for highlighting)
- Used in `PdfPreview` component

**Why not just one?**
- pdf-parse can't render PDFs visually
- pdfjs-dist is overkill for simple text extraction
- Both together = complete solution

### Consequences
- **Bundle size:** Both libraries included (~300KB total)
- **Flexibility:** Can do both server and client-side PDF work
- **No conflict:** Used in different contexts (server vs client)

---

## ADR-008: No Database for MVP

**Status:** Accepted
**Date:** September 2025
**Context:** MVP scope - minimize complexity

### Decision
**Do not** implement database or persistent storage for MVP.

**Everything is ephemeral:**
- CV text lives in client state
- Analysis results stored in client
- No user accounts
- No history

### Rationale
- **Speed:** Ship MVP fast
- **Simplicity:** No database setup, migrations, backups
- **Portfolio focus:** Demonstrate skills, not production ops
- **Cost:** Zero database costs

### Consequences
**Pros:**
- Faster development
- No data privacy concerns (nothing stored)
- Easier to demo (no DB setup needed)

**Cons:**
- Users can't save analyses
- No usage analytics
- Rate limiting resets on restart
- Can't compare CV versions

### Migration Path
For production version:
```sql
-- User accounts
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE,
  created_at TIMESTAMP
);

-- CV storage
CREATE TABLE cvs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  filename TEXT,
  content TEXT,
  created_at TIMESTAMP
);

-- Analysis history
CREATE TABLE analyses (
  id UUID PRIMARY KEY,
  cv_id UUID REFERENCES cvs(id),
  job_description TEXT,
  result JSONB,
  created_at TIMESTAMP
);
```

**Estimated effort:** 2-3 days with Prisma + PostgreSQL

---

## ADR-009: Token Limits (Defensive)

**Status:** Accepted
**Date:** September 2025
**Context:** Need to prevent runaway API costs and incomplete responses

### Decision
Implement multiple token limit safeguards:

**Input truncation:**
- CV text: Max 5000 characters
- Job description: Max 3000 characters

**Model limits:**
- Max total tokens: 12,000
- Max completion tokens: 4,000

**Prompt instruction:**
- AI instructed to stay under 3,800 tokens

**Backend checks:**
- If `finish_reason === 'length'`, return 413 error
- If `usage.total_tokens > 12000`, return 413 error

### Rationale
- **Cost control:** Prevent expensive long responses
- **Quality:** Truncated responses are useless, better to fail cleanly
- **User feedback:** Clear error messages explain the issue

### How Limits Were Chosen

**CV: 5000 chars**
- Typical CV: 2000-4000 characters
- 5000 = ~1500 tokens (leaves room for job description)

**Job description: 3000 chars**
- Typical job posting: 800-2000 characters
- 3000 = ~900 tokens

**Total: ~2400 input tokens + ~700 prompt tokens = ~3100 tokens**
Leaves ~8900 tokens for completion (well under 12k limit)

**Completion: 4000 tokens**
- Typical response: 2500-3500 tokens
- 4000 = buffer for complex analyses

### Has This Been Hit?
From user answers:
> "token har hit"

Yes, token limits were hit during testing. Current constraints prevent this.

---

## ADR-010: French-First UI (i18n Later)

**Status:** Accepted
**Date:** September 2025
**Context:** Developer is French, targeting French job market

### Decision
Build entire UI in French. Plan for internationalization later.

### Rationale
**From user:**
> "I'm french, and that's what we'll do after, input internationalization for english users"

- **Target market:** French job seekers
- **Authenticity:** Natural French phrasing, not translations
- **Priority levels in French:** critique, important, recommandé, optionnel

### Future i18n Plan
```typescript
// 1. Extract all strings to translation files
{
  "fr": {
    "upload.title": "Télécharger votre CV",
    "priority.critique": "Critique"
  },
  "en": {
    "upload.title": "Upload your CV",
    "priority.critique": "Critical"
  }
}

// 2. Update prompts for language
const prompt = getPrompt('cv-analysis', {
  lang: userLocale,
  // ...
});
```

**Estimated effort:** 1-2 days with next-intl or react-i18next

---

## ADR-011: Example CV Included

**Status:** Accepted
**Date:** September 2025
**Context:** Users need a way to test the app without uploading their own CV

### Decision
Include developer's real CV (`public/CV_Louis_Potron_2025.pdf`) as example.

### Rationale
- **Immediate testing:** Users can try the app without finding a test PDF
- **Realistic data:** Real CV shows authentic analysis quality
- **Portfolio showcase:** Demonstrates developer's experience

### Privacy Consideration
This is the developer's real CV - no privacy concerns.

### User Experience
Upload step includes "Use example CV" button → loads Louis's CV automatically.

---

## ADR-012: shadcn/ui for Components

**Status:** Accepted
**Date:** September 2025
**Context:** Need UI component library

### Decision
Use shadcn/ui (Radix UI primitives + Tailwind styling).

### Rationale
- **Copy-paste components:** No heavy dependency
- **Customizable:** Full control over styling
- **Tailwind integration:** Consistent with project styling
- **Modern:** Well-maintained, popular

### Alternatives Considered
- **Material-UI:** Too opinionated, larger bundle
- **Chakra UI:** Good but heavier
- **Headless UI:** Similar but less complete
- **Build from scratch:** Too slow for MVP

---

## Future Decisions to Make

### 1. Authentication Provider
**Options:**
- Next-Auth (open source, flexible)
- Clerk (paid, easier setup)
- Supabase Auth (if using Supabase)
- Auth0 (enterprise, expensive)

### 2. Payment Processing
**For paid tier:**
- Stripe (most popular, best DX)
- Paddle (handles VAT automatically)
- LemonSqueezy (simpler, for SaaS)

### 3. Database Choice
**Options:**
- PostgreSQL + Prisma (flexible, powerful)
- Supabase (PostgreSQL + auth + storage)
- Firebase (real-time, simpler)
- MongoDB (if document model fits better)

### 4. Deployment Platform
**Options:**
- Vercel (Next.js native, easiest)
- Railway (cheaper, good DX)
- Fly.io (more control)
- AWS/GCP (production scale, complex)

---

## Decision Review Process

These ADRs should be reviewed when:
1. **Moving from MVP to production**
2. **User feedback contradicts assumptions**
3. **Technology landscape changes** (e.g., new OpenAI models)
4. **Performance issues emerge**
5. **Cost structure changes**

Document new decisions here with same format:
- Status, Date, Context
- Decision, Rationale, Alternatives
- Consequences, Future Review
