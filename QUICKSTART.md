# ComicsKido — Quick Start

Get the app running in a few minutes. Full details: [README.md](README.md).

**Repo:** https://github.com/JD007Y/ComicsKido-AIStudio

---

## Important

Do **not** open `index.html` by double-clicking it. This is a Vite + React app — the page will be blank without the server.

Always start with `npm run dev` (or `start-dev.bat` on Windows), then use **http://localhost:3000**.

---

## Prerequisites

ComicsKido is an **AI comic studio**. Generation calls Google Gemini (and optionally Hugging Face or Pollinations) through the Express server. You need:

| Requirement | Details |
| --- | --- |
| **OS** | Windows, macOS, or Linux |
| **Node.js** | [18+](https://nodejs.org/) (LTS recommended) |
| **`GEMINI_API_KEY`** | **Required** — [get a key](https://aistudio.google.com/apikey). Powers story decomposition, photo likeness, translation, and Gemini images |
| **`HUGGING_FACE_TOKEN`** | Optional — only if you select the Hugging Face engine in the UI ([token settings](https://huggingface.co/settings/tokens)) |
| **Pollinations** | Optional — no key; only used when you explicitly select that engine |

Without at least a valid Gemini key, comics will not generate. See [README — AI requirements](README.md#ai-requirements-read-this-first) and [MODELS.md](MODELS.md).

---

## 1. Install

```bash
npm install
```

## 2. Configure AI secrets

Copy `.env.example` to `.env` and fill in your keys:

```env
GEMINI_API_KEY=your_gemini_api_key
HUGGING_FACE_TOKEN=your_huggingface_token
APP_URL=http://localhost:3000
```

| Variable | Required? |
| --- | --- |
| `GEMINI_API_KEY` | **Yes** for the default Gemini path |
| `HUGGING_FACE_TOKEN` | Only for Hugging Face image/story engines |
| `APP_URL` | Optional |

Never commit real API keys. Keys stay server-side only.

## 3. Run

### Windows (easiest)

Double-click **`start-dev.bat`** in the project folder.

It will:

1. Start the Express + Vite server (`npm run dev`)
2. Open **http://localhost:3000** in the browser after a few seconds

Leave the terminal window open while you use the app. Close it to stop the server.

### Any platform (terminal)

```bash
npm run dev
```

Then open: **http://localhost:3000**

---

## First-time checklist

| Step | OK? |
| --- | --- |
| `npm install` finished without errors | |
| `.env` exists with a real `GEMINI_API_KEY` | |
| HF token added if you plan to use Hugging Face | |
| Browser shows ComicsKido at http://localhost:3000 (not a blank page) | |
| You did **not** open `index.html` from File Explorer | |

---

## Production (optional)

```bash
npm run build
NODE_ENV=production npm start
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for cloud hosting (you still need the same AI env vars on the host).

---

## Need more?

| Doc | When |
| --- | --- |
| [README.md](README.md) | Product overview + **AI requirements** + full run instructions |
| [MODELS.md](MODELS.md) | Engines, model IDs, and what each one does |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production / cloud deploy |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Changing the codebase |
| [AGENTS.md](AGENTS.md) / [RULES.md](RULES.md) | Architecture & image-engine policy |
