export default eventHandler(async () => {
  return await prisma.wa_auth.findMany({
    orderBy: { updated_at: "desc" },
  })
})
