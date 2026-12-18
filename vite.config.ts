import { defineConfig } from "vite";

// Solo su questo computer: 127.0.0.1. Dalla rete di casa (tailnet) ci si arriva con `just webgpu-lab-on`.
export default defineConfig({
  server: { host: "127.0.0.1", port: 5190, strictPort: true, allowedHosts: [".ts.net"] },
  preview: { host: "127.0.0.1", port: 5190, strictPort: true, allowedHosts: [".ts.net"] },
  build: { chunkSizeWarningLimit: 1500 },
});
