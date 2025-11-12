export default defineNitroPlugin(async () => {
  const sessions = await prisma.wa_auth.findMany()
  for (const s of sessions) {
    startWhatsApp(s.session_id)
  }
  console.log(`🚀 Loaded ${sessions.length} WhatsApp sessions`)
})
