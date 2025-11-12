export default eventHandler(async (event) => {
  const id = event.context.params?.session
  const session = await prisma.wa_auth.findUnique({
    where: { session_id: id },
  })
  if (!session) throw createError({ statusCode: 404, message: "Session not found" })

  return { qr: session.last_qr, status: session.status }
})
