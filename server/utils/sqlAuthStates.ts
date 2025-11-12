import { BufferJSON, initAuthCreds, proto } from "baileys"
import type { AuthenticationCreds, SignalDataTypeMap } from "baileys"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export async function useSQLAuthState(sessionId: string) {
  const row = await prisma.wa_auth.findUnique({ where: { session_id: sessionId } })

  let creds: AuthenticationCreds
  let keys: any = {}

  if (row) {
    creds = JSON.parse(row.creds, BufferJSON.reviver)
    keys = JSON.parse(row.keys, BufferJSON.reviver)
  } else {
    creds = initAuthCreds()
    await prisma.wa_auth.create({
      data: {
        session_id: sessionId,
        creds: JSON.stringify(creds, BufferJSON.replacer),
        keys: JSON.stringify(keys, BufferJSON.replacer),
      },
    })
  }

  const saveCreds = async () => {
    await prisma.wa_auth.update({
      where: { session_id: sessionId },
      data: {
        creds: JSON.stringify(creds, BufferJSON.replacer),
        keys: JSON.stringify(keys, BufferJSON.replacer),
      },
    })
  }

  const setKey = async (type: keyof SignalDataTypeMap, ids: string[], value: any[]) => {
    for (let i = 0; i < ids.length; i++) {
      keys[type] = keys[type] || {}
      keys[type][ids[i]] = value[i]
    }
    await saveCreds()
  }

  const getKey = (type: keyof SignalDataTypeMap, ids: string[]) => {
    const result: any = {}
    for (const id of ids) {
      result[id] = keys[type]?.[id]
    }
    return result
  }

  const state = {
    creds,
    keys: {
      get: getKey,
      set: setKey,
    },
  }

  return { state, saveCreds }
}
