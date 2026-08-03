import { io } from 'socket.io-client'

const URL = 'http://localhost:3001'
const once = (socket, event, timeout = 6000) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timeout waiting for "${event}"`)), timeout)
    socket.once(event, (payload) => {
      clearTimeout(t)
      resolve(payload)
    })
  })

let failures = 0
function assert(cond, msg) {
  if (cond) console.log('  ok -', msg)
  else {
    failures++
    console.error('  FAIL -', msg)
  }
}

async function main() {
  const A = io(URL, { transports: ['websocket'] })
  const B = io(URL, { transports: ['websocket'] })
  const C = io(URL, { transports: ['websocket'] })
  await Promise.all([once(A, 'connect'), once(B, 'connect'), once(C, 'connect')])
  console.log('connected 3 clients')

  A.emit('create-room')
  const created = await once(A, 'room-created')
  const code = created.code
  assert(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code), `room code format (${code})`)

  const userJoinedB = once(B, 'user-joined')
  const userJoinedA = once(A, 'user-joined')
  B.emit('join-room', code)
  const [bJoined, aJoined] = await Promise.all([userJoinedB, userJoinedA])
  assert(bJoined.roomId === code, 'B joined the room')
  assert(aJoined.peerId === B.id, 'A notified with B peer id')

  const offerA = once(A, 'offer')
  B.emit('offer', { to: A.id, sdp: { type: 'offer', sdp: 'test-offer' } })
  const offerPayload = await offerA
  assert(offerPayload.to === A.id && offerPayload.sdp.sdp === 'test-offer', 'offer relayed to A')

  const answerB = once(B, 'answer')
  A.emit('answer', { to: B.id, sdp: { type: 'answer', sdp: 'test-answer' } })
  const ansPayload = await answerB
  assert(ansPayload.to === B.id && ansPayload.sdp.sdp === 'test-answer', 'answer relayed to B')

  const iceA = once(A, 'ice-candidate')
  B.emit('ice-candidate', { to: A.id, candidate: { candidate: 'candidate:1 1 udp 0 a b 1 typ host' } })
  const icePayload = await iceA
  assert(Boolean(icePayload.candidate), 'ice-candidate relayed to A')

  const ts = once(A, 'track-state')
  B.emit('track-state', { to: A.id, kind: 'video', enabled: false })
  const tsPayload = await ts
  assert(tsPayload.enabled === false && tsPayload.kind === 'video', 'track-state relayed')

  const msgA = once(A, 'receive-message')
  B.emit('send-message', { text: 'hello duocall', roomId: code })
  const msg = await msgA
  assert(
    msg.text === 'hello duocall' && msg.senderId === B.id && Boolean(msg.id) && !msg.image,
    'text message relayed with id and sender',
  )

  const msgImgA = once(A, 'receive-message')
  B.emit('send-message', { text: '', image: 'data:image/png;base64,AAAA', roomId: code })
  const msgImg = await msgImgA
  assert(msgImg.image === 'data:image/png;base64,AAAA', 'image message relayed')

  const sanitizedA = once(A, 'receive-message')
  B.emit('send-message', { text: '  <b>clean</b>\u0000\u0007  ', roomId: code })
  const sanitized = await sanitizedA
  assert(sanitized.text === '<b>clean</b>', 'message text sanitized')

  const rr = once(B, 'read-receipt')
  A.emit('read-receipt', { messageId: msg.id })
  const rrPayload = await rr
  assert(rrPayload.messageId === msg.id && rrPayload.readerId === A.id, 'read receipt relayed')

  const typing = once(A, 'typing')
  B.emit('typing', code)
  const ty = await typing
  assert(ty.from === B.id, 'typing relayed')
  const styping = once(A, 'stop-typing')
  B.emit('stop-typing', code)
  await styping
  assert(true, 'stop-typing relayed')

  const del = once(A, 'delete-message')
  B.emit('delete-message', { messageId: msg.id })
  const delPayload = await del
  assert(delPayload.messageId === msg.id, 'delete-message relayed')

  const ping = await new Promise((resolve, reject) => {
    A.timeout(3000).emit('ping', (err, ...args) => (err ? reject(err) : resolve(args[0])))
  })
  assert(ping === undefined, 'ping ack round-trip')

  const full = once(C, 'room-full')
  C.emit('join-room', code)
  await full
  assert(true, 'third user rejected with room-full')

  const notFound = once(C, 'room-not-found')
  C.emit('join-room', 'ZZZZ-ZZZZ')
  await notFound
  assert(true, 'unknown room rejected with room-not-found')

  const userLeft = once(A, 'user-left')
  B.emit('leave-room')
  const left = await userLeft
  assert(Boolean(left.roomId), 'B leaving notifies A with user-left')

  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} FAILURES`)
  A.close()
  B.close()
  C.close()
  process.exit(failures === 0 ? 0 : 1)
}

main().catch((err) => {
  console.error('ERROR', err)
  process.exit(1)
})
