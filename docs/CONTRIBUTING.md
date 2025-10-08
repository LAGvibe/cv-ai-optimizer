# Contributing Guide

> **CV Assist** - Development guidelines and best practices

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+
- OpenAI API key

### Initial Setup
```bash
# Clone the repository
git clone https://github.com/your-username/cv-assist.git
cd cv-assist

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Add your OpenAI API key to .env.local

# Run development server
npm run dev
```

Visit `http://localhost:3000`

---

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/                # API routes (backend)
│   ├── app/                # Main application pages
│   ├── settings/           # Settings page
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Landing page
├── components/ui/          # Reusable UI components (shadcn)
├── lib/                    # Shared utilities
│   ├── cv-api.ts           # API client
│   ├── prompts.ts          # Prompt templates
│   ├── rate-limit.ts       # Rate limiting
│   ├── sanitize.ts         # Text sanitization
│   └── utils.ts            # Utilities
├── types/                  # TypeScript types & Zod schemas
└── __tests__/              # Test files
```

---

## Development Workflow

### 1. Create a Branch
```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/bug-description
```

### 2. Make Changes
Follow the coding standards below.

### 3. Run Tests
```bash
npm test                # Run all tests
npm run test:watch      # Watch mode
npm run test:coverage   # Coverage report
```

### 4. Lint & Format
```bash
npm run lint            # Check for linting errors
```

### 5. Commit
```bash
git add .
git commit -m "feat: add new suggestion type"
# or
git commit -m "fix: resolve PDF parsing issue"
```

**Commit message format:**
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `test:` Test updates
- `refactor:` Code refactoring
- `style:` Formatting changes
- `chore:` Build/tooling updates

### 6. Push & Create PR
```bash
git push origin feature/your-feature-name
```

Then create a Pull Request on GitHub.

---

## Coding Standards

### TypeScript

**Use strict typing:**
```typescript
// ❌ Bad
function analyzeCV(text: any) {
  return text.length;
}

// ✅ Good
function analyzeCV(text: string): number {
  return text.length;
}
```

**Prefer type inference when obvious:**
```typescript
// ❌ Verbose
const score: number = calculateScore();

// ✅ Clean
const score = calculateScore(); // Type inferred
```

**Use Zod for runtime validation:**
```typescript
// ❌ Manual validation
if (!data.score || typeof data.score !== 'number') {
  throw new Error('Invalid score');
}

// ✅ Zod schema
const result = CVAnalysisSchema.parse(data);
```

### React Components

**Use functional components:**
```typescript
// ✅ Functional component
export function UploadStep({ onNext }: UploadStepProps) {
  const [file, setFile] = useState<File | null>(null);
  // ...
}
```

**Extract complex logic to hooks:**
```typescript
// ✅ Custom hook
function usePdfParsing() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);

  const parse = async (file: File) => {
    setLoading(true);
    // ...
  };

  return { text, loading, parse };
}
```

**Memoize expensive computations:**
```typescript
// ✅ useMemo for derived state
const filteredSuggestions = useMemo(() => {
  return suggestions.filter(s => s.type === activeType);
}, [suggestions, activeType]);
```

### Naming Conventions

**Files:**
- Components: `PascalCase.tsx` (e.g., `UploadStep.tsx`)
- Utilities: `kebab-case.ts` (e.g., `cv-api.ts`)
- Tests: `*.test.ts` or `*.test.tsx`

**Variables:**
- `camelCase` for variables and functions
- `PascalCase` for components and types
- `UPPER_SNAKE_CASE` for constants

```typescript
// ✅ Good naming
const maxFileSize = 10 * 1024 * 1024;
const MAX_SUGGESTIONS = 5;

function calculateScore(cv: CVAnalysis): number {
  // ...
}

type CVAnalysis = {
  score: number;
  // ...
};
```

### Error Handling

**API routes:**
```typescript
try {
  const analysis = await analyzeCV(cvText, jobDescription);
  return NextResponse.json({ success: true, analysis });
} catch (error) {
  console.error('Analysis error:', error);

  // Specific error handling
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Invalid response format' },
      { status: 502 }
    );
  }

  // Generic fallback
  return NextResponse.json(
    { error: 'Analysis failed' },
    { status: 500 }
  );
}
```

**Frontend:**
```typescript
// ✅ Use toast notifications
import { toast } from 'sonner';

try {
  const result = await analyzeCVApi(cvText, jobDescription);
  toast.success('Analysis complete!');
} catch (error) {
  toast.error('Analysis failed. Please try again.');
  console.error(error);
}
```

---

## Testing Guidelines

### Unit Tests

Test individual functions in isolation:

```typescript
// src/lib/__tests__/sanitize.test.ts
import { sanitizeInputText } from '../sanitize';

describe('sanitizeInputText', () => {
  it('removes zero-width characters', () => {
    const input = `Hello\u200BWorld`;
    const result = sanitizeInputText(input);
    expect(result).toBe('HelloWorld');
  });

  it('strips HTML tags', () => {
    const input = 'Before<script>alert("x")</script>After';
    const result = sanitizeInputText(input);
    expect(result).toBe('Before After');
  });
});
```

### Component Tests

Test React components with React Testing Library:

```typescript
// src/components/ui/__tests__/button.test.tsx
import { render, screen } from '@testing-library/react';
import { Button } from '../button';

describe('Button', () => {
  it('renders with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Click me</Button>);
    screen.getByText('Click me').click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
```

### Integration Tests

Test complete workflows:

```typescript
// src/__tests__/integration.test.tsx
describe('CV Analysis Workflow', () => {
  it('completes full analysis', async () => {
    // 1. Upload PDF
    const parseResponse = await fetch('/api/parse/pdf', {
      method: 'POST',
      body: formData,
    });
    const { text } = await parseResponse.json();

    // 2. Analyze CV
    const analysisResponse = await fetch('/api/analyze-cv', {
      method: 'POST',
      body: JSON.stringify({ cvText: text, jobDescription: 'Developer role' }),
    });
    const { analysis } = await analysisResponse.json();

    // 3. Verify results
    expect(analysis.score).toBeGreaterThan(0);
    expect(analysis.suggestions.length).toBeGreaterThan(0);
  });
});
```

### Test Coverage Goals
- **Utilities:** 90%+ coverage
- **API routes:** 80%+ coverage
- **Components:** 70%+ coverage

Run coverage report:
```bash
npm run test:coverage
```

---

## Adding New Features

### Adding a New Suggestion Type

1. **Update Zod schema** (`src/types/cv-analysis.ts`):
```typescript
export const CVSuggestionSchema = z.object({
  type: z.enum(['add', 'remove', 'improve', 'rewrite', 'correct', 'highlight']), // Add 'highlight'
  // ...
});
```

2. **Update suggestion metadata** (`src/app/app/models/suggestions.ts`):
```typescript
export const SUGGESTION_TYPE_META = {
  // ... existing types
  highlight: {
    label: 'Mettre en avant',
    bg: 'var(--color-purple-light)',
    text: 'var(--color-purple-dark)',
    border: 'var(--color-purple)',
  },
} as const;
```

3. **Update prompt** (`prompts/cv-analysis.txt`):
```
"type": "add|remove|improve|rewrite|correct|highlight",
```

4. **Add tests:**
```typescript
it('validates highlight suggestion type', () => {
  const suggestion = {
    type: 'highlight',
    section: 'Compétences',
    // ...
  };
  expect(() => CVSuggestionSchema.parse(suggestion)).not.toThrow();
});
```

### Adding a New API Endpoint

1. **Create route file** (`src/app/api/your-endpoint/route.ts`):
```typescript
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Your logic here

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
```

2. **Add client function** (`src/lib/cv-api.ts`):
```typescript
export async function yourNewApi(params: YourParams) {
  const response = await fetch('/api/your-endpoint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error('API call failed');
  }

  return response.json();
}
```

3. **Add tests** (`src/app/api/__tests__/your-endpoint.test.ts`).

4. **Document in** `docs/API.md`.

---

## Working with AI Prompts

### Modifying the Prompt

**⚠️ Warning:** The prompt is fragile. Changes can break Zod validation.

**Process:**
1. Make small, incremental changes
2. Test with multiple CVs (use example CV + 2-3 others)
3. Check Zod validation success rate
4. Document what worked/failed

**Testing a prompt change:**
```bash
# Run the test script with your prompt
node scripts/run-sample-analysis.mjs
```

### Adding a New Prompt Variable

1. **Add to template** (`prompts/cv-analysis.txt`):
```
Candidate name: {{candidateName}}
```

2. **Update prompt loader** (`src/lib/prompts.ts`):
```typescript
const prompt = getPrompt('cv-analysis', {
  cvText: sanitizedCV,
  jobDescription: sanitizedJob,
  analysisDate: new Date().toISOString(),
  candidateName: extractedName, // New variable
});
```

3. **Test thoroughly** - ensure AI still returns valid JSON.

---

## Styling Guidelines

### Tailwind CSS

**Use CSS variables for theming:**
```tsx
<div
  className="p-4 rounded-xl border"
  style={{
    borderColor: 'var(--earth-border)',
    backgroundColor: 'var(--earth-surface)',
  }}
>
```

**Prefer Tailwind utilities:**
```tsx
// ✅ Good
<div className="flex items-center gap-4 p-6">

// ❌ Avoid inline styles when Tailwind exists
<div style={{ display: 'flex', gap: '16px', padding: '24px' }}>
```

**Use semantic class names:**
```tsx
// ✅ Good
<h1 className="text-2xl font-bold heading-gradient">

// ❌ Bad
<h1 className="text-[24px] font-[700]">
```

---

## Performance Best Practices

### Frontend

**Memoize expensive computations:**
```typescript
const highlightByKey = useMemo(() => {
  const map = new Map();
  allHighlights.forEach(h => map.set(h.key, h));
  return map;
}, [allHighlights]);
```

**Use callbacks for event handlers:**
```typescript
const handleClick = useCallback(() => {
  // Handler logic
}, [dependencies]);
```

**Lazy load large components:**
```typescript
const PdfPreview = lazy(() => import('./components/pdf/PdfPreview'));
```

### Backend

**Truncate inputs early:**
```typescript
// Truncate before sending to API
const safeCvText = cvText.slice(0, MAX_CV_CHARS);
```

**Use retry logic for transient errors:**
```typescript
await retryWithBackoff(async () => {
  return await openai.chat.completions.create(/*...*/);
});
```

---

## Common Pitfalls

### 1. Forgetting to Sanitize Input
```typescript
// ❌ Dangerous
const analysis = await analyzeCV(rawPdfText, jobDescription);

// ✅ Safe
const cleanedText = sanitizeInputText(rawPdfText);
const analysis = await analyzeCV(cleanedText, jobDescription);
```

### 2. Not Validating AI Responses
```typescript
// ❌ Trusting AI blindly
const analysis = JSON.parse(aiResponse);

// ✅ Validate with Zod
const analysis = CVAnalysisSchema.parse(JSON.parse(aiResponse));
```

### 3. Ignoring Rate Limits
```typescript
// ❌ No rate limiting
export async function POST(request: NextRequest) {
  return await analyzeCV(/*...*/);
}

// ✅ With rate limiting
export const POST = withRateLimit(async (request: NextRequest) => {
  return await analyzeCV(/*...*/);
});
```

### 4. Hardcoding Strings
```typescript
// ❌ Hardcoded
<button>Télécharger le CV</button>

// ✅ Prepared for i18n
const t = useTranslations();
<button>{t('upload.button')}</button>
```

---

## Debugging

### Enable Verbose Logging

Add to `.env.local`:
```
NODE_ENV=development
DEBUG=true
```

Check console for:
- API request/response logs
- Token usage stats
- Zod validation errors

### Common Issues

**Issue: "Réponse du modèle inattendue"**
- Check console for Zod validation error details
- AI response didn't match schema
- Try reducing CV/job description length

**Issue: PDF parsing fails**
- Check if PDF contains actual text (not just images)
- Try re-exporting PDF
- Check for encryption/password protection

**Issue: Rate limit hit immediately**
- Server may have restarted recently
- Check `/api/rate-limit-stats` for status
- Wait 15 minutes for reset

---

## Release Process

### Preparing a Release

1. **Update version** in `package.json`:
```json
{
  "version": "0.2.0"
}
```

2. **Run full test suite:**
```bash
npm test
npm run lint
npm run build
```

3. **Update CHANGELOG.md** (if exists).

4. **Create git tag:**
```bash
git tag -a v0.2.0 -m "Release v0.2.0"
git push origin v0.2.0
```

### Deployment

**Vercel (recommended):**
```bash
npm run build
vercel --prod
```

**Environment variables to set:**
- `OPENAI_API_KEY`
- `NODE_ENV=production`

---

## Getting Help

### Resources
- **Documentation:** Check `/docs` folder
- **Issues:** Open a GitHub issue
- **Discussions:** Use GitHub Discussions

### Questions?
Open an issue with:
- What you're trying to do
- What you've tried
- Error messages/screenshots
- Relevant code snippets

---

## Code of Conduct

### Be Respectful
- Respectful feedback
- Assume good intentions
- Help newcomers

### Quality Standards
- Write tests for new features
- Follow coding standards
- Document complex logic

---

## License

This project is private/portfolio. See LICENSE file for details.
