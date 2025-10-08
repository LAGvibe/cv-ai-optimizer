# CV Assist Documentation

> Comprehensive documentation for AI-powered CV optimization

---

## 📚 Documentation Index

### Core Documentation

1. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design and technical architecture
   - Tech stack overview
   - Data flow diagrams
   - Component structure
   - Performance considerations

2. **[API.md](./API.md)** - API endpoints and usage
   - `/api/parse/pdf` - PDF text extraction
   - `/api/analyze-cv` - AI analysis
   - `/api/rate-limit-stats` - Rate limit status
   - Request/response examples
   - Error handling

3. **[PROMPTS.md](./PROMPTS.md)** - AI prompt engineering
   - Prompt structure and evolution
   - Defensive fixing strategies
   - Failure modes and solutions
   - Character limits rationale
   - Lessons learned

4. **[DECISIONS.md](./DECISIONS.md)** - Architecture Decision Records (ADRs)
   - Why GPT-5-mini?
   - In-memory rate limiting
   - Text sanitization approach
   - Zod validation
   - Multi-step UI workflow
   - And more...

5. **[CONTRIBUTING.md](./CONTRIBUTING.md)** - Development guidelines
   - Setup instructions
   - Coding standards
   - Testing guidelines
   - Adding features
   - Release process

6. **[TROUBLESHOOTING.md](./TROUBLESHOOTING.md)** - Common issues and solutions
   - PDF upload problems
   - AI analysis errors
   - Rate limiting issues
   - PDF preview bugs
   - Performance problems

---

## Quick Start

### For Users

1. **Run the app:**
   ```bash
   npm run dev
   ```
   Visit http://localhost:3000

2. **Upload a CV** (or use the example CV)

3. **Enter job description**

4. **Get AI suggestions** with highlighted PDF annotations

### For Developers

1. **Setup:**
   ```bash
   npm install
   cp .env.example .env.local
   # Add OPENAI_API_KEY to .env.local
   npm run dev
   ```

2. **Read:**
   - [ARCHITECTURE.md](./ARCHITECTURE.md) - Understand the system
   - [CONTRIBUTING.md](./CONTRIBUTING.md) - Development workflow

3. **Test:**
   ```bash
   npm test
   npm run test:coverage
   ```

---

## Project Context

### What It Is
A modern web app for AI-powered CV optimization built with:
- Next.js 15 + TypeScript
- OpenAI GPT-5-mini
- Tailwind CSS + shadcn/ui
- Zod validation
- pdf-parse & pdfjs-dist

### What It Does
1. Extracts text from PDF CVs
2. Analyzes CV against job descriptions using AI
3. Provides actionable suggestions with priorities
4. Highlights suggestions directly on PDF
5. Offers copy-paste ready improvements

### Current Status
- **Phase:** MVP (Day 4)
- **Status:** Functional, deployed-ready
- **Tests:** Passing
- **Git:** Clean, ready for deployment

---

## Key Features

### ✅ Implemented

- PDF upload with text extraction
- AI-powered analysis (GPT-5-mini)
- Detailed suggestions with 5 types:
  - `add` - Add missing content
  - `remove` - Remove irrelevant info
  - `improve` - Enhance existing content
  - `rewrite` - Restructure sections
  - `correct` - Fix errors
- Priority levels: critique, important, recommandé, optionnel
- Interactive PDF preview with annotations
- Anchor system (highlights exact locations in PDF)
- Rate limiting (5 requests/30 days per IP)
- Text sanitization (removes invisible characters)
- Zod validation for AI responses
- Retry logic with exponential backoff
- Token limit management
- Example CV included

### 🚧 Planned

- User authentication
- Database storage (CV history, analysis tracking)
- Redis-based rate limiting
- Model selection (GPT-4o, GPT-5-mini, GPT-5)
- In-place PDF editing
- i18n (English support)
- User feedback system
- Automated prompt testing

---

## Documentation Guide

### For New Developers

**Start here:**
1. [ARCHITECTURE.md](./ARCHITECTURE.md) - Understand how it works
2. [CONTRIBUTING.md](./CONTRIBUTING.md) - Set up your environment
3. [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) - Fix common issues

**Then explore:**
- [API.md](./API.md) - Learn the API
- [PROMPTS.md](./PROMPTS.md) - Understand AI interactions
- [DECISIONS.md](./DECISIONS.md) - Why things are the way they are

### For Product/Design

**Focus on:**
1. [DECISIONS.md](./DECISIONS.md) - ADR-006: Multi-step UI
2. [PROMPTS.md](./PROMPTS.md) - Suggestion types & priorities
3. [ARCHITECTURE.md](./ARCHITECTURE.md) - User flows

### For AI/Prompt Engineers

**Must read:**
1. [PROMPTS.md](./PROMPTS.md) - Complete prompt engineering guide
2. [DECISIONS.md](./DECISIONS.md) - ADR-005: Defensive prompting
3. [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) - AI analysis issues

### For DevOps/Deployment

**Key docs:**
1. [ARCHITECTURE.md](./ARCHITECTURE.md) - Deployment considerations
2. [API.md](./API.md) - Environment variables
3. [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) - Environment issues

---

## Project Philosophy

### MVP-First Approach
- **Ship fast** over perfect
- **Iterate** based on feedback
- **Cost-optimized** (GPT-5-mini, in-memory rate limiting)
- **Simple** > complex (no database, no Redis for MVP)

### Defensive Engineering
- **Validate everything** (Zod for AI responses)
- **Sanitize inputs** (remove invisible characters)
- **Limit scope** (token limits, rate limits)
- **Fail gracefully** (clear error messages)

### Documentation Philosophy
From the development process:
> "This wasn't careful planning - it was reactive debugging turned into a system."

These docs capture:
- **What works** (and why)
- **What failed** (and how we fixed it)
- **Lessons learned** (for future work)
- **Context** (for AI assistants working on this project)

---

## Known Limitations

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for full list.

**Key limitations:**
1. Rate limiting resets on server restart
2. No persistent storage (ephemeral state)
3. French-only UI
4. PDF highlighting approximations in complex layouts
5. Single AI model (GPT-5-mini)

---

## Getting Help

### Documentation Issues
If docs are unclear or incomplete:
1. Open an issue: "docs: [description]"
2. Suggest improvements
3. Contribute fixes

### Technical Issues
1. Check [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)
2. Search existing issues
3. Open new issue with debug info

### Questions
1. Read relevant docs above
2. Check [DECISIONS.md](./DECISIONS.md) for "why"
3. Open discussion on GitHub

---

## Contributing to Docs

### Adding New Documentation

**File naming:**
- `UPPERCASE.md` for main docs
- `lowercase.md` for supplementary docs

**Structure:**
- Clear table of contents
- Code examples
- "Why" explanations (not just "what")

**Style:**
- Write for humans AND AI assistants
- Include context and history
- Explain trade-offs
- Link related docs

### Updating Existing Docs

When code changes:
1. Update relevant docs
2. Add changelog entry (if exists)
3. Review cross-references

---

## Acknowledgments

Built by Louis Potron as an MVP portfolio project.

**Tech inspiration:**
- Next.js team for App Router
- Vercel for deployment
- OpenAI for GPT models
- shadcn for UI components

---

## License

See main repository LICENSE file.

---

**Last updated:** 2025-10-08
**Documentation version:** 1.0.0
**Project version:** 0.1.0 (MVP Day 4)
