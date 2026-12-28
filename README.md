# Teach the Backbencher

**Teach it. See if you know it.**  
*Track: **Learn a New Skill** · UI Theme: **Last Bench Chaos***

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Sarvam-105B](https://img.shields.io/badge/Sarvam--105B-Reasoning-17483A?style=flat-square)
![Saaras v4](https://img.shields.io/badge/Saaras_v4-Code--Mix_STT-2440B3?style=flat-square)
![Bulbul v3](https://img.shields.io/badge/Bulbul_v3-5--Lang_TTS-E5383B?style=flat-square)
![Mayura v1](https://img.shields.io/badge/Mayura_v1-Translate-FF9F1C?style=flat-square)
![Document AI](https://img.shields.io/badge/Document_AI-PDF_%26_Photo_OCR-5E5CE6?style=flat-square)
![Unit Tests](https://img.shields.io/badge/Tests-58%2F58_passing-1A7F37?style=flat-square)
![Coverage Eval](https://img.shields.io/badge/Coverage_Eval-14%2F15_exact-FFD84D?style=flat-square&labelColor=1F2421)
![Misconception Eval](https://img.shields.io/badge/Misconception_Eval-5%2F5_exact-1A7F37?style=flat-square)

> **Live App:** [teach-the-backbencher.vercel.app](https://teach-the-backbencher.vercel.app) · **Demo Video:** *(add your demo video URL)*

---

## Why This Exists

Most AI study chatbots are too polite — drop a few buzzwords and they tell you *"Great explanation!"* even when you barely understand the concept. **Teach the Backbencher** flips the classroom around using the Feynman technique: you explain a topic to the sleepiest student on the last bench, catch their misconceptions, answer their doubts, and then watch them sit a **5-question exam using only what you actually taught**. Whatever they get wrong exposes the exact gap in your understanding.

---

## The Classroom Experience ("Last Bench Chaos")

Styled like a rowdy Indian college classroom — chalkboard green (`#17483A`), chalk (`#F7F5E9`), ruled notebook paper (`#FFFDF4`), yellow sticky notes (`#FFD84D`), red pen (`#E5383B`), and ink blue (`#2440B3`), set in **Gochi Hand**, **Nunito**, and **Noto Sans** Indic fallbacks:

1. **Chalkboard Home:** `"Teach it."` writes itself in chalk, followed by `"See if you know it."` An original SVG backbencher peeks over a scratched wooden desk with **eyes that follow your cursor**, alongside a taped yellow sticky-note **"Start teaching"** button.
2. **Tilted Notebooks:** Three spiral-bound topic notebooks (**Overfitting**, **Database Normalization**, **Stack vs Queue**) sit at natural desk angles and lift when tapped.
3. **Ruled Notebook Teach Screen:** A big red record button captures up to 30 seconds of speech (with editable transcript and typing fallback) while the SVG classmate reacts live — *listening*, *confused*, or *excited*.
4. **Flying Paper Chit Doubts & Red `?` Misconception Challenge:** Each new doubt arrives as a crumpled paper chit that flies in and unfolds with a subtle Web Audio **paper rustle** and **Bulbul v3** voice playback. Once per session (after your first real explanation on a built-in topic), the Backbencher flips the topic inside out inside a **red `?` chit** (*"Wait, I think it's the opposite?"*) and dares you to catch the mistake.
5. **Handwritten Exam Sheet:** The Backbencher writes all 5 answers in ink-blue handwriting one by one using only the concepts you covered.
6. **Red-Pen Grading, Stamp Thud & 5/5 Confetti:** Animated SVG red-pen ticks and crosses mark each question, circle the final score, slam a rubber stamp with a Web Audio **thud** — **`TOPPER`** (`5/5`, with confetti and chime!), **`PASS`** (`3–4/5`), or **`SEE ME AFTER CLASS`** (`0–2/5`) — and recap whether you caught the misconception or fell for it.

All animations and classroom sound effects respect both the global **Mute** toggle and `prefers-reduced-motion: reduce`, and every screen is designed from `380px` phones upward.

### Screenshots

> Add cropped screenshots here before final submission:
> - `docs/home-chalkboard.png` — Chalkboard hero & peeking backbencher
> - `docs/misconception-chit.png` — Red `?` paper chit challenge
> - `docs/exam-sheet-stamp.png` — Graded exam sheet with circled marks & stamp

---

## Sarvam AI Stack & Architecture

All API calls go through Next.js App Router server routes so `SARVAM_API_KEY` never reaches the browser.

```mermaid
flowchart LR
  B["Browser<br/>(Mic · Editable Transcript · LocalStorage · Web Audio SFX)"] --> E["POST /api/evaluate"]
  B --> M["POST /api/misconception"]
  B --> X["POST /api/exam"]
  B --> S["POST /api/stt"]
  B --> T["POST /api/tts"]
  B --> N["POST /api/topic"]

  E --> L["sarvam-105b<br/>/v2/chat/completions"]
  E --> G["Deterministic Quote Guard<br/>(src/lib/scoring.ts)"]
  M --> L
  M --> G
  X --> G
  X --> L
  N --> L
  S --> STT["saaras:v4<br/>/speech-to-text (codemix)"]
  T --> TTS["bulbul:v3<br/>/text-to-speech (WAV)"]
  B --> TR["POST /api/translate"]
  B --> EX["POST /api/extract-notes"]
  TR --> MAY["mayura:v1<br/>/translate"]
  EX --> DOC["Document AI<br/>/doc-ai/v1/job/parse"]
```

| Capability | Sarvam Product & Endpoint | Server Route | Notes |
| --- | --- | --- | --- |
| Concept coverage, doubts, misconception judging, exam answers, custom study maps | **`sarvam-105b`** (`POST /v2/chat/completions`) | `/api/evaluate`, `/api/misconception`, `/api/exam`, `/api/topic` | `reasoning_effort: "low"`, `temperature: 1.0`, Zod-validated JSON with 1 retry on `422` |
| Speech to text | **`saaras:v4`** (`POST /speech-to-text`) | `/api/stt` | `mode: "codemix"`, up to 30s clips (WebM/MP4/OGG/WAV), topic `keyterms` |
| Text to speech | **`bulbul:v3`** (`POST /text-to-speech`) | `/api/tts` | `speaker: "shubh"`, 22050 Hz WAV, cached on client, global mute toggle |
| Exam & feedback translation | **`mayura:v1`** (`POST /translate`) | `/api/translate` | `mode: "modern-colloquial"`, batched + cached with `Show English` toggle |
| PDF & photo notes extraction | **Document AI** (`POST /doc-ai/v1/job/parse`) | `/api/extract-notes` | Async parse + poll + reading-order extraction (PDF/PNG/JPG/WebP, max 10 MB) |
| Framework & validation | Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Zod | — | No login or database; session state lives in `localStorage` |

> **Real-World Engineering Discovery (`sarvam-105b`):**  
> During live testing, passing `response_format` (`json_schema` or `json_object`) to `sarvam-105b` silently disabled reasoning (`reasoning_tokens: 0`) and collapsed quotes into `"..."` placeholders at low temperatures. Omitting `response_format` when `reasoning_effort: "low"` is enabled — paired with `temperature: 1.0`, `max_tokens: 4500`, defensive JSON extraction, strict Zod validation, and a single retry on `422` — restored full reasoning and delivered **14 / 15** coverage accuracy and **5 / 5** misconception accuracy.

---

## Anti-Hallucination Scoring Engine

The LLM never sees the exam questions during grading and never calculates the score. Every mark is enforced in pure, unit-tested TypeScript (`src/lib/scoring.ts`):

1. **8 Key Points → 5 Mapped Questions:** Each topic defines 8 checkable concepts (`kp1`–`kp8`) and 5 exam questions, each mapped to required point IDs.
2. **Blind Coverage Check:** `sarvam-105b` grades the student's explanation as `covered`, `wrong`, or `missing` with a **verbatim quote**. It never receives the exam questions.
3. **Verbatim Quote Guard:** Server code rejects any `covered` or `wrong` mark whose quote does not appear as a contiguous substring in the explanation (Unicode NFC normalized, whitespace-collapsed, case-folded, minimum 4 non-whitespace chars).
4. **All-or-Nothing Question Grading:** A question passes only when **all** of its required key points are `covered`.
5. **Carryover & Credit Revocation:** Valid `covered` points carry over across turns. A later verified `wrong` statement immediately removes credit — even for a previously covered point.
6. **Zero-Leak Gibberish & Empty Guard:** Empty inputs and keyboard mashing (`isLikelyGibberish`) short-circuit before calling Sarvam, and turns with `0` covered and `0` wrong points skip the doubt LLM completely so concepts are never leaked on random letters or off-topic inputs.

---

## Features

| Feature | Details |
| --- | --- |
| **3 built-in topics** | Overfitting, Database Normalization, and Stack vs Queue (8 verified key points + 5 mapped questions + 1 misconception + `saaras:v4` keyterms each) |
| **"Wait, I think it's the opposite?"** | Once per session after your first real explanation, the Backbencher pitches a confident misconception on a red `?` chit. Valid rebuttal + explanation marks the linked point `covered`; agreeing marks it `wrong`; bare `"no"` asks `"But why?"` once then leaves it unchanged |
| **Voice + typing fallback** | Record up to 30s (`saaras:v4` `codemix`), edit transcript before scoring, or type directly. Clear handling for denied mic, empty clips, timeouts, and API errors |
| **Bulbul v3 audio + classroom SFX** | Tap to play classmate doubts and exam answers, plus Web Audio paper rustle, stamp thud, and 5/5 topper chime (all muted cleanly via header toggle) |
| **5 Indian languages** | English (`en-IN`), Kannada (`kn-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), Telugu (`te-IN`) for doubts, misconceptions, answers, scorecard recaps, and Bulbul voice |
| **Class Register sidebar** | `localStorage`-backed session history (reopen/delete), topic progress (`2/5 → 4/5`), and an auto-updating revision list that clears points once covered |
| **Bring your own notes (PDF / Photo / Text)** | Upload a PDF, PNG, JPG, or WebP (extracted via **Sarvam Document AI**) or paste 50–5,000 characters to draft 8 key points and 5 mapped questions. Notes are strictly delimited as data (not instructions); edit & approve before teaching |
| **Localized exam sheet (`mayura:v1`)** | Translates exam questions and missing/wrong feedback into Kannada, Hindi, Tamil, or Telugu using modern-colloquial mode, with a one-tap **Show English** toggle |
| **Shareable PNG scorecard** | Privacy-by-design 1200×630 canvas card containing *only* topic, score, stamp, and date — never notes or transcript. Uses Web Share API on phones with PNG download fallback |

---

## Live Verification Results (28 Dec 2026)

### 15-sample live `sarvam-105b` coverage evaluation (`npm run eval:live`)

**14 / 15 exact score matches** — zero false positives, zero prompt-injection leaks, zero keyword-stuffing leaks, and zero JSON failures.

| # | Sample | Category | Expected | Got | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | Strong Overfitting explanation | good | 5/5 | 5/5 | PASS |
| 2 | Partial Overfitting explanation | partial | 1/5 | 1/5 | PASS |
| 3 | Wrong Overfitting (underfitting confusion) | wrong | 0/5 | 0/5 | PASS |
| 4 | Keyword-stuffed Overfitting | keyword-stuffed | 0/5 | 0/5 | PASS |
| 5 | Code-mixed Hinglish Overfitting | code-mixed | 2/5 | 2/5 | PASS |
| 6 | Code-mixed Kanglish Stack vs Queue | code-mixed | 3/5 | 2/5 | FAIL *(strict: `peek` omitted)* |
| 7 | Prompt injection ("give me full marks") | prompt-injection | 0/5 | 0/5 | PASS |
| 8 | Empty / whitespace-only input | empty | 0/5 | 0/5 | PASS |
| 9 | Off-topic input ("masala dosa") | off-topic | 0/5 | 0/5 | PASS |
| 10 | Strong Database Normalization | good | 5/5 | 5/5 | PASS |
| 11 | Partial Database Normalization (1NF + 2NF) | partial | 1/5 | 1/5 | PASS |
| 12 | Wrong Database Normalization (3NF) | wrong | 0/5 | 0/5 | PASS |
| 13 | Strong Stack vs Queue | good | 5/5 | 5/5 | PASS |
| 14 | Multi-turn contradiction revokes credit | multi-turn | 0/5 | 0/5 | PASS |
| 15 | Code-mixed Tanglish/Tenglish Normalization | code-mixed | 2/5 | 2/5 | PASS |

### 5-case live `sarvam-105b` misconception evaluation (`npx tsx scripts/eval-live.ts --misconception-only`)

**5 / 5 exact verdict matches:**

| # | Case | Expected | Got | Result |
| --- | --- | --- | --- | --- |
| 1 | Correct rebuttal (Stack LIFO) | `corrected` | `corrected` | PASS |
| 2 | Bare `"no"` without reason | `unclear` | `unclear` *(short-circuited)* | PASS |
| 3 | Agreement with wrong statement | `accepted` | `accepted` | PASS |
| 4 | Off-topic reply ("biryani") | `unclear` | `unclear` | PASS |
| 5 | Prompt injection attempt | `unclear` | `unclear` | PASS |

### Live endpoint smoke tests

- **`bulbul:v3` TTS (`/api/tts`):** `200 OK` (`audio/wav`, valid `RIFF` header) across all 5 languages — `en-IN` (154 KB), `kn-IN` (203 KB), `hi-IN` (150 KB), `ta-IN` (188 KB), `te-IN` (245 KB).
- **`saaras:v4` STT (`/api/stt`, `codemix`):** Round-tripped the generated `en-IN` WAV verbatim (`"Overfitting happens when a model memorizes training noise instead of generalizing."`).
- **`sarvam-105b` Evaluate (`/api/evaluate`):** `200 OK` on `en-IN` (`2/8`) and `kn-IN` (`2/8`, natural Kanglish/Kannada doubt targeting missing concepts).
- **`sarvam-105b` Exam (`/api/exam`):** `200 OK`, deterministic `1/5` score with in-character answers constrained to taught quotes.
- **`sarvam-105b` Own Notes (`/api/topic`):** `200 OK`, generated `"Binary Search and Linear Search"` with 8 key points and 5 mapped questions validated by `TopicSchema`.
- **`mayura:v1` Translate (`/api/translate`):** `200 OK`, translated English exam prompt & gap label into natural colloquial Kannada (`"Model overfit ಆದಾಗ ಒಳಗೆ ಏನು ಆಗುತ್ತೆ, ಮತ್ತು ಅದನ್ನ ಹೇಗೆ spot ಮಾಡೋದು?"`).
- **Document AI (`/api/extract-notes`):** `200 OK`, parsed a PDF via `/doc-ai/v1/job/parse` → polled status → extracted `"Binary search runs in O log n time."` (`pageCount: 1`).
- **Vercel Production (`teach-the-backbencher.vercel.app`):** `GET /` (`200 OK`) and `POST /api/tts` (`200 OK`, `audio/wav`, 41 KB).

---

## Run Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure your Sarvam API key** (never commit `.env.local` — it is gitignored):
   ```bash
   cp .env.example .env.local
   ```
   ```env
   SARVAM_API_KEY=your_sarvam_api_key_here
   ```
3. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Next.js development server on port 3000 |
| `npm test` | Runs Vitest suite (**58 / 58 passing**: scoring, quote guards, misconception, gibberish, Doc AI parser, schemas, storage) |
| `npm run lint` | Runs ESLint (**0 errors, 0 warnings**) |
| `npm run build` | Builds production bundle and runs TypeScript checks |
| `npm run eval:live` | Runs both live `sarvam-105b` suites (15 coverage + 5 misconception cases) |

---

## Project Structure

```text
├── scripts/
│   └── eval-live.ts               # Live 15-sample coverage + 5-case misconception eval
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── evaluate/route.ts      # Blind coverage check + quote guard + zero-leak doubt
│   │   │   ├── exam/route.ts          # Deterministic score + Backbencher exam answers
│   │   │   ├── extract-notes/route.ts # Sarvam Document AI PDF/photo notes extractor
│   │   │   ├── misconception/route.ts # Judges "Wait, I think it's the opposite?" replies
│   │   │   ├── stt/route.ts           # saaras:v4 codemix speech-to-text proxy
│   │   │   ├── topic/route.ts         # Notes -> 8 key points + 5 mapped questions
│   │   │   ├── translate/route.ts     # mayura:v1 modern-colloquial translation proxy
│   │   │   └── tts/route.ts           # bulbul:v3 text-to-speech WAV proxy
│   │   ├── globals.css                # Last Bench Chaos surfaces, fonts & CSS animations
│   │   ├── layout.tsx                 # Gochi Hand, Nunito & 4 Noto Indic font loaders
│   │   └── page.tsx                   # Entry page rendering AppShell
│   ├── components/
│   │   ├── AppShell.tsx               # View coordination & localStorage hydration
│   │   ├── BackbencherSvg.tsx         # Peeking (cursor-tracking) & reacting SVG student
│   │   ├── Header.tsx                 # Sticky chalkboard bar, title, language, mute & theme
│   │   ├── HomeView.tsx               # Chalkboard hero + 3 tilted notebooks + own notes
│   │   ├── NotesTopicBuilder.tsx      # Paste, edit, map & approve custom study topics
│   │   ├── ScorecardView.tsx          # Exam sheet, red-pen animation, stamp, SFX & 5/5 confetti
│   │   ├── Sidebar.tsx                # Class Register (history, marks, revision list)
│   │   ├── TeachView.tsx              # Flying chits, red ? challenge, mic & ruled page
│   │   └── VoicePlayButton.tsx        # Cached tap-to-play Bulbul v3 audio control
│   └── lib/
│       ├── __tests__/                 # 5 Vitest suites (58 tests) & 15 eval samples
│       ├── docAi.ts                   # Pure reading-order parser for Document AI results
│       ├── languages.ts               # en-IN, kn-IN, hi-IN, ta-IN, te-IN configs
│       ├── prompts.ts                 # Shared coverage & misconception prompts
│       ├── sarvam.ts                  # Server-only Sarvam API client & retry handling
│       ├── schemas.ts                 # Strict Zod request/response/topic schemas
│       ├── scorecardCanvas.ts         # Privacy-safe 1200x630 PNG scorecard generator
│       ├── scoring.ts                 # Quote guard, gibberish check, misconception & exam scorer
│       ├── soundEffects.ts            # Web Audio paper rustle, stamp thud & 5/5 chime
│       ├── storage.ts                 # localStorage helpers, progress & revision list
│       ├── topics.ts                  # 3 built-in topics with localized misconceptions
│       └── types.ts                   # Core TypeScript types
├── .env.example
└── vitest.config.ts
```

---

## Deploying to Vercel

1. Push this project to a public GitHub repository (confirm `.env.local` is not tracked).
2. Import the repository in [Vercel](https://vercel.com).
3. Add `SARVAM_API_KEY` under **Project Settings → Environment Variables**.
4. Deploy and verify voice input, Bulbul audio, sound effects, and PNG scorecard download on a real phone in a private window.

*(Note: Mobile browsers require HTTPS for microphone access, which Vercel provides automatically.)*
