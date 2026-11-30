# ComicsKido

AI-powered personalized comic studio for children. Turn a story idea into a multi-panel comic where your child can star as the hero — then read it aloud, save it to a local bookshelf, and export as PDF or images.

[![version](https://img.shields.io/badge/version-1.0107-brightgreen)](https://github.com/JD007Y/ComicsKido-AIStudio)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![i18n](https://img.shields.io/badge/i18n-EN%20%7C%20HE%20%7C%20FR%20%7C%20ES%20%7C%20DE-0D9488)](src/translations.ts)

> **New here?** Start with **[QUICKSTART.md](QUICKSTART.md)** — install, AI API keys, `.env`, and run in a few minutes.

- **GitHub / Repository:** https://github.com/JD007Y/ComicsKido-AIStudio
- **AI Studio:** https://ai.studio/apps/d0070a9c-2dae-4c46-977a-251f7e492fb6
- **Quick start:** [QUICKSTART.md](QUICKSTART.md)
- **Models & engines:** [MODELS.md](MODELS.md)

---

## AI requirements (read this first)

ComicsKido **does not work without AI**. Story writing, photo likeness, translation, character portraits, and comic panels all call cloud AI through the local Express server (`server.ts`). There is **no offline / client-only** generation path.

You need **API keys** (and optionally more than one provider) before the app can create comics.

| Need | Env variable | Required? | Get a key |
| --- | --- | --- | --- |
| Story decomposition, photo vision, translation, Gemini images | `GEMINI_API_KEY` | **Yes** (default path) | [Google AI Studio](https://aistudio.google.com/apikey) |
| Hugging Face image / story models | `HUGGING_FACE_TOKEN` | Only if you select HF in the UI | [Hugging Face tokens](https://huggingface.co/settings/tokens) |
| Pollinations images | *(none)* | Only if you select Pollinations in the UI | No key; rate-limited public API |
| App base URL | `APP_URL` | Optional | e.g. `http://localhost:3000` |

### Multiple AI modes (engines)

Switch engines in the **header**. ComicsKido supports several providers — each needs the right setup:

| Mode | What it powers | Credential |
| --- | --- | --- |
| **Google Gemini / Imagen** (default) | Storyboard text, likeness from photos, translation, panel & portrait images | `GEMINI_API_KEY` |
| **Hugging Face** | FLUX, SDXL, and other image models; optional HF story LLMs | `HUGGING_FACE_TOKEN` |
| **Pollinations** | Image generation only when you **explicitly** pick it | No API key |

Keys stay **server-side only** in `.env` (never in the Vite client). Copy `.env.example` → `.env` and replace placeholders. Never commit real keys.

Full model list and roles: **[MODELS.md](MODELS.md)**.

---

## What it does

ComicsKido walks you through a create → cast → generate → read flow:

1. **Story** — Write a free-form adventure (or use inspiration prompts).
2. **Casting** — Assign protagonist, helper, and antagonist. Upload photos, use the camera, pick demo portraits, or generate AI drawings. Photos are analyzed for likeness so characters stay consistent across panels.
3. **Layout** — Choose panel count, art style (vibrant, manga, Tintin, Marvel, and more), and a narrator voice persona.
4. **Generate** — AI decomposes the story into panels, then draws each scene with your cast and style.
5. **Reader** — Flip through the comic with optional TTS narration and mood sound effects. Save to your library, retry a panel, print/export PDF, or download PNGs as a ZIP.

Comics are stored on-device in IndexedDB (with migration from older localStorage saves). Drafts restore when you return.

## Features

- Personalized comics starring a child from reference photos
- Multiple art styles and panel counts
- Multilingual UI: English, Hebrew (RTL), French, Spanish, German
- Browser text-to-speech with storyteller personas
- Local bookshelf (IndexedDB)
- PDF print/export and PNG/ZIP download
- Image engines you can switch in the header:
  - **Google Gemini / Imagen** (default for story + vision)
  - **Hugging Face** (FLUX, SDXL, and other models)
  - **Pollinations** (only when explicitly selected)
- Diagnostics: server logs, model usage report

## Tech stack

| Layer | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS 4, Motion |
| Backend | Express (`server.ts`) — proxies Gemini / Hugging Face / Pollinations |
| AI | `@google/genai`, Hugging Face Inference API |
| Export | jsPDF, JSZip, canvas composition |
| Storage | IndexedDB (`src/lib/db.ts`) |

## Run locally

**Prerequisites**

- **OS:** Windows, macOS, or Linux
- **Runtime:** [Node.js](https://nodejs.org/) **18+** (LTS recommended)
- **AI keys:** at least `GEMINI_API_KEY` (see [AI requirements](#ai-requirements-read-this-first) above)

> **Do not open `index.html` directly** (double-click / File Explorer). The page will be blank. ComicsKido is a Vite + React app and must be started with the Node server, then opened at **http://localhost:3000**.

Short path: see **[QUICKSTART.md](QUICKSTART.md)**.

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root (copy `.env.example` and replace placeholders):

```env
GEMINI_API_KEY=your_gemini_api_key
HUGGING_FACE_TOKEN=your_huggingface_token
APP_URL=http://localhost:3000
```

| Variable | When you need it |
| --- | --- |
| `GEMINI_API_KEY` | **Required** for story decomposition, photo likeness, translation, and Gemini image generation |
| `HUGGING_FACE_TOKEN` | Required **only** if you use the Hugging Face image (or HF story) engine |
| `APP_URL` | Optional local/base URL for the app |

Without a valid `GEMINI_API_KEY`, generation will fail with a clear API error — the app will not invent images offline.

Never commit real API keys. Keep secrets in `.env` / `.env.local` (gitignored).

3. Start the app:

**Windows:** double-click `start-dev.bat` — starts `npm run dev` and opens the browser.

**Any platform:**

```bash
npm run dev
```

Then open **http://localhost:3000**

The command runs Express + Vite on port **3000**. Leave the terminal open while using the app; close it to stop the server.

### Other scripts

```bash
npm run build   # Production client + server bundle into dist/
npm start       # Run the built server (dist/server.cjs)
npm run lint    # Typecheck (tsc --noEmit)
```

## Project layout

```
├── start-dev.bat          # Windows: npm run dev + open browser
├── server.ts              # Express API + AI routes (holds keys)
├── .env.example           # API key placeholders — copy to .env
├── index.html             # Vite entry (do not open directly)
├── src/
│   ├── App.tsx            # Main UI and generation wizard
│   ├── components/        # Camera, logs, modals, etc.
│   ├── config/models.ts   # Model catalog
│   ├── lib/               # IndexedDB, PDF/ZIP export, TTS helpers
│   ├── services/          # Client API wrappers (Gemini, logging, Perchance)
│   ├── translations.ts    # EN / HE / FR / ES / DE strings
│   └── types.ts           # Shared TypeScript types
├── QUICKSTART.md          # Fast local setup + AI keys
├── MODELS.md              # Deployed models & engines reference
├── AGENTS.md              # Agent operating rules
├── RULES.md               # Architecture & product policy
├── SAVED_STORY_SPEC.md    # Comic persistence schema
├── DEPLOYMENT.md          # Production / cloud deploy
├── CONTRIBUTING.md        # How to change the project safely
├── ticket.md              # Unscheduled backlog
└── .cursor/rules/         # Cursor agent rules
```

## Documentation

| File | Purpose |
| --- | --- |
| [QUICKSTART.md](QUICKSTART.md) | Fast local setup (`npm install` → AI keys / `.env` → run) |
| [README.md](README.md) | Product overview + AI requirements + run instructions |
| [MODELS.md](MODELS.md) | Engines, model IDs, and roles |
| [AGENTS.md](AGENTS.md) | Instructions for AI agents / contributors |
| [RULES.md](RULES.md) | Architecture & image-engine policy |
| [SAVED_STORY_SPEC.md](SAVED_STORY_SPEC.md) | IndexedDB / draft schema |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production build & cloud deployment guide |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Setup, PR, and change guidelines |
| [ticket.md](ticket.md) | Backlog tickets (do not start until assigned) |

## Image engine policy

- Use the engine the user selected in the UI.
- Do **not** silently fall back to Pollinations when Gemini or Hugging Face fails, rate-limits, or runs out of credits — return a clear error instead.
- Pollinations is only used when the user explicitly chooses it.

See [AGENTS.md](AGENTS.md) and [RULES.md](RULES.md) for full project rules.

## Notes

- Camera access is used for character photo capture (`metadata.json` requests the camera permission).
- Child photos and comic images are sent to the selected AI providers for generation; library data stays in the browser unless you export it.
- For a detailed model list and roles, see [MODELS.md](MODELS.md).
