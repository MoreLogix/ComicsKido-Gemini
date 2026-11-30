# ComicsKido AIStudio — Production Deployment Guide

A complete guide for deploying, configuring, and operating the ComicsKido AIStudio application in production.

---

## 1. System Architecture

ComicsKido uses a **BFF (Backend-For-Frontend)** architecture with two primary layers:

```mermaid
flowchart LR
    subgraph Client["Frontend Client (Browser / Tablet / Mobile)"]
        UI["React 19 + Vite 6 + Tailwind 4"]
        IDB["IndexedDB Local Bookshelf\n(Stories remain private on device)"]
    end

    subgraph Server["Backend Server (Node.js 20+)"]
        BFF["Express BFF (server.ts / dist/server.cjs)"]
        Cache["In-Memory LRU TTS Audio Cache"]
    end

    subgraph AI["Upstream Cloud AI Services"]
        Gemini["Google Gemini API\n(Story & Image Generation)"]
        HF["Hugging Face Inference\n(FLUX & SDXL Models)"]
        TTS["Voice TTS Audio Services"]
    end

    UI <-->|"1. User prompts & actions"| BFF
    UI <-->|"Local storage"| IDB
    BFF <-->|"2. Secure API calls with server keys"| Gemini
    BFF <-->|"Secure token calls"| HF
    BFF <-->|"Fetch & cache audio"| TTS
    BFF --- Cache
```

### Why is the Express Backend Required?

| Function | Why It Must Run on the Backend |
| :--- | :--- |
| **Secret API Keys** | Keeps `GEMINI_API_KEY` and `HUGGING_FACE_TOKEN` in `.env` on the server. If called directly from the client browser, API keys could easily be inspected and stolen. |
| **Prompt Engineering & Art Direction** | Automatically orchestrates sequential graphic novel styling (Marvel, Manga, Tintin, etc.), visual likeness consistency, and child-safe content constraints. |
| **Voice TTS Proxy & Caching** | Splits story text into sentence segments, queries voice audio in parallel, caches audio buffers in memory, and serves them to devices with zero latency. |
| **Static Web Server** | In production mode, Express acts as the web server, serving the minified HTML, CSS, fonts, and assets to all connecting devices (iPads, laptops, tablets, phones). |

> [!NOTE]
> **Offline Reading Exception:** Once a comic has been generated, it is stored in the browser's local **IndexedDB**. Users can read their library offline or export comics as **Standalone HTML, PDF, or ZIP** without needing the server.

---

## 2. Quick Production Start

### Prerequisites
- **Node.js**: `v20.x` or higher (LTS recommended)
- **npm**: `v10.x` or higher
- **API Key**: A valid Google Gemini API key (`GEMINI_API_KEY`)

### Step 1: Clone & Install Dependencies
```bash
git clone https://github.com/JD007Y/ComicsKido-AIStudio.git
cd ComicsKido-AIStudio
npm install
```

### Step 2: Configure Environment Variables
Create a `.env` file in the project root:
```env
# Required for Gemini story planning & image generation
GEMINI_API_KEY=your_actual_gemini_api_key_here

# Optional: Required only if using Hugging Face models (FLUX.1-schnell, SDXL)
HUGGING_FACE_TOKEN=your_huggingface_token_here

# Optional: HTTP Port (defaults to 3000)
PORT=3000

# Optional: Node environment
NODE_ENV=production
```

> [!CAUTION]
> Never commit your real `.env` file or API keys to git repositories.

### Step 3: Build the Application
```bash
npm run build
```
This performs two tasks:
1. Bundles and minifies the React 19 frontend into the `dist/` directory via Vite.
2. Compiles `server.ts` into a self-contained production bundle at `dist/server.cjs` via esbuild.

### Step 4: Run the Production Server

**On Linux / macOS:**
```bash
NODE_ENV=production npm start
```

**On Windows (PowerShell):**
```powershell
$env:NODE_ENV="production"; npm start
```

**On Windows (CMD):**
```cmd
set NODE_ENV=production&& npm start
```

The server will start on `http://localhost:3000` (or the configured `$PORT`).

---

## 3. Deployment Environments

### Option A: Cloud PaaS (Render, Railway, Fly.io, Heroku)

1. Connect your GitHub repository to your cloud provider.
2. Configure build & start settings:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `NODE_ENV=production npm start`
   - **Node Version:** `>= 20.0.0`
3. Add Environment Variables in your dashboard:
   - `GEMINI_API_KEY` = `your_gemini_api_key`
   - `HUGGING_FACE_TOKEN` = `your_huggingface_token` (optional)
   - `PORT` = `3000` (or provided automatically by the platform)
   - `NODE_ENV` = `production`

---

### Option B: Linux VPS (Ubuntu / Debian / AWS EC2) with PM2

For robust 24/7 background operation, auto-restart on crashes, and reboot recovery:

```bash
# 1. Install PM2 globally
sudo npm install -g pm2

# 2. Build the app
npm run build

# 3. Start the production process with PM2
NODE_ENV=production pm2 start dist/server.cjs --name "comicskido"

# 4. Save the process list & generate startup script
pm2 save
pm2 startup
```

Useful PM2 commands:
```bash
pm2 status                  # Check server status
pm2 logs comicskido         # View live application logs
pm2 restart comicskido      # Restart server
pm2 reload comicskido       # Zero-downtime reload
```

#### Reverse Proxy with Nginx (Recommended for Custom Domains & SSL)
```nginx
server {
    listen 80;
    server_name comics.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Allow large base64 child photo uploads
        client_max_body_size 25M;
    }
}
```
Add SSL with Certbot:
```bash
sudo certbot --nginx -d comics.yourdomain.com
```

---

### Option C: Docker Containerization

#### `Dockerfile`
```dockerfile
# Step 1: Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Step 2: Production runtime stage
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# Copy compiled backend and client assets
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public

EXPOSE 3000
USER node
CMD ["node", "dist/server.cjs"]
```

#### Build & Run with Docker:
```bash
# Build the Docker image
docker build -t comicskido:latest .

# Run container with environment variables
docker run -d \
  --name comicskido-app \
  -p 3000:3000 \
  -e GEMINI_API_KEY="your_actual_gemini_api_key_here" \
  -e HUGGING_FACE_TOKEN="your_huggingface_token_here" \
  --restart unless-stopped \
  comicskido:latest
```

#### `docker-compose.yml`
```yaml
version: '3.8'

services:
  comicskido:
    build: .
    container_name: comicskido
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - GEMINI_API_KEY=${GEMINI_API_KEY}
      - HUGGING_FACE_TOKEN=${HUGGING_FACE_TOKEN}
```

---

## 4. Health Checks & Verification

Verify that your deployment is responding correctly:

```bash
# Basic HTTP status check (returns HTTP 200 OK)
curl -I http://localhost:3000

# Test Text-to-Speech API proxy
curl -X POST http://localhost:3000/api/tts \
  -H "Content-Type: application/json" \
  -d '{"text": "Hello, ComicsKido is online!", "lang": "en"}'
```

---

## 5. Security & Maintenance Checklist

1. **API Key Safety**: Never commit `.env`. Check that `.env` is listed in `.gitignore`.
2. **Payload Sizing**: Body parser is configured to accept up to `25MB` to allow high-resolution reference photos for comic character avatars.
3. **Child Privacy**: User stories and character photos remain stored strictly in the client's browser IndexedDB. No user photographs or private story narratives are saved to disk or external databases on the server.
4. **Rate Limits**: If hitting Google API quotas during heavy story generation, the application includes automatic backoff and a visual cooldown timer.
5. **Updates**: To deploy a new version, pull changes, run `npm run build`, and reload your PM2 / Docker service:
   ```bash
   git pull origin main
   npm install
   npm run build
   pm2 reload comicskido
   ```
