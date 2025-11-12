// import { getSocket, isReady } from "~/server/utils/whatsapp";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const { from, to, message } = body;

   if (!from || !to || !message) {
    throw createError({
      statusCode: 400,
      message: "Missing parameter!",
    })
  }

  const whatsapp = getSocket(from)

  if (!whatsapp) {
    return { error: true, message: "WhatsApp belum terhubung" };
  }
  await whatsapp.sendMessage(`${to}@s.whatsapp.net`, { text: message });
  return { success: true };
});
