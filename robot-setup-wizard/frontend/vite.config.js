import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": resolve(__dirname, "src"),
        },
    },
    server: {
        host: "0.0.0.0",
        port: 5173,
        proxy: {
            "/api": "http://127.0.0.1:8080",
            "/models": "http://127.0.0.1:8080",
            "/previews": "http://127.0.0.1:8080",
        },
    },
    build: {
        outDir: "dist",
        assetsInlineLimit: 4096,
        chunkSizeWarningLimit: 1500,
    },
});
