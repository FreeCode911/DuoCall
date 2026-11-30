export const CONNECT_CODE_MIN_LENGTH = 4
export const CONNECT_CODE_MAX_LENGTH = 10

export const CALL_ID_MAX_LENGTH = 50

export function normalizeConnectCode(input: string): string {
  return input.replace(/[^0-9]/g, '').slice(0, CONNECT_CODE_MAX_LENGTH)
}

export function isValidConnectCode(code: string): boolean {
  return code.length >= CONNECT_CODE_MIN_LENGTH && code.length <= CONNECT_CODE_MAX_LENGTH
}

export function normalizeCallId(input: string): string {
  return input.trim().slice(0, CALL_ID_MAX_LENGTH)
}

export function isValidCallId(id: string): boolean {
  return id.length > 0 && id.length <= CALL_ID_MAX_LENGTH
}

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

export type ConnectionStatusPayload =
  | { state: 'waiting' }
  | { state: 'paired'; peerId: string }
  | { state: 'busy' }
  | { state: 'invalid-call-id' }

export interface ServerToClientEvents {
  ping: (cb: () => void) => void
  'connection-status': (payload: ConnectionStatusPayload) => void
  'user-left': () => void
  'receive-message': (message: ChatMessage) => void
  offer: (payload: SdpPayload) => void
  answer: (payload: SdpPayload) => void
  'ice-candidate': (payload: IceCandidatePayload) => void
  typing: (payload: { from: string }) => void
  'stop-typing': (payload: { from: string }) => void
  'read-receipt': (payload: { messageId: string; readerId: string }) => void
  'delete-message': (payload: { messageId: string }) => void
  'track-state': (payload: TrackStatePayload) => void
}

export interface ClientToServerEvents {
  ping: (cb: () => void) => void
  'connect-request': (payload: { callId: string }) => void
  'leave-connection': () => void
  offer: (payload: SdpPayload) => void
  answer: (payload: SdpPayload) => void
  'ice-candidate': (payload: IceCandidatePayload) => void
  'send-message': (message: Omit<ChatMessage, 'id' | 'readBy'> & { id?: string }) => void
  typing: () => void
  'stop-typing': () => void
  'read-receipt': (payload: { messageId: string }) => void
  'delete-message': (payload: { messageId: string }) => void
  'track-state': (payload: TrackStatePayload) => void
}

export type ServerEvents = ServerToClientEvents & ClientToServerEvents
