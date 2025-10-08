# Troubleshooting Guide

> **CV Assist** - Common issues and their solutions

---

## PDF Upload Issues

### Issue: "Impossible d'extraire du texte du PDF"

**Symptoms:**
- PDF uploads successfully but extraction fails
- Error message: "Impossible d'extraire du texte du PDF"

**Common Causes:**

1. **PDF contains only images (scanned document)**
   - **Check:** Open PDF, try to select text. If you can't, it's an image.
   - **Solution:** Use OCR software to convert to text-based PDF:
     - Adobe Acrobat: Tools → Scan & OCR
     - Online: [OCR.space](https://ocr.space/), [Smallpdf OCR](https://smallpdf.com/ocr-pdf)

2. **PDF is encrypted/password-protected**
   - **Check:** Try opening PDF - does it ask for a password?
   - **Solution:** Remove password protection:
     ```bash
     # Using qpdf
     qpdf --password=YOUR_PASSWORD --decrypt input.pdf output.pdf
     ```

3. **PDF has non-standard encoding**
   - **Check:** File created by unusual software or converted from another format
   - **Solution:** Re-export PDF from original source with standard settings

4. **PDF is corrupted**
   - **Check:** Does PDF open correctly in other viewers?
   - **Solution:** Try re-downloading or re-exporting the file

---

### Issue: "Type de fichier non supporté"

**Symptoms:**
- Upload rejected immediately
- Error: "Type de fichier non supporté. Format accepté: PDF"

**Causes:**
- File is not a PDF (e.g., `.doc`, `.docx`, `.txt`)
- File has `.pdf` extension but is actually a different format

**Solution:**
```bash
# Check actual file type (Linux/Mac)
file your-cv.pdf

# Should output: "PDF document, version X.X"
# If not, convert to real PDF
```

**Conversion options:**
- Word/Google Docs: File → Download → PDF
- LibreOffice: Export as PDF
- Online converters: [CloudConvert](https://cloudconvert.com/)

---

### Issue: "Fichier trop volumineux"

**Symptoms:**
- Upload fails
- Error: "Fichier trop volumineux. Taille maximum: 10MB"

**Solution:**

1. **Compress PDF:**
   ```bash
   # Using Ghostscript
   gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook \
      -dNOPAUSE -dQUIET -dBATCH \
      -sOutputFile=output.pdf input.pdf
   ```

2. **Online compression:**
   - [Smallpdf Compress](https://smallpdf.com/compress-pdf)
   - [ILovePDF Compress](https://www.ilovepdf.com/compress_pdf)

3. **Reduce image quality** in your PDF editor before export

4. **Remove unnecessary pages** if CV is multi-page but some pages are blank

---

### Issue: Extracted text has weird characters

**Symptoms:**
- Text extraction works but contains `�`, `???`, or random symbols
- Sections of text are jumbled

**Causes:**
- PDF uses non-standard fonts
- Character encoding issues
- Scanned PDF with poor OCR

**Solution:**
1. **Re-export PDF** with embedded fonts:
   - In Word: File → Save As → PDF → Options → "Embed fonts"
   - In Adobe: Export → PDF → Settings → "Embed all fonts"

2. **Use standard fonts:**
   - Arial, Helvetica, Times New Roman
   - Avoid decorative/custom fonts

3. **If from scan:** Re-run OCR with better quality settings

---

## AI Analysis Issues

### Issue: "Réponse du modèle inattendue. Merci de réessayer."

**Symptoms:**
- Analysis fails after processing
- Error: "Réponse du modèle inattendue"

**Causes:**
1. AI returned malformed JSON
2. Response doesn't match expected schema
3. Token limit hit mid-response
4. Invisible characters in input

**Solutions:**

**Step 1: Retry**
- Simply try again - AI responses vary

**Step 2: Reduce input length**
```typescript
// If CV is very long, trim it
const shorterCV = cvText.slice(0, 4000); // ~4000 chars max
```

**Step 3: Simplify job description**
- Remove extra details, formatting, etc.
- Focus on core requirements

**Step 4: Check browser console**
- Open DevTools (F12)
- Look for detailed Zod validation errors
- Share error details in issue report

**Developer fix:**
```bash
# Check if sanitization is working
node -e "
const { sanitizeInputText } = require('./src/lib/sanitize');
const fs = require('fs');
const text = fs.readFileSync('problematic-cv.txt', 'utf-8');
console.log(sanitizeInputText(text));
"
```

---

### Issue: "Quota dépassé ou limite de taux atteinte"

**Symptoms:**
- Error: "Quota dépassé ou limite de taux atteinte"
- HTTP 402 status code

**Causes:**
1. **OpenAI API quota exceeded**
   - Monthly billing limit reached
   - No credits remaining

2. **OpenAI rate limit hit**
   - Too many requests to OpenAI API (their limit, not ours)

**Solutions:**

1. **Check OpenAI account:**
   - Visit [OpenAI Platform](https://platform.openai.com/account/billing)
   - Check usage and limits
   - Add credits if needed

2. **Wait and retry:**
   - If rate limit (not quota), wait 1 minute and retry

3. **Contact admin** if this is a shared/team API key

---

### Issue: "Trop de requêtes. Veuillez réessayer dans quelques minutes."

**Symptoms:**
- Error after 5 requests
- HTTP 429 status code

**Cause:**
- Hit application rate limit (5 requests per 15 minutes per IP)

**Solutions:**

1. **Wait 15 minutes** for rate limit to reset

2. **Check current status:**
   ```bash
   curl http://localhost:3000/api/rate-limit-stats
   ```

   Response:
   ```json
   {
     "requests": 5,
     "limit": 5,
     "resetTime": "2025-10-08T13:00:00.000Z",
     "remaining": 0
   }
   ```

3. **For developers:**
   - Restart server to reset rate limit (in-memory storage)
   - Or temporarily increase limit in `src/lib/rate-limit.ts`:
     ```typescript
     const MAX_REQUESTS = 10; // Increase from 5
     ```

---

### Issue: "Le CV ou l'offre est trop long(ue)"

**Symptoms:**
- Error: "Le CV ou l'offre est trop long(ue). Réduisez la taille."
- HTTP 400 status code

**Cause:**
- CV text > 5000 characters
- Job description > 3000 characters
- Combined input exceeds token limits

**Solutions:**

1. **Trim CV:**
   - Remove older/irrelevant experience
   - Condense bullet points
   - Remove excessive whitespace

2. **Simplify job description:**
   - Extract key requirements only
   - Remove company background, benefits, etc.
   - Focus on: role, skills, experience needed

3. **Check character count:**
   ```javascript
   console.log('CV length:', cvText.length);
   console.log('JD length:', jobDescription.length);
   ```

---

### Issue: Analysis returns very generic suggestions

**Symptoms:**
- Suggestions like "Add more details"
- No specific examples or quotes
- Low relevance to job description

**Causes:**
1. Job description too vague
2. CV lacks specific details
3. AI couldn't find good matches

**Solutions:**

1. **Improve job description:**
   ```
   ❌ Bad: "Looking for a developer"

   ✅ Good: "Looking for a React developer with 3+ years experience,
   TypeScript knowledge, and experience building e-commerce platforms"
   ```

2. **Add context to CV:**
   - Include specific technologies used
   - Add metrics (e.g., "improved performance by 30%")
   - Mention relevant projects

3. **Try again:**
   - AI responses vary - retry may give better results

---

## PDF Preview Issues

### Issue: PDF doesn't render (blank page)

**Symptoms:**
- Results page shows blank where PDF should be
- No error message

**Causes:**
1. **PDF URL is invalid**
2. **CORS issue** (if PDF hosted externally)
3. **pdfjs-dist worker not loading**

**Solutions:**

1. **Check browser console** (F12) for errors

2. **Verify PDF URL:**
   ```javascript
   // In DevTools console
   fetch(pdfUrl).then(r => console.log('PDF status:', r.status));
   ```

3. **Clear browser cache:**
   - Hard refresh: Ctrl+Shift+R (Windows) / Cmd+Shift+R (Mac)

4. **Check PDF worker:**
   ```javascript
   // Should log worker URL
   console.log(GlobalWorkerOptions.workerSrc);
   ```

---

### Issue: Highlights don't align with PDF text

**Symptoms:**
- Suggestion highlights appear in wrong location
- Annotations overlap or miss target text

**Causes:**
1. **PDF has complex layout** (multi-column, text boxes)
2. **Text extraction order differs from visual order**
3. **Anchor quote not found exactly**

**Solutions:**

1. **Check suggestion confidence:**
   - Look for "Position: Page X • Approximation"
   - "Approximation" means fallback positioning was used

2. **Verify anchor quote exists:**
   - Open PDF in viewer
   - Search (Ctrl+F) for the anchor quote
   - If not found exactly, AI may have paraphrased

3. **For developers - improve matching:**
   ```typescript
   // In PdfPreview.tsx, try adjusting normalization
   const normalizeSnippet = (snippet: string): string =>
     snippet
       .normalize("NFD")
       .replace(/\p{Diacritic}/gu, "")
       .toLowerCase()
       .replace(/\s+/g, " ")
       .trim();
   ```

---

### Issue: "Chargement du PDF en cours..." never completes

**Symptoms:**
- Loading message persists indefinitely
- PDF never appears

**Causes:**
1. **Large PDF file** (many pages, high resolution)
2. **Network issue**
3. **PDF is corrupted**

**Solutions:**

1. **Wait longer** (large PDFs take 30+ seconds)

2. **Check network tab** in DevTools:
   - Look for PDF request
   - Check if it completes successfully

3. **Try smaller PDF:**
   - Export CV with lower image quality
   - Reduce page count if multi-page

4. **Reload page:**
   - Sometimes helps with transient errors

---

## Development Issues

### Issue: "OPENAI_API_KEY is not set"

**Symptoms:**
- Error on server startup or first API call
- Message: "Vérifiez OPENAI_API_KEY"

**Solution:**

1. **Create `.env.local`:**
   ```bash
   cp .env.example .env.local
   ```

2. **Add your API key:**
   ```
   OPENAI_API_KEY=sk-proj-...your-key-here
   ```

3. **Restart dev server:**
   ```bash
   npm run dev
   ```

4. **Verify it's loaded:**
   ```javascript
   // In an API route
   console.log('API key starts with:', process.env.OPENAI_API_KEY?.slice(0, 10));
   ```

---

### Issue: Tests failing with "fetch is not defined"

**Symptoms:**
- Jest tests fail with `ReferenceError: fetch is not defined`

**Cause:**
- Node.js < 18 doesn't have built-in fetch

**Solutions:**

1. **Upgrade Node.js:**
   ```bash
   node --version  # Should be 18+
   ```

2. **Mock fetch in tests:**
   ```typescript
   // jest.setup.js
   global.fetch = jest.fn();
   ```

3. **Use node-fetch:**
   ```bash
   npm install --save-dev node-fetch@2
   ```

---

### Issue: Build fails with TypeScript errors

**Symptoms:**
- `npm run build` fails
- TypeScript compilation errors

**Solutions:**

1. **Clear build cache:**
   ```bash
   rm -rf .next
   npm run build
   ```

2. **Check TypeScript version:**
   ```bash
   npx tsc --version
   # Should be 5.x
   ```

3. **Regenerate types:**
   ```bash
   npm run dev
   # Let Next.js regenerate types, then try build again
   ```

---

### Issue: Module not found errors

**Symptoms:**
- Import statements fail
- "Cannot find module '@/...' "

**Solution:**

1. **Clear node_modules:**
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

2. **Check import paths:**
   ```typescript
   // ✅ Correct (using @/ alias)
   import { sanitize } from '@/lib/sanitize';

   // ❌ Wrong
   import { sanitize } from '../../lib/sanitize';
   ```

3. **Verify tsconfig.json paths:**
   ```json
   {
     "compilerOptions": {
       "paths": {
         "@/*": ["./src/*"]
       }
     }
   }
   ```

---

## Performance Issues

### Issue: Analysis takes very long (30+ seconds)

**Symptoms:**
- "Analyzing..." spinner for extended time
- Eventually completes but very slow

**Causes:**
1. **Large input** (long CV + detailed job description)
2. **OpenAI API latency**
3. **Network issues**

**Solutions:**

1. **Reduce input size** (see "CV trop long" above)

2. **Check OpenAI status:**
   - Visit [status.openai.com](https://status.openai.com/)
   - Check for API outages

3. **Check network:**
   ```bash
   curl -w "@curl-format.txt" https://api.openai.com/v1/models
   ```

4. **For developers - add timeout:**
   ```typescript
   const controller = new AbortController();
   const timeout = setTimeout(() => controller.abort(), 30000); // 30s

   await fetch('/api/analyze-cv', {
     signal: controller.signal,
     // ...
   });
   ```

---

### Issue: Page is slow/laggy with many suggestions

**Symptoms:**
- UI feels sluggish
- Scrolling is janky
- Especially with 10+ suggestions

**Causes:**
- Too many DOM elements (highlights, tooltips)
- Expensive re-renders
- PDF rendering + highlights combined

**Solutions:**

1. **Limit suggestions in prompt:**
   ```
   Suggestions ≤ 5 éléments  # Already in prompt
   ```

2. **For developers - virtualization:**
   ```typescript
   // Consider using react-window for suggestion list
   import { FixedSizeList } from 'react-window';
   ```

3. **Hide annotations when not needed:**
   - Use the "Masquer les annotations" button

---

## Environment Issues

### Issue: Different behavior in production vs development

**Symptoms:**
- Works locally but not on Vercel/deployed site
- Or vice versa

**Common Causes:**

1. **Environment variables missing:**
   - Check Vercel dashboard → Settings → Environment Variables
   - Make sure `OPENAI_API_KEY` is set

2. **Build-time vs runtime:**
   - Some code runs at build time (static), some at runtime
   - Check which phase your code runs in

3. **Different Node.js versions:**
   ```json
   // package.json - specify engine
   {
     "engines": {
       "node": ">=18.0.0"
     }
   }
   ```

---

## Getting More Help

### Before Opening an Issue

Collect this information:

1. **Environment:**
   - OS: Windows/Mac/Linux
   - Browser: Chrome/Firefox/Safari + version
   - Node.js version: `node --version`

2. **Steps to reproduce:**
   - Exact sequence that triggers the issue
   - Can you reproduce with the example CV?

3. **Error messages:**
   - Full error text
   - Browser console errors (F12)
   - Server logs (if backend issue)

4. **Screenshots:**
   - Especially helpful for UI issues

### Where to Get Help

1. **Check existing issues:** [GitHub Issues](https://github.com/your-repo/issues)
2. **Read documentation:** `/docs` folder
3. **Open a new issue:** Include info above

### Debug Mode

Enable verbose logging:

**`.env.local`:**
```
NODE_ENV=development
DEBUG=true
```

Check console for:
- Detailed API logs
- Token usage statistics
- Zod validation error details
- PDF parsing information

---

## Known Limitations

These are **expected limitations**, not bugs:

1. **Rate limiting resets on server restart**
   - In-memory storage
   - Will persist with Redis in future

2. **No persistent storage**
   - Analyses are not saved
   - Refresh = lose data
   - Future: database + user accounts

3. **French-only UI**
   - i18n planned for future

4. **PDF approximations**
   - Complex PDF layouts may have imperfect highlighting
   - Fallback positioning used when exact match fails

5. **Single model choice**
   - GPT-5-mini only
   - Future: user-selectable models

---

## Emergency Contacts

**For critical production issues:**
- Check API key balance: [OpenAI Dashboard](https://platform.openai.com/account/usage)
- Check server status: Vercel/hosting dashboard
- Check OpenAI status: [status.openai.com](https://status.openai.com/)

**For development help:**
- Open GitHub issue
- Include debug info from above
