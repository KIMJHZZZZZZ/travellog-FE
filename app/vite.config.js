import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    // '@' 를 src 폴더로 쓰는 별칭 (import 경로가 짧아짐)
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  // .env가 FE/가 아닌 프로젝트 루트에 있으므로 상위 폴더를 env 탐색 경로로 지정
  envDir: fileURLToPath(new URL('..', import.meta.url))
})
