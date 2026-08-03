import type { SdpPayloadData, IceCandidateData } from '@duocall/shared'

export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
]

export type SendSignal = (
  event: 'offer' | 'answer' | 'ice-candidate',
  to: string,
  payload: RTCSessionDescriptionInit | RTCIceCandidateInit,
) => void

export interface SessionCallbacks {
  onRemoteStream: (stream: MediaStream) => void
  onRemoteTrackState: (kind: 'video' | 'audio', enabled: boolean) => void
  onConnectionState: (state: RTCPeerConnectionState) => void
}

/**
 * An RTCPeerConnection wrapper with a deterministic, single-initiator
 * negotiation model: exactly one peer (the "initiator", i.e. the joiner)
 * creates and sends offers; the other peer answers. Both peers attach their
 * local tracks when the session is created, so the answer carries the
 * answering peer's video and audio. This avoids offer/answer glare, which
 * can otherwise intermittently drop one side's tracks.
 */
export class RTCSession {
  readonly pc: RTCPeerConnection
  readonly initiator: boolean
  peerId: string

  private callbacks: SessionCallbacks
  private send: SendSignal
  private localStream: MediaStream | null = null
  private closed = false

  constructor(opts: {
    peerId: string
    initiator: boolean
    send: SendSignal
    callbacks: SessionCallbacks
    iceServers?: RTCIceServer[]
  }) {
    this.peerId = opts.peerId
    this.initiator = opts.initiator
    this.send = opts.send
    this.callbacks = opts.callbacks
    this.pc = new RTCPeerConnection({
      iceServers: opts.iceServers ?? ICE_SERVERS,
      iceCandidatePoolSize: 4,
    })
    this.pc.onnegotiationneeded = this.onNegotiationNeeded
    this.pc.ontrack = this.onTrack
    this.pc.onicecandidate = this.onIceCandidate
    this.pc.onconnectionstatechange = () => {
      if (!this.closed) this.callbacks.onConnectionState(this.pc.connectionState)
    }
  }

  addLocalStream(stream: MediaStream): void {
    if (!stream || this.localStream) return
    this.localStream = stream
    for (const track of stream.getTracks()) {
      this.pc.addTrack(track, stream)
    }
  }

  updateLocalStream(stream: MediaStream): void {
    this.localStream = stream
  }

  setAudioEnabled(enabled: boolean): void {
    this.localStream?.getAudioTracks().forEach((t) => {
      t.enabled = enabled
    })
  }

  setVideoEnabled(enabled: boolean): void {
    this.localStream?.getVideoTracks().forEach((t) => {
      t.enabled = enabled
    })
  }

  async replaceVideoTrack(track: MediaStreamTrack | null): Promise<void> {
    const sender = this.pc.getSenders().find((s) => s.track?.kind === 'video')
    if (!sender) return
    try {
      await sender.replaceTrack(track)
    } catch (err) {
      console.error('[rtc] replaceVideoTrack failed', err)
    }
  }

  async restartIce(): Promise<void> {
    if (this.closed) return
    if (!this.initiator) return
    try {
      if (typeof this.pc.restartIce === 'function') {
        this.pc.restartIce()
      } else {
        await this.ensureNegotiation()
      }
    } catch (err) {
      console.error('[rtc] restartIce failed', err)
    }
  }

  async ensureNegotiation(): Promise<void> {
    if (!this.initiator || this.closed) return
    if (this.pc.signalingState !== 'stable') return
    await this.onNegotiationNeeded()
  }

  async onRemoteOffer(description: SdpPayloadData): Promise<void> {
    if (!description.type || description.type !== 'offer') return
    await this.pc.setRemoteDescription({
      type: description.type,
      sdp: description.sdp,
    })
    await this.pc.setLocalDescription()
    if (this.pc.localDescription) {
      this.send('answer', this.peerId, this.pc.localDescription)
    }
  }

  async onRemoteAnswer(description: SdpPayloadData): Promise<void> {
    if (!description.type || description.type !== 'answer') return
    await this.pc.setRemoteDescription({
      type: description.type,
      sdp: description.sdp,
    })
  }

  async onRemoteIceCandidate(candidate: IceCandidateData): Promise<void> {
    try {
      await this.pc.addIceCandidate(candidate)
    } catch (err) {
      if (!this.closed) throw err
    }
  }

  close(): void {
    this.closed = true
    this.pc.onnegotiationneeded = null
    this.pc.ontrack = null
    this.pc.onicecandidate = null
    this.pc.onconnectionstatechange = null
    this.pc.close()
  }

  private onNegotiationNeeded = async (): Promise<void> => {
    if (!this.initiator || this.closed) return
    if (this.pc.signalingState !== 'stable') return
    try {
      await this.pc.setLocalDescription()
      if (this.pc.localDescription) {
        this.send('offer', this.peerId, this.pc.localDescription)
      }
    } catch (err) {
      console.error('[rtc] negotiation failed', err)
    }
  }

  private onIceCandidate = (event: RTCPeerConnectionIceEvent): void => {
    if (event.candidate) {
      this.send('ice-candidate', this.peerId, event.candidate.toJSON())
    }
  }

  private onTrack = (event: RTCTrackEvent): void => {
    const kind: 'video' | 'audio' = event.track.kind === 'video' ? 'video' : 'audio'
    const track = event.track
    this.callbacks.onRemoteTrackState(kind, !track.muted)
    track.onmute = () => this.callbacks.onRemoteTrackState(kind, false)
    track.onunmute = () => this.callbacks.onRemoteTrackState(kind, true)
    this.callbacks.onRemoteStream(new MediaStream([track]))
  }
}
