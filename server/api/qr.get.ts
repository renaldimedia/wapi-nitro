
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const session_id = query.session_id as string

  if (!session_id) {
    throw createError({
      statusCode: 400,
      message: "Missing session_id parameter",
    })
  }

  const qr = await getQr(session_id);
  if (!qr) {
    return { connected: false, qr: null, message: "QR belum tersedia", retry_sec: 15 };
  }

  return { connected: false, qr };
});