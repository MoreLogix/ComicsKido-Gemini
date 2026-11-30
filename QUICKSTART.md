# ComicsKido — Quick Start

Get the app running in a few minutes. Full details: [README.md](README.md).

**Repo:** https://github.com/JD007Y/ComicsKido-AIStudio

---

## Important

Do **not** open `index.html` by double-clicking it. This is a Vite + React app — the page will be blank without the server.

Always start with `npm run dev` (or `start-dev.bat` on Windows), then use **http://localhost:3000**.

---

## Prerequisites

- [Node.js](https://nodejs.org/) **18+** (LTS recommended)
- A [Google Gemini API key](https://aistudio.google.com/apikey) (required for story + Gemini images)
- Optional: a [Hugging Face token](https://huggingface.co/settings/tokens) if you use the HF image engine

---

## 1. Install

```bash
npm install
```

## 2. Configure secrets

Copy `.env.example` to `.env` and fill in your keys:

```env
GEMINI_API_KEY=your_gemini_api_key
HUGGING_FACE_TOKEN=your_huggingface_token
APP_URL=http://localhost:3000
```

Never commit real API keys.

## 3. Run

### Windows (easiest)

Double-click **`start-dev.bat`** in the project folder.

It will:

1. Start the Express + Vite server (`npm run dev`)
2. Open **http://localhost:3000** in your browser after a few seconds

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
| Browser shows ComicsKido at http://localhost:3000 (not a blank page) | |
| You did **not** open `index.html` from File Explorer | |

---

## Production (optional)

```bash
npm run build
NODE_ENV=production npm start
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for cloud hosting.

---

## Need more?

| Doc | When |
| --- | --- |
| [README.md](README.md) | Product overview + full run instructions |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Production / cloud deploy |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Changing the codebase |
| [AGENTS.md](AGENTS.md) / [RULES.md](RULES.md) | Architecture & image-engine policy |
