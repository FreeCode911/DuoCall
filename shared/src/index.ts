export const ROOM_CODE_LENGTH = 8
export const ROOM_MAX_USERS = 2
export const ROOM_EXPIRE_MINUTES = 30
export const ROOM_CODE_PATTERN = /^[A-Z2-9]{4}-[A-Z2-9]{4}$/

export type NetworkQuality = 'excellent' | 'good' | 'fair' | 'poor'

export type SdpType = 'offer' | 'answer' | 'pranswer' | 'rollback'

export interface SdpPayloadData {
  type?: SdpType
  sdp?: string
}

export interface IceCandidateData {
  candidate?: string
  sdpMid?: string | null
  sdpMLineIndex?: number | null
  usernameFragment?: string | null
}

export interface RoomInfo {
  code: string
  participants: number
}

export interface ChatMessage {
  id: string
  senderId: string
  roomId: string
  text: string
  image?: string
  timestamp: number
  readBy: string[]
  deleted?: boolean
}

export interface IceCandidatePayload {
  to: string
  candidate: IceCandidateData
}

export interface SdpPayload {
  to: string
  sdp: SdpPayloadData
}

export interface TrackStatePayload {
  to: string
  kind: 'video' | 'audio'
  enabled: boolean
}

export interface ServerToClientEvents {
  ping: (cb: () => void) => void
  'room-created': (payload: { code: string }) => void
  'user-joined': (payload: { roomId: string; peerId: string }) => void
  'user-left': (payload: { roomId: string }) => void
  'room-full': () => void
  'room-not-found': () => void
  'room-expired': () => void
  'receive-message': (message: ChatMessage) => void
  offer: (payload: SdpPayload) => void
  answer: (payload: SdpPayload) => void
  'ice-candidate': (payload: IceCandidatePayload) => void
  typing: (payload: { from: string }) => void
  'stop-typing': (payload: { from: string }) => void
  'read-receipt': (payload: { messageId: string; readerId: string }) => void
  'delete-message': (payload: { messageId: string }) => void
  'track-state': (payload: TrackStatePayload) => void
  'peer-left': () => void
}

export interface ClientToServerEvents {
  ping: (cb: () => void) => void
  'create-room': () => void
  'join-room': (code: string) => void
  'leave-room': () => void
  offer: (payload: SdpPayload) => void
  answer: (payload: SdpPayload) => void
  'ice-candidate': (payload: IceCandidatePayload) => void
  'send-message': (message: Omit<ChatMessage, 'id' | 'readBy'> & { id?: string }) => void
  typing: (roomId: string) => void
  'stop-typing': (roomId: string) => void
  'read-receipt': (payload: { messageId: string }) => void
  'delete-message': (payload: { messageId: string }) => void
  'track-state': (payload: TrackStatePayload) => void
}

export type ServerEvents = ServerToClientEvents & ClientToServerEvents
