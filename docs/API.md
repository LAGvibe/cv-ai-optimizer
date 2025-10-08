# API Documentation

> **CV Assist API** - Server-side endpoints for PDF processing and AI analysis

---

## Base URL

Development: `http://localhost:3000/api`
Production: `https://your-domain.com/api`

---

## Endpoints

### 1. Parse PDF

Extract text content from an uploaded PDF file.

**Endpoint:** `POST /api/parse/pdf`

**Content-Type:** `multipart/form-data`

**Request Body:**
```
file: File (PDF, max 10MB)
```

**Success Response (200):**
```json
{
  "success": true,
  "text": "Extracted CV text content...",
  "fileName": "CV_John_Doe.pdf",
  "fileSize": 245678,
  "fileType": "application/pdf",
  "textLength": 3542,
  "pages": 2,
  "timestamp": "2025-10-08T12:34:56.789Z"
}
```

**Error Responses:**

**400 - No File Provided**
```json
{
  "error": "Aucun fichier fourni"
}
```

**400 - Invalid File Type**
```json
{
  "error": "Type de fichier non supporté. Format accepté: PDF"
}
```

**400 - File Too Large**
```json
{
  "error": "Fichier trop volumineux. Taille maximum: 10MB"
}
```

**400 - No Text Extracted**
```json
{
  "error": "Impossible d'extraire du texte du PDF. Vérifiez que le fichier contient du texte."
}
```

**500 - Processing Error**
```json
{
  "error": "Erreur lors du traitement du fichier PDF",
  "details": "Specific error message"
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:3000/api/parse/pdf \
  -F "file=@/path/to/cv.pdf"
```

**JavaScript Example:**
```javascript
const formData = new FormData();
formData.append('file', pdfFile);

const response = await fetch('/api/parse/pdf', {
  method: 'POST',
  body: formData,
});

const data = await response.json();
console.log(data.text); // Extracted text
```

---

### 2. Analyze CV

Analyze a CV against a job description using AI.

**Endpoint:** `POST /api/analyze-cv`

**Content-Type:** `application/json`

**Rate Limit:** 5 requests per 15 minutes (per IP address)

**Request Body:**
```json
{
  "cvText": "Complete CV text content (max 5000 chars)",
  "jobDescription": "Job posting description (max 3000 chars)"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "analysis": {
    "score": 75,
    "summary": "Profil solide avec expérience pertinente. Quelques ajustements nécessaires pour améliorer l'impact.",
    "strengths": [
      "5 ans d'expérience en développement web",
      "Maîtrise des technologies requises",
      "Portfolio de projets convaincant"
    ],
    "weaknesses": [
      "Absence de certifications mentionnées",
      "Soft skills peu détaillées"
    ],
    "suggestions": [
      {
        "type": "add",
        "section": "Compétences",
        "text": "React, TypeScript",
        "suggestion": "Ajouter des exemples de projets concrets utilisant React et TypeScript",
        "priority": "important",
        "rationale": "L'offre mentionne spécifiquement ces technologies",
        "impact": "Augmente la pertinence du profil",
        "exactReplacement": "React (3 ans), TypeScript (2 ans) - 5 projets e-commerce déployés",
        "anchor": {
          "quote": "Compétences techniques : React, Node.js",
          "pageHint": 1,
          "sectionHint": "Compétences"
        }
      },
      {
        "type": "correct",
        "section": "Expérience",
        "text": "dévelopement d'applications",
        "suggestion": "Corriger 'dévelopement' → 'développement'",
        "priority": "critique",
        "rationale": "Faute d'orthographe visible",
        "impact": "Améliore le professionnalisme",
        "exactReplacement": "développement d'applications",
        "anchor": {
          "quote": "dévelopement d'applications web",
          "pageHint": 1,
          "sectionHint": "Expérience professionnelle"
        }
      }
    ],
    "missingSkills": ["Docker", "Kubernetes", "CI/CD"],
    "improvementPotential": 25,
    "analysisDate": "2025-10-08T12:34:56.789Z",
    "jobMatch": {
      "technicalMatch": 80,
      "experienceMatch": 75,
      "softSkillsMatch": 60
    },
    "detailedMetrics": {
      "experience": {
        "score": 8,
        "maxScore": 10,
        "comment": "Expérience solide et pertinente pour le poste"
      },
      "education": {
        "score": 7,
        "maxScore": 10,
        "comment": "Formation adaptée, certifications manquantes"
      },
      "softSkills": {
        "score": 6,
        "maxScore": 10,
        "comment": "Soft skills mentionnées mais peu détaillées"
      },
      "technicalSkills": {
        "score": 8,
        "maxScore": 10,
        "comment": "Bon alignement avec les technologies demandées"
      }
    }
  },
  "timestamp": "2025-10-08T12:34:56.789Z",
  "model": "gpt-5-mini",
  "api": "chat.completions",
  "version": "structured-v1"
}
```

**Error Responses:**

**400 - Missing Required Fields**
```json
{
  "error": "CV et description du poste requis"
}
```

**400 - CV Too Short**
```json
{
  "error": "Le CV semble trop court"
}
```

**400 - Job Description Too Short**
```json
{
  "error": "La description du poste semble trop courte"
}
```

**400 - Content Too Long**
```json
{
  "error": "Le CV ou l'offre est trop long(ue). Réduisez la taille."
}
```

**402 - Quota Exceeded**
```json
{
  "error": "Quota dépassé ou limite de taux atteinte."
}
```

**413 - Response Too Large**
```json
{
  "error": "La réponse de l'IA a dépassé 4000 tokens de complétion. Réduisez la taille du CV ou des suggestions, ou relancez."
}
```

**429 - Rate Limit Exceeded**
```json
{
  "error": "Trop de requêtes. Veuillez réessayer dans quelques minutes.",
  "retryAfter": 900
}
```

**500 - API Key Error**
```json
{
  "error": "Vérifiez OPENAI_API_KEY."
}
```

**502 - Invalid JSON Response**
```json
{
  "error": "Réponse JSON invalide du modèle."
}
```

**502 - Validation Error**
```json
{
  "error": "Réponse du modèle inattendue. Merci de réessayer."
}
```

**503 - Model Unavailable**
```json
{
  "error": "Modèle indisponible. Réessayez plus tard ou basculez sur un fallback."
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:3000/api/analyze-cv \
  -H "Content-Type: application/json" \
  -d '{
    "cvText": "John Doe\nDéveloppeur Full Stack\n...",
    "jobDescription": "Nous recherchons un développeur Full Stack avec 3+ ans d'expérience..."
  }'
```

**JavaScript Example:**
```javascript
const response = await fetch('/api/analyze-cv', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    cvText: extractedText,
    jobDescription: userJobDescription,
  }),
});

const { analysis } = await response.json();
console.log(analysis.score); // 75
console.log(analysis.suggestions); // Array of suggestions
```

---

### 3. Rate Limit Stats

Check current rate limit status for the requesting IP.

**Endpoint:** `GET /api/rate-limit-stats`

**Success Response (200):**
```json
{
  "requests": 3,
  "limit": 5,
  "resetTime": "2025-10-08T12:45:00.000Z",
  "remaining": 2
}
```

**cURL Example:**
```bash
curl http://localhost:3000/api/rate-limit-stats
```

---

## Data Types

### Suggestion Types

| Type | Description | Example |
|------|-------------|---------|
| `add` | Add new content | Add missing skills, certifications |
| `remove` | Remove content | Remove outdated or irrelevant info |
| `improve` | Enhance existing content | Make descriptions more impactful |
| `rewrite` | Rewrite section | Restructure for clarity |
| `correct` | Fix errors | Grammar, spelling corrections |

### Priority Levels

| Priority | Description | Urgency |
|----------|-------------|---------|
| `critique` | Critical issues | Must fix (spelling, major gaps) |
| `important` | Important improvements | Should fix (missing key skills) |
| `recommandé` | Recommended | Nice to have (better phrasing) |
| `optionnel` | Optional | Low priority enhancements |

---

## Rate Limiting

### Current Implementation
- **Type**: In-memory (Map-based)
- **Limit**: 5 requests per 15 minutes
- **Scope**: Per IP address
- **Reset**: Automatic after 15 minutes
- **Limitation**: Resets on server restart

### Rate Limit Headers
Currently not implemented. Future enhancement:
```
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 2
X-RateLimit-Reset: 1696771500
```

---

## Retry Logic

The `/api/analyze-cv` endpoint includes automatic retry logic:

- **Max retries**: 3 attempts
- **Backoff strategy**: Exponential (1s, 2s, 4s)
- **Non-retryable errors**:
  - Authentication errors
  - API key issues
  - Quota/billing errors
  - Invalid request errors

**Example retry flow:**
```
Attempt 1: Request → Error (temporary)
  Wait 1 second
Attempt 2: Request → Error (temporary)
  Wait 2 seconds
Attempt 3: Request → Success
  Return result
```

---

## Text Processing

### Sanitization (Applied to all text inputs)

The API automatically sanitizes text to remove problematic characters:

**Removed:**
- Zero-width characters (U+200B, U+200C, U+200D, U+2060, U+FEFF)
- Control characters (U+0000-U+001F)
- HTML/script tags
- Line separators (U+2028, U+2029)

**Normalized:**
- Line endings to `\n`
- Multiple newlines to `\n\n`
- Multiple spaces (when `collapseWhitespace: true`)

**Why?** PDFs from InDesign, Canva, and OCR tools often contain invisible characters that break JSON parsing.

### Truncation

To prevent token limit errors:

- **CV text**: Truncated to 5000 characters if longer
- **Job description**: Truncated to 3000 characters if longer
- Truncation preserves word boundaries

---

## AI Model Details

### GPT-5-mini Configuration

```javascript
{
  model: "gpt-5-mini",
  messages: [{ role: "user", content: prompt }],
  response_format: { type: "json_object" }, // Ensures JSON output
  max_completion_tokens: 4000,
  stream: false
}
```

**Why GPT-5-mini?**
- Cost-effective for MVP
- Fast response times (~2-5 seconds)
- Sufficient quality for structured analysis

**Token Limits:**
- Max total tokens: 12,000
- Max completion tokens: 4,000
- Prompt instructs AI to stay under 3,800 tokens

---

## Error Handling Best Practices

### Client-Side
```javascript
try {
  const response = await fetch('/api/analyze-cv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cvText, jobDescription }),
  });

  if (!response.ok) {
    const error = await response.json();

    // Handle specific errors
    if (response.status === 429) {
      alert('Trop de requêtes. Réessayez dans 15 minutes.');
    } else if (response.status === 402) {
      alert('Quota API dépassé. Contactez l\'administrateur.');
    } else {
      alert(error.error || 'Une erreur est survenue');
    }
    return;
  }

  const { analysis } = await response.json();
  // Use analysis...
} catch (error) {
  console.error('Network error:', error);
  alert('Erreur réseau. Vérifiez votre connexion.');
}
```

---

## Testing the API

### Using the Example CV

The project includes an example CV for testing:

```javascript
// 1. Get the example CV
const response = await fetch('/CV_Louis_Potron_2025.pdf');
const blob = await response.blob();

// 2. Upload it
const formData = new FormData();
formData.append('file', blob, 'CV_Louis_Potron_2025.pdf');

const parseResponse = await fetch('/api/parse/pdf', {
  method: 'POST',
  body: formData,
});

const { text } = await parseResponse.json();

// 3. Analyze it
const analysisResponse = await fetch('/api/analyze-cv', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    cvText: text,
    jobDescription: 'Développeur Full Stack React/Node.js, 3+ ans d\'expérience...',
  }),
});

const { analysis } = await analysisResponse.json();
console.log(analysis);
```

### Using the Test Script

```bash
# Run the included test script
node scripts/run-sample-analysis.mjs
```

---

## Common Issues

### Issue: "Impossible d'extraire du texte du PDF"

**Causes:**
- PDF contains only images (scanned document)
- PDF is encrypted/protected
- PDF has non-standard encoding

**Solutions:**
- Use OCR tools to convert images to text
- Remove PDF protection
- Try re-exporting the PDF

### Issue: "Réponse du modèle inattendue"

**Causes:**
- AI returned malformed JSON
- Response doesn't match Zod schema
- Token limit hit mid-response

**Solutions:**
- Retry the request (automatic retry may succeed)
- Reduce CV/job description length
- Check OpenAI status page

### Issue: Rate limit exceeded

**Causes:**
- More than 5 requests in 15 minutes from same IP

**Solutions:**
- Wait 15 minutes for reset
- Use `/api/rate-limit-stats` to check status
- For production: implement user-based limits instead of IP

---

## Future API Enhancements

1. **Authentication**
   - API keys for clients
   - JWT-based auth
   - User-specific rate limits

2. **Webhooks**
   - Async analysis with webhook callbacks
   - Progress updates

3. **Batch Processing**
   - Analyze multiple CVs at once
   - Compare CV versions

4. **Additional Endpoints**
   - `POST /api/cv-versions` - Save analysis
   - `GET /api/cv-versions/:id` - Retrieve analysis
   - `GET /api/cv-versions/:id/compare` - Compare versions

5. **Model Selection**
   - Allow users to choose AI model
   - Different pricing tiers

---

## References

- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Next.js API Routes](https://nextjs.org/docs/app/building-your-application/routing/route-handlers)
- [Zod Validation](https://zod.dev)
