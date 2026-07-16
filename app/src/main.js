// ── 앱 시작점: App.vue를 index.html의 #app에 꽂는다 ──
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/main.css'

createApp(App).use(router).mount('#app')
