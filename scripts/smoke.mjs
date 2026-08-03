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

  const invalid = once(A, 'connection-status')
  A.emit('connect-request', { code: 'abc' })
  const inv = await invalid
  assert(inv.state === 'invalid-code', 'non-numeric code rejected')

  const waiting = once(A, 'connection-status')
  A.emit('connect-request', { code: '1234' })
  const w = await waiting
  assert(w.state === 'waiting', 'first connecter waits')

  const bStatus = once(B, 'connection-status')
  const aStatus = once(A, 'connection-status')
  B.emit('connect-request', { code: '1234' })
  const [bPaired, aPaired] = await Promise.all([bStatus, aStatus])
  assert(bPaired.state === 'paired' && bPaired.peerId === A.id, 'B paired with A')
  assert(aPaired.state === 'paired' && aPaired.peerId === B.id, 'A notified with B peer id')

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
  B.emit('send-message', { text: 'hello duocall' })
  const msg = await msgA
  assert(
    msg.text === 'hello duocall' && msg.senderId === B.id && Boolean(msg.id) && !msg.image,
    'text message relayed with id and sender',
  )

  const msgImgA = once(A, 'receive-message')
  B.emit('send-message', { text: '', image: 'data:image/png;base64,AAAA' })
  const msgImg = await msgImgA
  assert(msgImg.image === 'data:image/png;base64,AAAA', 'image message relayed')

  const sanitizedA = once(A, 'receive-message')
  B.emit('send-message', { text: '  <b>clean</b>\u0000\u0007  ' })
  const sanitized = await sanitizedA
  assert(sanitized.text === '<b>clean</b>', 'message text sanitized')

  const rr = once(B, 'read-receipt')
  A.emit('read-receipt', { messageId: msg.id })
  const rrPayload = await rr
  assert(rrPayload.messageId === msg.id && rrPayload.readerId === A.id, 'read receipt relayed')

  const typing = once(A, 'typing')
  B.emit('typing')
  const ty = await typing
  assert(ty.from === B.id, 'typing relayed')
  const styping = once(A, 'stop-typing')
  B.emit('stop-typing')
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

  const busy = once(C, 'connection-status')
  C.emit('connect-request', { code: '1234' })
  const bz = await busy
  assert(bz.state === 'busy', 'third user with used code rejected with busy')

  const busyDiff = once(C, 'connection-status')
  C.emit('connect-request', { code: '9999' })
  const bzDiff = await busyDiff
  assert(bzDiff.state === 'busy', 'third user with new code rejected with busy')

  const userLeft = once(A, 'user-left')
  B.emit('leave-connection')
  await userLeft
  assert(true, 'B leaving notifies A with user-left')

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
