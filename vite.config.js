import { defineConfig } from "vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// host:true → LAN(같은 와이파이)에서 폰 접속 가능
// basicSsl → HTTPS (모바일 브라우저 카메라 권한에 필수)
export default defineConfig({
  plugins: [basicSsl()],
  server: { host: true },
  preview: { host: true },
});
