import {
  initAuthCreds,
  BufferJSON,
  type AuthenticationCreds,
  type SignalDataTypeMap
} from "@whiskeysockets/baileys"
import type { SignalKeyStore } from "@whiskeysockets/baileys/lib/Types"

export async function usePrismaAuthState(session_id: string) {
  let session = await prisma.wa_auth.findUnique({ where: { session_id } })

  if (!session) {
    session = await prisma.wa_auth.create({
      data: {
        session_id,
        creds: JSON.stringify(initAuthCreds(), BufferJSON.replacer),
        keys: JSON.stringify({}, BufferJSON.replacer),
        status: "disconnected",
      },
    })
  }

  let creds: AuthenticationCreds = JSON.parse(session.creds, BufferJSON.reviver)
  let keysData: Record<string, Record<string, any>> = JSON.parse(session.keys, BufferJSON.reviver)

  const writeData = async () => {
    await prisma.wa_auth.update({
      where: { session_id },
      data: {
        creds: JSON.stringify(creds, BufferJSON.replacer),
        keys: JSON.stringify(keysData, BufferJSON.replacer),
        updated_at: new Date(),
      },
    })
  }

  const state = {
    creds,
    keys: {
      get: async (type: keyof SignalDataTypeMap, ids: string[]) => {
        const data: any = {}
        keysData[type] ??= {}
        for (const id of ids) data[id] = keysData[type][id] || null
        return data
      },
      set: async (data: SignalKeyStore) => {
        for (const _type in data) {
          const type = _type as keyof SignalDataTypeMap
          keysData[type] ??= {}
          Object.assign(keysData[type], data[type])
        }
        await writeData()
      },
    },
  }

  const saveCreds = async () => {
    await writeData()
  }

  return { state, saveCreds }
}
