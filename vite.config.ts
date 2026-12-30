import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    alias: [
      // Vercel keeps data in Turso and photos in Vercel Blob. See src/lib/platform.server.ts for the other option.
      { find: /^\.\/platform\.server$/, replacement: fileURLToPath(new URL("./src/lib/platform-vercel.server.ts", import.meta.url)) },
    ],
  },
  // The card reader loads its engine as a module inside a worker.
  worker: { format: "es" },
  plugins: [tanstackStart({ server: { entry: "server" } }), nitro({ preset: "vercel" }), react()],
});
