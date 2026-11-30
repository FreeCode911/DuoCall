# URL-Based Call Pairing Plan (`?call=ID`)

## Goal
Replace numeric code pairing with URL-based pairing:
- User opens `https://app.com/?call=mycall` → auto-joins/creates room "mycall"
- Second user opens same URL → pairs instantly
- Home screen: input for custom ID + "Create Call" button (generates random ID, navigates to `/?call=ID`)
- **Persistent rooms**: room exists even when empty; users can rejoin anytime

## Current Flow
1. Both users enter same 4-10 digit number on home screen
2. First user waits (`waiting`), second gets `paired`
3. Server matches by numeric `code` (PairManager)

## New Flow
1. URL contains `?call=ID` (user-defined string, any length)
2. App parses ID on load → auto-connects
3. No `?call=` → HomeScreen shows:
   - Input field for custom call ID
   - "Create Call" → generates random ID, navigates to `/?call=ID`
   - "Join Call" → uses input value
4. Server: rooms persist by `callId`; max 2 peers per room; rejoin allowed

---

## Required Changes

### 1. Shared (`shared/src/index.ts`)
- **New constants**: `CALL_ID_MAX_LENGTH = 50` (or similar)
- **Update `normalizeConnectCode`** → `normalizeCallId`: allow alphanumeric + `-` `_` (user-defined)
- **Update `isValidConnectCode`** → `isValidCallId`: length 1-50, not empty
- **Keep backward compat**? Optional: if numeric-only and 4-10 digits, treat as legacy code

### 2. Server (`server/`)
**File: `server/src/pairs/pairManager.ts`**
- Replace `PairManager` with `RoomManager`:
  - `rooms: Map<callId, Set<socketId>>` (track all sockets in room)
  - `request(socketId, callId)`:
    - If room doesn't exist → create, add socket, return `{ state: 'waiting' }`
    - If room has 1 peer → add socket, return `{ state: 'paired', peerId }` for both
    - If room has 2 peers → return `{ state: 'busy' }`
  - `leave(socketId)`: remove from room; if room empty, **keep room** (persistent) or delete after TTL
  - `peerOf(socketId)`: return other peer in same room
  - `getRoomSize(callId)`: for debugging

**File: `server/src/sockets/index.ts`**
- `connect-request` payload: `{ callId }` instead of `{ code }`
- Use `RoomManager` instead of `PairManager`
- Validation: `isValidCallId(callId)`

### 3. Client (`client/`)
**File: `client/src/services/router.ts`**
- Add `parseCallId(pathname, search)`: extracts `callId` from `?call=ID`
- Add `buildCallUrl(callId)`: returns `/?call=ID`
- `Route` type: `{ name: 'home' } | { name: 'call'; callId: string }`

**File: `client/src/App.tsx`**
- On mount: parse `callId` from URL
- If `callId` present → auto-connect (dispatch to call store)
- If not → show HomeScreen
- When creating call: `history.pushState(null, '', buildCallUrl(newId))`

**File: `client/src/components/home/HomeScreen.tsx`**
- State: `customId` (input value)
- "Create Call": generate random ID (e.g., 8-char alphanumeric), navigate to `/?call=ID`
- "Join Call": use `customId`, navigate to `/?call=ID`
- Show "Share this link" after creating (copy button)

**File: `client/src/store/useCallStore.ts`**
- `connect` accepts `callId` (string) instead of `code`
- Send `{ callId }` in `connect-request` event
- Update `ConnectionStatusPayload` types if needed

**File: `client/src/services/socket.ts`**
- No changes needed (generic socket)

---

## URL Format Examples
- `https://duocall.pages.dev/?call=john-and-jane`
- `https://duocall.pages.dev/?call=meeting-123`
- `https://duocall.pages.dev/?call=abc123`
- `https://duocall.pages.dev/` → home screen

---

## Validation Rules (Shared)
```ts
// CALL_ID_MAX_LENGTH = 50
function normalizeCallId(input: string): string {
  return input.trim().slice(0, CALL_ID_MAX_LENGTH)
}
function isValidCallId(id: string): boolean {
  return id.length > 0 && id.length <= CALL_ID_MAX_LENGTH
}
```

---

## Server Room Persistence
- **Option A**: Keep rooms forever (simple, memory grows)
- **Option B**: TTL cleanup (e.g., delete room 24h after last leave)
- **Recommendation**: Start with Option A (max 2 sockets per room, negligible memory)

---

## Migration / Backward Compat
- If user enters numeric 4-10 digit code in input → treat as `callId` (works same)
- No server-side migration needed; new logic handles both

---

## Implementation Order
1. **Shared**: Update validation functions (`normalizeCallId`, `isValidCallId`)
2. **Server**: Replace `PairManager` with `RoomManager` in `pairManager.ts`; update `sockets/index.ts`
3. **Client Router**: Add `parseCallId`, `buildCallUrl`, update `Route` type
4. **Client App**: Parse `callId` on mount, auto-connect, handle navigation
5. **HomeScreen**: Add input + Create/Join buttons, copy link feature
6. **CallStore**: Update `connect(callId)` to send `callId`
7. **Test locally**: Open two tabs with same `?call=test123`
8. **Test persistence**: Leave call, reopen same URL → rejoins

---

## Edge Cases
| Scenario | Behavior |
|----------|----------|
| 3rd user opens same `?call=ID` | Gets `busy` (room full) |
| User refreshes during call | Reconnects to same room (socket.io reconnection) |
| User closes tab, reopens later | Room exists → joins as first peer (waiting) |
| Empty `?call=` or invalid | Treat as no callId → show home screen |
| Special chars in ID | `normalizeCallId` trims, slices; server validates |

---

## Validation Steps
1. **Local**: `npm run dev` → open `http://localhost:5173/?call=test123` in two tabs → should pair
2. **Home screen**: Visit `/` → enter custom ID → "Join Call" → pairs
3. **Create call**: Visit `/` → "Create Call" → redirects to `/?call=XyZ789` → share link
4. **Persistence**: In call, close tab → reopen same URL → rejoins (waiting or paired)
5. **Busy**: Open 3rd tab with same ID → shows "busy" error
6. **Production**: Deploy → test with two devices