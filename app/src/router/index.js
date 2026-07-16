// ═══════════════════════════════════════════
//  라우팅 표 — 화면설계서 1p 라우팅 트리 그대로
//  URL ↔ View(페이지 파일) 연결만 담당한다
// ═══════════════════════════════════════════
import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },                      // SC-01
    { path: '/map', name: 'map', component: () => import('@/views/MapView.vue') },                     // SC-02 (?dest=:id)
    { path: '/community', name: 'community', component: () => import('@/views/CommunityListView.vue') }, // SC-03
    { path: '/community/write', name: 'post-write', component: () => import('@/views/PostFormView.vue') }, // SC-05 (작성)
    { path: '/community/:id', name: 'post-detail', component: () => import('@/views/PostDetailView.vue') }, // SC-04
    { path: '/community/:id/edit', name: 'post-edit', component: () => import('@/views/PostFormView.vue') }, // SC-05 (수정)
  ],
  // 페이지 이동 시 항상 맨 위로 스크롤
  scrollBehavior: () => ({ top: 0 }),
})

export default router
