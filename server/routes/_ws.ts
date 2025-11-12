// simpan list peer buat broadcast
// const peers = new Set<any>()

// export function broadcast(data: any) {
//   const msg = JSON.stringify(data)
//   for (const peer of peers) {
//     try {
//       peer.send(msg)
//     } catch (e) {
//       console.error("Broadcast error:", e)
//     }
//   }
// }
process.on('uncaughtException', err => console.error('UNCAUGHT', err))
process.on('unhandledRejection', err => console.error('UNHANDLED', err))

export default defineWebSocketHandler({
  open(peer) {
    console.log("🔌 WS connected:", peer.id)
    registerWsClient(peer)
    // peers.add(peer)
  },

  message(peer, message) {
    try {
      const data = JSON.parse(message.text())
      console.log({data})
      if (data.type === "start") {
        console.log(`▶️ Start session: ${data.sessionId}`)
  setImmediate(() => startWhatsApp(data.sessionId).catch(console.error));
        peer.send(JSON.stringify({ type: "info", message: `Starting session ${data.sessionId} (dari WS)` }))
      }
    } catch (err) {
      console.error("WS message error:", err)
    }
  },

  close(peer) {
    // peers.delete(peer)
    console.log("❎ WS disconnected:", peer.id)
  },
})
