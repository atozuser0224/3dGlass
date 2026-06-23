import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// dev: 로컬 HTTPS + LAN(폰) 접속.
// build: GitHub Pages 프로젝트 경로(/3dGlass/) 기준 base.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/3dGlass/" : "/",
  plugins: [basicSsl()],
  server: { host: true },
  preview: { host: true },
}));
