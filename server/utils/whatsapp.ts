import makeWASocket, { DisconnectReason } from "@whiskeysockets/baileys"
import pino from "pino"
import QRCode from "qrcode"
import { broadcast } from "../api/ws/index"
import prisma from "./prisma"

const sessions: Record<string, any> = {}
const reconnectCount: Record<string, number> = {}
const wsClients = new Set<WebSocket>()
const qrCodes: Record<string, string | null> = {}


export async function startWhatsApp(session_id: string) {
    try {
        if (sessions[session_id]) {
            const sock = sessions[session_id]
            if (sock?.ws && sock?.ws.readyState === 1) {
                console.log("♻️ Session still active:", session_id)
                return sock
            } else {
                console.log("⚠️ Stale session found, recreating:", session_id)
                try { await sock.logout() } catch { }
                delete sessions[session_id]
            }
        }



        const { state, saveCreds } = await usePrismaAuthState(session_id)
        const sock = makeWASocket({
            auth: state,
            logger: pino({ level: "silent" }),
            printQRInTerminal: false,
        })
        sessions[session_id] = sock

        sock.ev.on("connection.update", async (update) => {
            const { connection, lastDisconnect, qr } = update
            const reason = (lastDisconnect?.error as any)?.output?.statusCode

            if (reconnectCount[session_id] > 15) {
                try { await sock.logout() } catch { }
                delete sessions[session_id]

                await prisma.wa_auth.delete({
                    where: {
                        session_id,
                    },
                })

                delete reconnectCount[session_id]
                broadcast({ type: "status", session_id, status: "terminated" })
                return;
            }

            if (qr && connection !== "close") {
                reconnectCount[session_id] = (reconnectCount[session_id] || 0) + 1
                const qrBase64 = await QRCode.toDataURL(qr)
                // await prisma.wa_auth.update({
                //     where: { session_id },
                //     data: { last_qr: qrBase64, status: "connecting" },
                // })
                qrCodes[session_id] = qrBase64
                broadcast({ type: "qr", session_id, qr: qrBase64 })
            } else {
                console.log("QR gak ada!")
            }

            if (connection === "open") {
                console.log("Koneksi open")
                await new Promise(r => setTimeout(r, 1500)) // delay biar sync
                delete qrCodes[session_id];
                reconnectCount[session_id] = 0
                const jid = sock.user?.id || ""
                const phone = jid.split("@")[0]
                await prisma.wa_auth.update({
                    where: { session_id },
                    data: {
                        phone_number: phone,
                        display_name: sock.user?.name ?? null,
                        status: "connected",
                        connected_at: new Date(),
                        last_qr: null,
                    },
                })
                broadcast({ type: "status", session_id, status: "connected", phone })
            } else if (connection === "close") {
                // console.log("Koneksi close " + reason)

                reconnectCount[session_id] = (reconnectCount[session_id] || 0) + 1
                if (reason !== DisconnectReason.loggedOut) {
                    if (reconnectCount[session_id] > 3) {
                        try { await sock.logout() } catch { }
                        delete sessions[session_id]

                        await prisma.wa_auth.delete({
                            where: {
                                session_id,
                            },
                        })

                        delete reconnectCount[session_id]
                        broadcast({ type: "status", session_id, status: "terminated" })
                    } else {

                        broadcast({ type: "status", session_id, status: "reconnecting" })
                        setTimeout(() => {

                            startWhatsApp(session_id)
                        }, 5000)
                    }

                } else {
                    await prisma.wa_auth.update({
                        where: { session_id },
                        data: { status: "disconnected", disconnected_at: new Date() },
                    })
                    try { await sock.logout() } catch { }
                    delete sessions[session_id]
                    delete reconnectCount[session_id]
                    broadcast({ type: "status", session_id, status: "disconnected" })
                }
            }
        })

        sock.ev.on("creds.update", saveCreds)
        sock.ev.on("messages.upsert", async (m) => {
            const msg = m.messages?.[0]
            if (msg?.key.remoteJid) {
                broadcast({ type: "message", session_id, message: msg })
            }
        })

        return sock
    } catch (error) {
        console.log(error)
    }
}

export async function getQr(session_id: string) {
    if (sessions[session_id]) {
        const sock = sessions[session_id]
        if (sock?.ws && sock?.ws.readyState === 1) {
            console.log("♻️ Session still active:", session_id)
            return sock
        }
    }

    if (qrCodes[session_id]) {
        return qrCodes[session_id];
    }

    startWhatsApp(session_id);

    return false;
}

export function getSocket(session_id: string) {
    if(sessions[session_id]?.ws && sessions[session_id]?.ws.readyState === 1){
        return sessions[session_id];
    }
    return false
}

export function registerWsClient(ws: WebSocket) {
    wsClients.add(ws)
    ws.onclose = () => wsClients.delete(ws)
}

export function broadcast(data: any) {
    const message = JSON.stringify(data)
    wsClients.forEach((ws) => ws.readyState === ws.OPEN && ws.send(message))
}