import { eventHandler } from "h3"

export default eventHandler(() => {
  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>WhatsApp Multi-Login Demo</title>
    <style>
      body { font-family: sans-serif; background: #f6f8fa; padding: 2rem; }
      h1 { color: #333; }
      img { max-width: 250px; border: 2px solid #ccc; margin-bottom: 1rem; }
      #log { background: #fff; border: 1px solid #ddd; padding: 1rem; height: 250px; overflow-y: auto; font-family: monospace; }
      input, button { padding: .5rem; font-size: 1rem; margin-right: .5rem; }
      #qr-wrap { display:none; margin-top: 1rem; }
    </style>
  </head>
  <body>
    <h1>📱 WhatsApp Multi-Login Demo</h1>
    <p>Masukkan <b>Session ID</b> (contoh: toko1, toko2) lalu klik <b>Start</b></p>

    <div>
      <input id="session" placeholder="session id" />
      <button id="start">Start WhatsApp</button>
    </div>

    <div id="qr-wrap">
      <h3>Scan QR untuk login</h3>
      <img id="qr" src="" alt="QR Code" />
    </div>

    <h3>Logs:</h3>
    <div id="log"></div>

    <script>
      const ws = new WebSocket("wss://" + location.host + "/_ws");
      const logEl = document.getElementById("log");
      const qrEl = document.getElementById("qr");
      const qrWrap = document.getElementById("qr-wrap");

      function log(msg) {
        const el = document.createElement("div");
        el.textContent = "[" + new Date().toLocaleTimeString() + "] " + msg;
        logEl.appendChild(el);
        logEl.scrollTop = logEl.scrollHeight;
      }

      ws.onopen = () => log("✅ WebSocket connected");

      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        console.log(data);

        if (data.type === "qr") {
          qrEl.src = data.qr;
          qrWrap.style.display = "block";
          log("📷 QR updated for " + data.session_id);
        }

        if (data.type === "status") {
          if (data.status === "connected") {
            qrWrap.style.display = "none";
            log("✅ WhatsApp connected for " + data.session_id + " (" + (data.phone || "-") + ")");
          } else if (data.status === "disconnected") {
            log("❌ Disconnected: " + data.session_id);
          } else if (data.status === "reconnecting") {
            log("⚠️ Reconnecting: " + data.session_id);
          }
        }

        if (data.type === "message") {
          const msg = data.message;
          const name = msg.pushName || "Unknown";
          const text =
            msg.message?.ephemeralMessage?.message?.extendedTextMessage?.text ||
            msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            "(no text)";
          log("💬 [" + data.session_id + "] " + name + ": " + text);
        }
      };

      ws.onclose = () => log("❎ WebSocket disconnected");

      document.getElementById("start").onclick = () => {
        qrEl.src = "";
        qrWrap.style.display = "none";
        const session = document.getElementById("session").value.trim();
        if (!session) return alert("Isi session ID dulu!");
        ws.send(JSON.stringify({ type: "start", sessionId: session }));
        log("🚀 Starting session " + session);
      };
    </script>
  </body>
  </html>
  `;
});
