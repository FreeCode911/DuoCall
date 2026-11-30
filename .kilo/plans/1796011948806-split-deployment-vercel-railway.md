# Split Deployment Plan: Cloudflare Pages (Client) + Render Web Service (Server)

## Goal
Deploy DuoCall as a split architecture:
- **Client**: Static hosting on **Cloudflare Pages**
- **Server**: **Render Web Service** (Node.js) handling Socket.IO signaling + API
- **No secret entrance/redirects** — app loads directly at root `/`, works like a normal web calling app

## Current Architecture (Monolithic)
- Single server serves both `client/dist` (static) + Socket.IO + API on port 3001
- `server/src/index.ts:17-30` serves static files and SPA fallback
- `client/src/services/router.ts` has secret entrance: `/start` → app, `/` → YouTube redirect

## Required Changes

### 1. Server (`server/`)
**File: `server/src/index.ts`**
- Remove static file serving block (lines 17-30)
- Keep only: CORS, JSON parser, `/api/health`, Socket.IO
- CORS `origin`: read from `CLIENT_ORIGIN` env (comma-separated for multiple)

**File: `server/package.json`**
- No changes needed (already `npm start` runs `tsx src/index.ts`)

**Env vars for Render Web Service:**
```bash
PORT=3001                          # Provided by Render
NODE_ENV=production
CLIENT_ORIGIN=https://duocall.pages.dev,https://duocall.yourdomain.com
```

**Render-specific notes:**
- Free tier: spins down after 15min inactivity, cold start 30–60s
- Health check path `/api/health` (configured in Render dashboard)
- Auto-deploy on push (connect GitHub repo)
- Custom domain: add in Render dashboard → update `CLIENT_ORIGIN`

### 2. Client (`client/`)
**File: `client/vite.config.ts`**
- Ensure `base: '/'` (default) for root deployment
- Add `server.proxy` only for dev (already works via Vite)

**File: `client/src/services/socket.ts`**
- Socket.IO connection URL must point to server host (not relative)
- Read from `VITE_SOCKET_URL` env var (e.g., `wss://duocall-server.onrender.com`)
- Add **wake-up retry logic**: on connection failure, poll `/api/health` (via `VITE_API_URL` or derived from `VITE_SOCKET_URL`) every 2–3s until 200, then retry socket connect
- Surface `isWakingUp` state to UI

**File: `client/src/services/router.ts`** — **REMOVE / REPLACE**
- Delete secret entrance logic (`/start` → app, `/` → YouTube)
- Replace with simple SPA router: all routes → `index.html` (handled by Cloudflare Pages)
- App loads directly at `/` — no redirects

**New File: `client/src/components/common/ServerWakeUp.tsx`**
- Full-screen overlay with spinner + message: "Waking up server… this may take 30–60s on free tier"
- Show while `isWakingUp` is true (from socket service or context)
- Auto-hide when socket connects

**Env vars for Cloudflare Pages (set in Pages dashboard):**
```bash
VITE_SOCKET_URL=wss://duocall-server.onrender.com
VITE_API_URL=https://duocall-server.onrender.com/api
```

**Build output:** `client/dist/` → deploy to Cloudflare Pages

### 3. Root (`package.json`)
**Scripts adjustments:**
```json
{
  "scripts": {
    "build": "npm run build -w server && npm run build -w client",
    "build:client": "npm run build -w client",
    "build:server": "npm run build -w server",
    "dev": "concurrently ...",  // unchanged
    "start": "npm run start -w server"  // server only
  }
}
```

### 4. Deployment Configuration

**Cloudflare Pages (`wrangler.toml` or Pages dashboard config):**
- Build command: `npm run build:client`
- Build output directory: `client/dist`
- Root directory: `client` (or configure in dashboard)
- **SPA fallback**: Cloudflare Pages automatically serves `index.html` for all routes (no config needed)
- **No `_redirects` file needed** — Pages handles SPA routing natively
- Env vars: `VITE_SOCKET_URL`, `VITE_API_URL` (set in Pages dashboard → Settings → Environment variables)

**Render Web Service:**
- Build command: `npm ci && npm run build:server`
- Start command: `npm run start`
- Health check path: `/api/health`
- **Free tier spins down after 15min inactivity** — cold start ~30–60s
- Env: `CLIENT_ORIGIN` = Cloudflare Pages URL(s) (e.g., `https://duocall.pages.dev,https://duocall.yourdomain.com`)
- Auto-deploy on push (connect GitHub repo)

### 5. CORS & WebSocket Details
- Server CORS: `origin: config.clientOrigin.split(',')` (array)
- Socket.IO CORS: same array
- Client connects via `wss://` (secure WebSocket) — **HTTPS required on both ends**
- Cloudflare Pages provides HTTPS by default (`*.pages.dev` or custom domain)
- Render provides HTTPS by default (`*.onrender.com` or custom domain)

## Validation Steps
1. **Local test split mode:**
   ```bash
   # Terminal 1: Server
   CLIENT_ORIGIN=http://localhost:5173 npm run dev:server
   
   # Terminal 2: Client
   VITE_SOCKET_URL=ws://localhost:3001 npm run dev
   ```
2. Verify: `/` loads directly (no `/start`), pairing works, video/audio connects, chat works
3. **Test wake-up screen locally:** Stop server, load client → should show "Waking up…" overlay; start server → overlay disappears, connection establishes
4. Deploy server (Render) first → get URL → set `VITE_SOCKET_URL` + `VITE_API_URL` in Cloudflare Pages env vars
5. Deploy client (Cloudflare Pages) → note Pages URL
6. Update server `CLIENT_ORIGIN` with Pages URL → redeploy server
7. **Test production wake-up:** Leave app idle >15min (Render spins down), revisit → wake-up screen appears, then connects
8. Test production: two browsers, same code, connect via WebRTC

## Risks & Mitigations
| Risk | Mitigation |
|------|------------|
| CORS misconfig | Use comma-separated `CLIENT_ORIGIN`, test with `curl -H "Origin: ..."` |
| WebSocket upgrade fails | Ensure Render Web Service supports WebSockets (it does) |
| ICE/STUN fails in prod | Add TURN server config in `client/src/services/rtc.ts` if needed |
| Client caches old socket URL | Add cache-busting or version in `VITE_SOCKET_URL` |
| **Render free tier cold start (30–60s)** | **Client polls `/api/health` until 200, shows wake-up overlay, then retries socket** |
| Wake-up polling too aggressive | Exponential backoff: 2s, 4s, 8s, max 30s; max 10 attempts |
| Cloudflare Pages SPA routing | Pages handles automatically — no `_redirects` needed |

## Out of Scope
- TURN server setup (add later if NAT traversal fails)
- Custom domains (just update env vars in both dashboards)
- Horizontal scaling (needs Redis adapter for Socket.IO)
- Cloudflare Durable Objects rewrite (separate effort)

## Implementation Order
1. Modify `server/src/index.ts` — remove static serving
2. Update `client/src/services/socket.ts` — use `VITE_SOCKET_URL`, add wake-up polling + retry logic, expose `isWakingUp` state
3. **Replace `client/src/services/router.ts`** — remove secret entrance, simple SPA router (or delete if using React Router)
4. Create `client/src/components/common/ServerWakeUp.tsx` — full-screen wake-up overlay
5. Wire wake-up overlay in `client/src/App.tsx` (or root layout) — show when `isWakingUp`
6. Test locally with split env vars + simulated server down/up
7. Deploy server (Render Web Service) → note URL
8. Deploy client (Cloudflare Pages) with `VITE_SOCKET_URL=wss://<server-url>` + `VITE_API_URL=https://<server-url>/api`
9. Update server `CLIENT_ORIGIN` with Pages URL → redeploy server
10. Smoke test production including cold-start wake-up