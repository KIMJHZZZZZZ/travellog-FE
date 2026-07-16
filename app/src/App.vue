<script setup>
// ═══════════════════════════════════════════
//  App.vue — 모든 페이지의 공통 틀
//  GNB(상단바) + RouterView(페이지 꽂히는 자리) + 챗봇(전역)
// ═══════════════════════════════════════════
import GnbHeader from '@/components/GnbHeader.vue'
import ChatbotWidget from '@/components/ChatbotWidget.vue'
</script>

<template>
  <GnbHeader />
  <!-- 현재 URL에 맞는 View가 이 자리에 들어온다 -->
  <main>
    <RouterView />
  </main>
  <!-- SC-06: 라우트가 바뀌어도 사라지지 않는 전역 챗봇 -->
  <ChatbotWidget />
</template>

<style>
main { min-height: calc(100vh - var(--gnb-height)); }
</style>
