import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// dev: 로컬 HTTPS + LAN(폰) 접속.
// build: GitHub Pages 프로젝트 경로(/3dGlass/) 기준 base.
// NO_SSL=1 이면 평문 http (localhost 개발/자동테스트용). 기본은 HTTPS(폰/LAN).
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/3dGlass/" : "/",
  plugins: process.env.NO_SSL ? [] : [basicSsl()],
  server: { host: true },
  preview: { host: true },
}));
