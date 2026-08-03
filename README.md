# DuoCall

A WhatsApp-inspired, browser-based video calling app designed exclusively for two users per room. Built with WebRTC for peer-to-peer video/audio and Socket.IO for signaling and chat.

## Features

- Create / join rooms with `XXXX-XXXX` codes (max 2 users, "Room Full" rejection)
- HD peer-to-peer video & audio (WebRTC, Google STUN)
- Camera / microphone toggles, camera switch (front/back), mirror preview, fullscreen
- Desktop screen share
- Built-in chat: live messages, emoji picker, typing indicator, read receipts / seen status, timestamps, image sharing, copy & delete own messages
- Desktop: right slide-in chat panel · Mobile: bottom-sheet chat with swipe-down close
- Settings: dark/light theme, camera/mic/speaker selection, resolution, ping / bitrate / network quality
- Sounds (WebAudio) + mobile vibration, call timer, auto-reconnect with ICE restart
- Rooms auto-delete when empty and expire after 30 minutes

## Tech

- **Client**: React · TypeScript · Vite · TailwindCSS · Framer Motion · Lucide React · Zustand
- **Server**: Node.js · Express · Socket.IO

## Getting started

```bash
npm install
npm run dev
```

- Client runs on http://localhost:5173
- Server runs on http://localhost:3001 (Socket.IO signaling + `/api/health`)

Open two browser tabs (or two devices on the same network) and join the same room code.

## Scripts

| Command            | Description                          |
| ------------------ | ------------------------------------ |
| `npm run dev`      | Run server + client concurrently     |
| `npm run build`    | Type-check & build both packages     |
| `npm run typecheck`| Strict TS type-check on both         |

## Deployment

- Frontend: Vercel (client is a static Vite build; see `client/vite.config.ts`)
- Backend: Railway / Render / VPS (server runs Express + Socket.IO; set `CLIENT_ORIGIN` for CORS)

## Room protocol

- `create-room` → `room-created { code }`
- `join-room` → `user-joined` | `room-full` | `room-not-found`
- Signaling: `offer`, `answer`, `ice-candidate` relayed between the two peers
- Chat: `send-message`, `typing`, `stop-typing`, `read-receipt`, `delete-message` relayed
- Track state: `track-state` (camera/mic on/off badges for the peer)
