# ScopeShield

**Turn a vague client request into a clear, verifiable project brief.**

Built solo for CodeAstra India 2026 (Agentic AI track) by Shaikh Aafaque.

- Live app: [https://scopeshield-rust.vercel.app](https://scopeshield-rust.vercel.app)
- Source code: [https://github.com/Aafaqueking/scopeshield](https://github.com/Aafaqueking/scopeshield)

---

## The problem

Freelancers regularly receive requests like "Build a modern website quickly." There is no scope, no deliverable list, no budget, no deadline. They accept the job anyway, and the vagueness turns into unpaid revisions, scope creep and disputes. Task managers assume a scope already exists, and general chatbots fill gaps with plausible guesses.

## What ScopeShield does

A freelancer pastes a client's message. ScopeShield returns a structured brief in which every requirement has one of three labels:

| Label | Meaning |
| --- | --- |
| **Confirmed** | The client stated it clearly. The exact quote from the message is attached. |
| **Unclear** | The client mentioned it, but it is vague (for example "modern", "fast", "like Uber", "flexible budget") or conflicts with something else. |
| **Missing** | Needed to price and plan the work, but the client never provided it. |

It also produces a deliverables checklist, a prioritised list of questions to send to the client, and a shareable brief that quotes the original request.

### Features

- Paste any client message and analyse it in one click
- Original request shown with marked-up text: stated wording underlined, vague wording shaded
- Requirements grouped into Confirmed, Unclear and Missing, each with an explanation
- Server-side quote verification (see below)
- Contradiction detection: a request such as "a one-page website with five separate pages" is flagged as Unclear, with a question asking the client to choose
- Vague budgets ("budget is flexible") are never treated as confirmed and always produce a high-priority budget question
- A start date is not treated as a delivery deadline; a missing deadline is always asked about
- References such as "like Uber" are marked Unclear, with a question about which features are wanted
- Every Unclear and Missing item is guaranteed to get a client question, ordered by priority
- Deliverables checklist you can tick, edit, add to and remove from
- Every item is editable: change wording, change status, add or remove items
- Dashboard summary cards and a completeness ring to track confirmed, unclear, and missing requirements at a glance
- Light, Dark, and System themes that persist across visits
- Responsive layout: mobile bottom navigation and a desktop sidebar
- Copy the client questions or the full brief as Markdown, including the quoted original request
- Three built-in example requests for quick testing
- Input limits, a per-IP rate limit and a clear error message when the AI service is busy
- Automatic fallback to a second free AI provider if the first one fails

## How it avoids hallucination

The model is never trusted. The server checks everything before the user sees it.

1. **Strict schema.** Gemini is called with a JSON response schema, and every reply (from either provider) is validated again with Zod. Free text cannot reach the page.
2. **Evidence rule.** A Confirmed or Unclear item must carry a quote. The server searches for that quote in the client's original message (ignoring case, extra spaces and curly vs straight quotes).
3. **Downgrade, don't trust.** If a quote cannot be found, it is removed. A Confirmed item without a verified quote is moved to Unclear, and the page reports how many quotes were verified.
4. **Exact text only.** The quote shown to the user is cut from the original message, not from the model's output.
5. **Rule-based guards.** Code, not the model, decides that a budget without an amount, or a "like X" reference, cannot stay Confirmed. A missing budget or delivery deadline is added if the model forgets it.
6. **Guaranteed questions.** The server builds the question list from the requirements, so no Unclear or Missing item is left without a question.
7. **Summary check.** If the summary adds platform details the client never wrote (for example "mobile"), it is replaced with the client's own words.
8. **Missing means missing.** Missing items cannot carry quotes. The prompt forbids inventing budgets, deadlines, technologies, features or deliverables.
9. **Prompt-injection resistance.** The client message is wrapped in tags and treated as data. Instructions inside it are ignored.
10. **Temperature 0** for repeatable output.
11. **Fact preservation.** The model is strictly prevented from altering verified live-site details, budgets, or deadlines. Deterministic guard text stays as it is to ensure existing facts are never overwritten by AI generation.

The checks are implemented in `lib/span.ts` and `lib/verify.ts`.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React, TypeScript |
| AI (primary) | Google Gemini API (`gemini-3.5-flash-lite`) with JSON schema output |
| AI (fallback) | Groq API (`openai/gpt-oss-120b`) with JSON mode |
| Validation | Zod |
| Hosting | Vercel (free plan) |

The AI call runs in a Next.js route handler (`app/api/analyze/route.ts`), so there is one deployment, no separate backend, and the API keys never reach the browser.

### Architecture

```
Browser (paste request)
   |  POST /api/analyze
   v
Route handler: validate length, rate limit
   |
   v
lib/llm.ts: Gemini (schema output) -> Zod validation -> fallback to Groq if it fails
   |
   v
lib/verify.ts: quote check, downgrade unverified items, rule-based guards,
               guaranteed questions, vague-word spans
   |
   v
Browser: marked-up request, editable brief, copy buttons
```

### Project structure

```
app/
  api/analyze/route.ts   API endpoint
  layout.tsx, page.tsx   Page and state
  globals.css            Styles
components/              RequestForm, MarkedRequest, RequirementGroup,
                         Deliverables, Questions, BriefPreview, CopyButton,
                         ThemeToggle
lib/
  llm.ts                 Gemini and Groq calls, fallback
  prompt.ts              System prompt
  schema.ts              Zod schema and Gemini response schema
  span.ts                Quote and word matching in the original text
  verify.ts              Server-side verification and guards
  brief.ts               Markdown brief builder
  ratelimit.ts           Simple per-IP limiter
  types.ts               Shared types
```

## Run it locally

Requirements: Node.js 20 or newer and a free Gemini API key from [Google AI Studio](https://aistudio.google.com).

```bash
git clone https://github.com/Aafaqueking/scopeshield.git
cd scopeshield
npm install
```

Create `.env.local` in the project root:

```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# Optional fallback provider (free key from console.groq.com)
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
```

Start the app:

```bash
npm run dev
```

Open http://localhost:3000. To check the production build, run `npm run build`.

## Deploy on Vercel

1. Push the repository to GitHub. `.env.local` is git-ignored; never commit API keys.
2. Import the repository on [vercel.com](https://vercel.com), or deploy from the terminal with `vercel --prod`.
3. Add `GEMINI_API_KEY`, `GEMINI_MODEL` and, optionally, `GROQ_API_KEY` and `GROQ_MODEL` under Project Settings, Environment Variables.
4. Redeploy so the variables take effect, then test the production URL in a private browser window.

## Try it

Paste this and press **Check this request**:

> Hi, I need a modern website for my bakery. It should be fast and easy to use. I want people to be able to order online. Can you start this week?

Expected: "modern", "fast" and "easy to use" are marked Unclear. "Order online" and the bakery are Confirmed. Budget, delivery deadline and the size of the site are listed as Missing, each with a question. Nothing is invented.

Also try: "Build me a one-page website with five separate pages. Make it look professional and SEO friendly." The contradiction is flagged as Unclear.

## Known limitations

- The app uses free AI tiers, so heavy use can hit rate limits. When that happens the page shows a retry message.
- The rate limiter keeps its counts in server memory, so it is a basic protection, not a hard guarantee.
- Requests are sent to a third-party AI service. Do not paste confidential client information.
- Quotes are verified, but explanations and question wording come from the AI and can be imperfect. The freelancer should read and edit the brief before sending it.
- The fallback provider tends to produce longer lists of Missing items and questions than the primary one.
- Items edited by the user are not re-checked against the original text.
- Tested with English requests only.
- Briefs are not saved between visits.

## Planned improvements

1. Client answer loop: paste the client's reply and update the brief, accepting a new Confirmed item only when an exact quote from the reply supports it.
2. Scope-change detector: compare a new client request against the confirmed brief and draft a change-request message.
3. Brief export and history: download a clean PDF of the brief and keep saved briefs between visits.

## Author

Shaikh Aafaque, solo participant, CodeAstra India 2026.