import { create } from 'zustand'
import type { ChatMessage, NetworkQuality } from '@duocall/shared'
import { RTCSession, type SessionCallbacks } from '@/services/rtc'
import { getSocket } from '@/services/socket'
import { getUserMedia, getScreenShareStream, stopStream } from '@/services/media'
import { getDevices } from '@/services/devices'
import { sounds, vibrate } from '@/services/audio'
import { computeConnectionStats } from '@/services/stats'
import { useSettingsStore } from './useSettingsStore'
import { normalizeCodeForClient, isValidRoomCode, roomUrl } from '@/services/room'
import { pushUrl, redirectAway, markAppClosed } from '@/services/router'

export type CallPhase = 'idle' | 'connecting' | 'in-call' | 'reconnecting' | 'ended'

export interface ConnectionStats {
  ping: number | null
  bitrate: number | null
  rtt: number | null
  quality: NetworkQuality
}

export const initialConnectionStats: ConnectionStats = {
  ping: null,
  bitrate: null,
  rtt: null,
  quality: 'good',
}

interface CallState {
  screen: 'home' | 'call'
  phase: CallPhase
  roomCode: string | null
  myId: string | null
  peerId: string | null
  isHost: boolean
  localStream: MediaStream | null
  remoteStream: MediaStream | null
  cameraOn: boolean
  micOn: boolean
  screenSharing: boolean
  remoteCameraOn: boolean
  remoteMicOn: boolean
  chatOpen: boolean
  settingsOpen: boolean
  messages: ChatMessage[]
  peerTyping: boolean
  callStartedAt: number | null
  connectionStats: ConnectionStats
  error: string | null
}

interface CallActions {
  createRoom: () => Promise<void>
  joinRoom: (code: string) => Promise<void>
  rejoinRoom: () => void
  hangUp: () => void
  toggleCamera: () => void
  toggleMic: () => void
  toggleScreenShare: () => Promise<void>
  switchCamera: () => Promise<void>
  applyMediaSettings: () => Promise<void>
  toggleChat: () => void
  setChatOpen: (open: boolean) => void
  setSettingsOpen: (open: boolean) => void
  sendMessage: (text: string, image?: string) => void
  deleteMessage: (id: string) => void
  startTyping: () => void
  stopTyping: () => void
  dismissError: () => void
  setPhase: (phase: CallPhase) => void
  onRoomCreated: (code: string) => void
  onPeerJoined: (peerId: string) => void
  onPeerLeft: () => void
  failJoin: (message: string) => void
  setPeerTyping: (typing: boolean) => void
  receiveRemoteMessage: (message: ChatMessage) => void
  applyReadReceipt: (messageId: string, readerId: string) => void
  applyRemoteDelete: (messageId: string) => void
}

export type CallStore = CallState & CallActions

const resetState: CallState = {
  screen: 'home',
  phase: 'idle',
  roomCode: null,
  myId: null,
  peerId: null,
  isHost: false,
  localStream: null,
  remoteStream: null,
  cameraOn: true,
  micOn: false,
  screenSharing: false,
  remoteCameraOn: true,
  remoteMicOn: true,
  chatOpen: false,
  settingsOpen: false,
  messages: [],
  peerTyping: false,
  callStartedAt: null,
  connectionStats: initialConnectionStats,
  error: null,
}

let session: RTCSession | null = null
let sessionGen = 0
let remoteStreamRef: MediaStream | null = null
let statsTimer: number | null = null
let restartTimer: number | null = null
let typingClearTimer: number | null = null
let screenShareStream: MediaStream | null = null

function closeSession(): void {
  if (session) {
    session.close()
    session = null
  }
  sessionGen++
}

function stopStatsTimer(): void {
  if (statsTimer !== null) {
    clearInterval(statsTimer)
    statsTimer = null
  }
  if (restartTimer !== null) {
    clearTimeout(restartTimer)
    restartTimer = null
  }
}

function pushRemoteTrack(stream: MediaStream): void {
  if (!remoteStreamRef) remoteStreamRef = new MediaStream()
  for (const track of stream.getTracks()) {
    if (!remoteStreamRef.getTracks().includes(track)) remoteStreamRef.addTrack(track)
  }
  useCallStore.setState({ remoteStream: new MediaStream(remoteStreamRef.getTracks()) })
}

function measurePing(): Promise<number | null> {
  return new Promise((resolve) => {
    const socket = getSocket()
    const start = performance.now()
    const timeout = setTimeout(() => resolve(null), 3000)
    socket.emit('ping', () => {
      clearTimeout(timeout)
      resolve(Math.round(performance.now() - start))
    })
  })
}

function startStatsTimer(): void {
  stopStatsTimer()
  statsTimer = window.setInterval(async () => {
    const current = session
    if (!current) return
    const [raw, ping] = await Promise.all([
      computeConnectionStats(current.pc),
      measurePing().catch(() => null),
    ])
    useCallStore.setState({
      connectionStats: { ping, bitrate: raw.bitrate, rtt: raw.rtt, quality: raw.quality },
    })
  }, 2500)
}

function scheduleIceRestart(gen: number): void {
  if (restartTimer !== null) clearTimeout(restartTimer)
  restartTimer = window.setTimeout(() => {
    if (session && gen === sessionGen && session.pc.connectionState !== 'connected') {
      void session.restartIce()
    }
  }, 1200)
}

async function acquireLocalMedia(): Promise<MediaStream | null> {
  const settings = useSettingsStore.getState()
  try {
    return await getUserMedia({
      videoDeviceId: settings.videoDeviceId || undefined,
      audioInputDeviceId: settings.audioInputDeviceId || undefined,
      resolution: settings.resolution,
    })
  } catch {
    return null
  }
}

function releaseMedia(): void {
  stopStream(useCallStore.getState().localStream)
  stopStream(screenShareStream)
  screenShareStream = null
  remoteStreamRef = null
}

let realtimeInitialized = false

export function initRealtime(): void {
  if (realtimeInitialized) return
  realtimeInitialized = true
  const socket = getSocket()
  let wasConnected = false

  socket.on('connect', () => {
    const s = useCallStore.getState()
    if (s.screen === 'call') {
      useCallStore.setState({ myId: socket.id ?? null })
      if (wasConnected && s.roomCode) {
        s.rejoinRoom()
      }
    }
    wasConnected = true
  })

  socket.on('disconnect', () => {
    const s = useCallStore.getState()
    if (s.screen === 'call' && s.phase !== 'ended') {
      s.setPhase('reconnecting')
    }
  })

  socket.on('room-created', ({ code }) => useCallStore.getState().onRoomCreated(code))
  socket.on('user-joined', ({ peerId }) => useCallStore.getState().onPeerJoined(peerId))
  socket.on('user-left', () => useCallStore.getState().onPeerLeft())
  socket.on('room-full', () => useCallStore.getState().failJoin('This room is full. Only two people can join.'))
  socket.on('room-not-found', () => useCallStore.getState().failJoin('Room not found or expired.'))

  socket.on('offer', async (payload) => {
    const { myId, peerId } = useCallStore.getState()
    if (!session || payload.to !== myId || session.peerId !== peerId) return
    try {
      await session.onRemoteOffer(payload.sdp)
    } catch (err) {
      console.error('[signaling] offer failed', err)
    }
  })

  socket.on('answer', async (payload) => {
    const { myId, peerId } = useCallStore.getState()
    if (!session || payload.to !== myId || session.peerId !== peerId) return
    try {
      await session.onRemoteAnswer(payload.sdp)
    } catch (err) {
      console.error('[signaling] answer failed', err)
    }
  })

  socket.on('ice-candidate', async (payload) => {
    const { myId, peerId } = useCallStore.getState()
    if (!session || payload.to !== myId || session.peerId !== peerId) return
    try {
      await session.onRemoteIceCandidate(payload.candidate)
    } catch (err) {
      console.error('[signaling] ice failed', err)
    }
  })

  socket.on('track-state', ({ kind, enabled }) => {
    useCallStore.setState(
      kind === 'video' ? { remoteCameraOn: enabled } : { remoteMicOn: enabled },
    )
  })

  socket.on('receive-message', (message) => useCallStore.getState().receiveRemoteMessage(message))
  socket.on('typing', () => useCallStore.getState().setPeerTyping(true))
  socket.on('stop-typing', () => useCallStore.getState().setPeerTyping(false))
  socket.on('read-receipt', ({ messageId, readerId }) =>
    useCallStore.getState().applyReadReceipt(messageId, readerId),
  )
  socket.on('delete-message', ({ messageId }) => useCallStore.getState().applyRemoteDelete(messageId))
}

export const useCallStore = create<CallStore>()((set, get) => ({
  ...resetState,

  createRoom: async () => {
    set({
      screen: 'call',
      phase: 'connecting',
      isHost: true,
      error: null,
      messages: [],
      peerId: null,
      roomCode: null,
      remoteStream: null,
      connectionStats: initialConnectionStats,
    })
    const stream = await acquireLocalMedia()
    if (!stream) {
      set({ screen: 'home', error: 'Camera or microphone is not available. Please allow permissions and try again.' })
      return
    }
    set({ localStream: stream, cameraOn: true, micOn: false, myId: getSocket().id ?? null })
    getSocket().emit('create-room')
  },

  joinRoom: async (code) => {
    const normalized = normalizeCodeForClient(code)
    if (!normalized || !isValidRoomCode(normalized)) {
      set({ error: 'Invalid room code. Use the format XXXX-XXXX.' })
      return
    }
    set({
      screen: 'call',
      phase: 'connecting',
      isHost: false,
      error: null,
      messages: [],
      peerId: null,
      roomCode: normalized,
      remoteStream: null,
      connectionStats: initialConnectionStats,
    })
    const stream = await acquireLocalMedia()
    if (!stream) {
      set({ screen: 'home', error: 'Camera or microphone is not available. Please allow permissions and try again.' })
      return
    }
    set({ localStream: stream, cameraOn: true, micOn: false, myId: getSocket().id ?? null })
    pushUrl(roomUrl(normalized))
    getSocket().emit('join-room', normalized)
  },

  rejoinRoom: () => {
    const { roomCode, isHost } = get()
    if (!roomCode) return
    closeSession()
    remoteStreamRef = null
    set({ peerId: null, remoteStream: null, phase: 'reconnecting' })
    if (isHost) {
      getSocket().emit('create-room')
    } else {
      getSocket().emit('join-room', roomCode)
    }
  },

  hangUp: () => {
    if (get().phase !== 'ended') {
      sounds.ended()
      vibrate([100, 60, 120])
    }
    closeSession()
    stopStatsTimer()
    getSocket().emit('leave-room')
    releaseMedia()
    set({ ...resetState })
    markAppClosed()
    try {
      window.close()
    } catch {
      /* ignore */
    }
    if (!window.closed) {
      redirectAway()
    }
  },

  toggleCamera: () => {
    const { cameraOn, peerId } = get()
    const next = !cameraOn
    set({ cameraOn: next })
    session?.setVideoEnabled(next)
    if (peerId) getSocket().emit('track-state', { to: peerId, kind: 'video', enabled: next })
  },

  toggleMic: () => {
    const { micOn, peerId } = get()
    const next = !micOn
    set({ micOn: next })
    session?.setAudioEnabled(next)
    if (peerId) getSocket().emit('track-state', { to: peerId, kind: 'audio', enabled: next })
  },

  toggleScreenShare: async () => {
    if (get().screenSharing) {
      const { localStream } = get()
      stopStream(screenShareStream)
      screenShareStream = null
      const stream = await acquireLocalMedia()
      if (stream) {
        const newCam = stream.getVideoTracks()[0] ?? null
        await session?.replaceVideoTrack(newCam)
        const oldVideo = localStream?.getVideoTracks()[0]
        if (oldVideo && newCam) {
          localStream?.removeTrack(oldVideo)
          oldVideo.stop()
          localStream.addTrack(newCam)
        }
        stopStream(stream)
        set({ localStream: new MediaStream(localStream?.getTracks() ?? []) })
        session?.setVideoEnabled(get().cameraOn)
      }
      set({ screenSharing: false })
      return
    }

    try {
      const displayStream = await getScreenShareStream()
      const screenTrack = displayStream.getVideoTracks()[0]
      if (!screenTrack) {
        stopStream(displayStream)
        return
      }
      await session?.replaceVideoTrack(screenTrack)
      screenShareStream = displayStream
      set({ screenSharing: true })
      screenTrack.onended = () => {
        if (get().screenSharing) void get().toggleScreenShare()
      }
    } catch {
      /* user cancelled */
    }
  },

  switchCamera: async () => {
    const devices = await getDevices()
    const cams = devices.cameras
    if (cams.length < 2) return
    const currentId = useSettingsStore.getState().videoDeviceId
    const idx = Math.max(
      0,
      cams.findIndex((c) => c.deviceId === currentId),
    )
    const next = cams[(idx + 1) % cams.length]
    if (!next) return
    useSettingsStore.getState().setVideoDevice(next.deviceId)
    await get().applyMediaSettings()
  },

  applyMediaSettings: async () => {
    if (get().screenSharing) return
    const settings = useSettingsStore.getState()
    const prev = get().localStream
    if (!prev) return
    try {
      const stream = await getUserMedia({
        videoDeviceId: settings.videoDeviceId || undefined,
        audioInputDeviceId: settings.audioInputDeviceId || undefined,
        resolution: settings.resolution,
      })
      const newVideo = stream.getVideoTracks()[0] ?? null
      const newAudio = stream.getAudioTracks()[0] ?? null
      if (session) {
        await session.replaceVideoTrack(newVideo)
        const audioSender = session.pc.getSenders().find((s) => s.track?.kind === 'audio')
        if (audioSender && newAudio) await audioSender.replaceTrack(newAudio)
      }
      for (const t of prev.getTracks()) {
        prev.removeTrack(t)
        t.stop()
      }
      if (newVideo) prev.addTrack(newVideo)
      if (newAudio) prev.addTrack(newAudio)
      stopStream(stream)
      const refreshed = new MediaStream(prev.getTracks())
      session?.updateLocalStream(refreshed)
      session?.setAudioEnabled(get().micOn)
      session?.setVideoEnabled(get().cameraOn)
      set({ localStream: refreshed })
    } catch {
      set({ error: 'Could not apply the selected media settings.' })
    }
  },

  toggleChat: () => set((s) => ({ chatOpen: !s.chatOpen })),
  setChatOpen: (chatOpen) => set({ chatOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),

  sendMessage: (text, image) => {
    const trimmed = text.trim()
    if (!trimmed && !image) return
    const { roomCode, myId, messages } = get()
    const id = crypto.randomUUID()
    const message: ChatMessage = {
      id,
      senderId: myId ?? 'me',
      roomId: roomCode ?? '',
      text: trimmed,
      image,
      timestamp: Date.now(),
      readBy: [],
      deleted: false,
    }
    set({ messages: [...messages, message] })
    getSocket().emit('send-message', {
      id,
      senderId: message.senderId,
      roomId: message.roomId,
      text: trimmed,
      image,
      timestamp: message.timestamp,
      deleted: false,
    })
  },

  deleteMessage: (id) => {
    const { messages } = get()
    const target = messages.find((m) => m.id === id)
    if (!target || target.senderId !== get().myId) return
    set({ messages: messages.map((m) => (m.id === id ? { ...m, deleted: true } : m)) })
    getSocket().emit('delete-message', { messageId: id })
  },

  startTyping: () => getSocket().emit('typing', get().roomCode ?? ''),
  stopTyping: () => getSocket().emit('stop-typing', get().roomCode ?? ''),

  dismissError: () => set({ error: null }),

  setPhase: (phase) => set({ phase }),

  onRoomCreated: (code) => {
    set({ roomCode: code })
    pushUrl(roomUrl(code))
  },

  onPeerJoined: (peerId) => {
    const { localStream, isHost } = get()
    if (get().peerId === peerId) return
    sounds.joined()
    vibrate([80, 60, 120])
    closeSession()
    remoteStreamRef = null
    const gen = sessionGen
    const initiator = !isHost
    const callbacks: SessionCallbacks = {
      onRemoteStream: (stream) => {
        if (gen !== sessionGen) return
        pushRemoteTrack(stream)
      },
      onRemoteTrackState: (kind, enabled) => {
        if (gen !== sessionGen) return
        set(kind === 'video' ? { remoteCameraOn: enabled } : { remoteMicOn: enabled })
      },
      onConnectionState: (state) => {
        if (gen !== sessionGen) return
        if (state === 'connected') {
          if (restartTimer !== null) clearTimeout(restartTimer)
          set((s) => ({
            phase: 'in-call',
            callStartedAt: s.callStartedAt ?? Date.now(),
          }))
          startStatsTimer()
          sounds.connect()
        } else if (state === 'disconnected') {
          set({ phase: 'reconnecting' })
          scheduleIceRestart(gen)
        } else if (state === 'failed' || state === 'closed') {
          set({ phase: 'reconnecting' })
          scheduleIceRestart(gen)
        }
      },
    }

    session = new RTCSession({
      peerId,
      initiator,
      send: (event, to, payload) => {
        const socket = getSocket()
        if (event === 'offer' || event === 'answer') {
          socket.emit(event, { to, sdp: payload as RTCSessionDescriptionInit })
        } else {
          socket.emit('ice-candidate', { to, candidate: payload as RTCIceCandidateInit })
        }
      },
      callbacks,
    })
    set({ peerId, phase: 'connecting' })
    if (localStream) {
      session.addLocalStream(localStream)
      session.setAudioEnabled(get().micOn)
      session.setVideoEnabled(get().cameraOn)
    }
    if (initiator) {
      void session.ensureNegotiation()
    }
  },

  onPeerLeft: () => {
    sounds.left()
    vibrate([100, 60])
    set({ phase: 'ended' })
    window.setTimeout(() => {
      const s = useCallStore.getState()
      if (s.phase === 'ended') s.hangUp()
    }, 1800)
  },

  failJoin: (message) => {
    closeSession()
    stopStatsTimer()
    releaseMedia()
    set({ ...resetState, screen: 'home', error: message })
  },

  setPeerTyping: (typing) => {
    if (typingClearTimer !== null) clearTimeout(typingClearTimer)
    set({ peerTyping: typing })
    if (typing) {
      typingClearTimer = window.setTimeout(() => set({ peerTyping: false }), 3500)
    }
  },

  receiveRemoteMessage: (message) => {
    if (message.senderId === get().myId) return
    sounds.message()
    vibrate(40)
    set({ messages: [...get().messages, message] })
    if (!message.readBy.includes(get().myId ?? 'me')) {
      getSocket().emit('read-receipt', { messageId: message.id })
      get().applyReadReceipt(message.id, get().myId ?? 'me')
    }
  },

  applyReadReceipt: (messageId, readerId) => {
    set({
      messages: get().messages.map((m) =>
        m.id === messageId && !m.readBy.includes(readerId)
          ? { ...m, readBy: [...m.readBy, readerId] }
          : m,
      ),
    })
  },

  applyRemoteDelete: (messageId) => {
    set({
      messages: get().messages.map((m) => (m.id === messageId ? { ...m, deleted: true } : m)),
    })
  },
}))
