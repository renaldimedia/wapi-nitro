import { defineNitroConfig } from "nitropack/config"

// https://nitro.build/config
export default defineNitroConfig({
  compatibilityDate: "latest",
  srcDir: "server",
  imports: {
    dirs: ["server/utils", "server/plugins"],
  },
  experimental: {
    websocket: true
  }
});
