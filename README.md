# WhatsApp Lite AI

A **production-oriented SaaS-style** real-time chat app: WhatsApp-inspired UI, JWT auth, MongoDB, Socket.io, Cloudinary uploads, and AI features (RAG search, smart replies, summarization) when `OPENAI_API_KEY` is set.

**Monorepo:** `server/` (Express API + Socket.io) · `client/` (Vite + React + Tailwind).

---

## Tech stack

| Layer | Technologies |
|-------|----------------|
| **Frontend** | React 18, Vite 6, TypeScript, Tailwind CSS 3.4, Zustand, React Router 7, Socket.io-client, Framer Motion, Sonner |
| **Backend** | Node.js 20+, Express, Mongoose, Socket.io, bcrypt, JWT, express-validator, Helmet, rate limiting |
| **Data & media** | MongoDB Atlas or local · Cloudinary (optional) |
| **AI** | OpenAI (gpt-4o-mini) for RAG / replies / summarize; optional FAISS path documented in code |

---

## Features

### Product & UX

- Premium chat layout: sidebar, message thread, composer with **lazy-loaded** emoji picker (smaller main bundle)
- **Avatars** with initials, optional image URLs, online dot for direct chats
- **Unread badges** on conversations when messages arrive while another chat is open
- **Date separators** (Today / Yesterday / full date)
- **Typing indicator** with smooth animation; **read receipts** (✓ / ✓✓) on outgoing bubbles
- **Dark / light** theme (persisted), responsive layout with mobile back navigation
- **Empty states** for no chats / no messages
- **Summarize** opens a **modal** with summary + bullet list (not only a toast)
- **RAG modal** with loading skeletons, answer panel, and **source excerpts**
- **Smart reply** chips in a labeled panel above the input

### Security & reliability

- **Backend:** bcrypt passwords, JWT, input validation on auth + AI routes, Helmet, rate limits  
- **Production env:** `JWT_SECRET` must be ≥ 32 chars; `CLIENT_ORIGIN` required; **comma-separated** origins allowed (e.g. Vercel prod + preview)
- **CORS:** dynamic origin allowlist from `CLIENT_ORIGIN`
- **Client:** `401` clears session and redirects to login when a token was present; **JWT expiry** checked after load (`AuthSession`); safe JSON parsing for API errors

### Deployment

- **Vercel (frontend):** `client/vercel.json` SPA rewrites · set `VITE_API_URL` to your API URL (e.g. `https://your-api.onrender.com`)
- **Render (API):** Web service · `PORT` from host · `CLIENT_ORIGIN` = your Vercel URL(s) · `MONGODB_URI` · `JWT_SECRET` · optional `OPENAI_*` / `CLOUDINARY_*`

**Checklist**

1. `git init` at repo root, commit, push to GitHub (root `.gitignore` ignores `.env` and `node_modules`).
2. **Render:** New Web Service → connect repo → **Root directory:** `server` → Build: `npm install && npm run build` → Start: `npm start`. Env: `NODE_ENV=production`, `MONGODB_URI` (Atlas URI with `user:password@`), `JWT_SECRET` (≥32 chars), `CLIENT_ORIGIN=https://your-app.vercel.app` (comma-separate preview URLs if needed). Do **not** set `PORT` manually (Render injects it).
3. **Vercel:** Import repo → **Root directory:** `client` → Build: `npm run build` → Output: `dist` → Env: `VITE_API_URL=https://your-service.onrender.com` (no trailing slash).
4. Redeploy client after API URL is stable; test register, login, chat, second tab.

---

## Architecture

```mermaid
flowchart LR
  Client[Vite SPA]
  API[Express REST]
  IO[Socket.io]
  DB[(MongoDB)]
  CL[Cloudinary]
  OAI[OpenAI]

  Client --> API
  Client --> IO
  API --> DB
  API --> CL
  API --> OAI
```

### RAG note

Full **FAISS + LangChain** indexing is optional. See `server/src/services/rag/embeddingPipeline.ts`. Current RAG uses lexical ranking over MongoDB messages + LLM when OpenAI is configured.

---

## Local setup

### Prerequisites

- **Node.js 20+**
- **MongoDB** (Atlas URI or local)
- Optional: **Cloudinary**, **OpenAI** API key

### Backend

```bash
cd server
cp .env.example .env
# Set MONGODB_URI (mongodb+srv://USER:PASSWORD@host/whatsapp-lite?...), JWT_SECRET (32+ chars for prod),
# CLIENT_ORIGIN=http://localhost:5173,http://localhost:5174, PORT=4001 (optional)
npm install
npm run dev
```

- API + Socket.io: `http://localhost:4001` if `PORT=4001`, else `http://localhost:4000` (or 4002 if those ports are busy in dev)
- Health: `GET /health`
- Production: `npm run build` then `npm start`

### Frontend

```bash
cd client
cp .env.example .env
# Set VITE_API_URL=http://localhost:4001 (or match your server PORT), or leave empty to use Vite proxy
npm install
npm run dev
```

Open **http://localhost:5173** (or the port Vite prints). The dev server listens on **all interfaces** (`host: true`), so on the **same Wi‑Fi** you can use **`http://<your-PC-LAN-IP>:5173`** from a phone or another PC — keep `VITE_API_URL` empty so `/api` and Socket.io go through the Vite proxy. **Windows:** allow Node.js through the firewall when prompted.

**Internet (anywhere):** deploy the API (e.g. Render) and SPA (e.g. Vercel), set `CLIENT_ORIGIN` / `VITE_API_URL` to your production URLs.

### Production build (client)

```bash
cd client
npm run build
```

Output: `client/dist`. Deploy to Vercel (root = `client` or monorepo subfolder). **Set `VITE_API_URL`** to the public API origin (no trailing slash).

---

## API overview

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Register |
| `POST` | `/api/auth/login` | Login → JWT |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/users/search?q=` | Search users |
| `GET` | `/api/conversations` | List conversations |
| `POST` | `/api/conversations/direct` | `{ "userId" }` |
| `POST` | `/api/conversations/group` | `{ "name", "participantIds" }` |
| `GET` | `/api/conversations/:id` | Detail |
| `GET` | `/api/conversations/:id/messages` | Messages |
| `POST` | `/api/conversations/:id/messages` | Send message |
| `POST` | `/api/conversations/:id/messages/upload` | Multipart `file` |
| `POST` | `/api/conversations/:id/messages/read` | Read receipts |
| `POST` | `/api/ai/rag` | RAG query |
| `POST` | `/api/ai/smart-replies` | Smart replies |
| `POST` | `/api/ai/summarize` | Summarize |

### Socket.io

Connect with JWT: `auth.token`. Emit `join:conversation`. Listen for `message:new`, `conversation:updated`, `typing:update`, `presence:update`, `messages:read`.

---

## Manual test checklist

- [ ] Register / login / logout  
- [ ] Create direct + group chats; search users  
- [ ] Real-time messages, typing, read receipts  
- [ ] Image/PDF upload (Cloudinary configured)  
- [ ] Smart replies, RAG modal, summarize modal (OpenAI configured)  
- [ ] Mobile: back from chat, unread badges  
- [ ] Production: CORS with exact frontend URL(s) in `CLIENT_ORIGIN`  

---

## Screenshots

_Add images under `docs/screenshots/` (e.g. `chat-desktop.png`, `mobile.png`, `ai-rag.png`) and link them here._

---

## Resume-ready description

Built a full-stack **SaaS-style real-time messaging** application with a **React + Vite** frontend and **Node.js + Express + MongoDB + Socket.io** backend, featuring **JWT authentication**, **Cloudinary** media, **read receipts**, **presence**, and **AI** capabilities including **RAG-style chat search**, **contextual smart replies**, and **conversation summarization** via OpenAI. Delivered **production-oriented** configuration: environment validation, **multi-origin CORS**, code-split **lazy-loaded** UI, **unread counts**, polished **UX** (themes, skeletons, modals), and deployment paths for **Vercel** and **Render**.

---

## License

Private / proprietary unless you choose otherwise.
