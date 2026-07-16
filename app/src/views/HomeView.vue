<script setup>
// ═══════════════════════════════════════════
// SC-01 홈 — 오늘의 여행 추천 캐러셀 + 최근 여행 후기
// ═══════════════════════════════════════════
import { ref, onMounted } from 'vue'
import { fetchRecommendations, fetchPosts } from '@/api'
import RecoCarousel from '@/components/RecoCarousel.vue'
import PostRow from '@/components/PostRow.vue'

const places = ref([])
const recentPosts = ref([])

// 후기 정렬 옵션
const sort = ref('id_desc')
const sortOptions = [
  { key: 'id_desc', label: '최신순' },
  { key: 'id_asc', label: '오래된순' },
  { key: 'views', label: '조회순' },
]

async function loadRecent() {
  const { items } = await fetchPosts(1, '', 4, sort.value) // 최근 4건
  recentPosts.value = items
}
function changeSort(key) {
  sort.value = key
  loadRecent()
}

// onMounted: 이 화면이 브라우저에 그려진 직후 1번 실행됨
onMounted(async () => {
  places.value = await fetchRecommendations()
  await loadRecent()
})

// 새로고침: 추천 목록은 모듈 로드 시 랜덤 선정되므로 F5로 새 조합을 뽑는다
function refreshRecommendations() {
  window.location.reload()
}
</script>

<template>
  <div class="page">
    <div class="container">
      <!-- 히어로: 서비스 한 줄 소개 -->
      <section class="hero">
        <p class="hero-eyebrow">남도의 계절을 따라</p>
        <div class="hero-title-row">
          <h1 class="hero-title">오늘의 여행 추천지</h1>
          <!-- 새로고침: F5(전체 리로드)로 추천지를 다른 랜덤 지역으로 교체 -->
          <button class="refresh-btn" @click="refreshRecommendations" aria-label="추천지 새로고침" title="새로고침">
            <svg class="refresh-ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                d="M20 11a8 8 0 1 0-.6 4M20 5v6h-6" />
            </svg>
            <span class="refresh-label">새로고침</span>
          </button>
        </div>
        <p class="hero-sub">마음에 드는 곳을 고르면, 지도에서 바로 이어집니다.</p>
      </section>

      <!-- ②③ 추천 캐러셀 (시그니처) -->
      <RecoCarousel v-if="places.length" :places="places" />
      <p v-else class="loading">추천 여행지를 불러오는 중…</p>

      <!-- ④ 최근 여행 후기 -->
      <section class="recent">
        <div class="recent-head">
          <h2 class="section-title">최근 여행 후기</h2>
          <div class="recent-head-right">
            <div class="sortbar">
              <button
                v-for="opt in sortOptions"
                :key="opt.key"
                class="sort-btn"
                :class="{ on: sort === opt.key }"
                @click="changeSort(opt.key)"
              >{{ opt.label }}</button>
            </div>
            <RouterLink to="/community" class="more">전체 보기 ›</RouterLink>
          </div>
        </div>
        <div class="recent-list">
          <PostRow v-for="(p, i) in recentPosts" :key="p.id" :post="p" :no="i + 1" />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.hero { text-align: center; margin-bottom: 28px; }
.hero-eyebrow {
  font-size: 13px; font-weight: 600; letter-spacing: 2px;
  color: var(--color-primary); margin-bottom: 6px;
}
.hero-title-row {
  display: flex; align-items: center; justify-content: center; gap: 12px;
  flex-wrap: wrap;
}
.hero-title { font-size: 32px; font-weight: 800; letter-spacing: -0.5px; }
.hero-sub { color: var(--color-sub); margin-top: 8px; }

/* 새로고침 버튼 */
.refresh-btn {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 14px; border: 1px solid var(--color-line); border-radius: var(--radius-pill);
  background: #fff; color: var(--color-sub); font-size: 14px; font-weight: 600;
  cursor: pointer; transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.refresh-btn:hover { color: var(--color-primary); border-color: var(--color-primary); background: var(--color-surface-pale); }
.refresh-btn:active .refresh-ico { transform: rotate(-180deg); }
.refresh-ico { transition: transform 0.35s ease; }

@media (max-width: 600px) {
  .hero-title { font-size: 26px; }
  .refresh-btn { padding: 6px 12px; font-size: 13px; }
  .refresh-label { display: none; } /* 좁은 화면: 아이콘만 */
}
.loading { text-align: center; color: var(--color-faint); padding: 60px 0; }

.recent { margin-top: 48px; }
.recent-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
.recent-head .section-title { margin-bottom: 12px; }
.recent-head-right { display: flex; align-items: center; gap: 14px; }
.sortbar { display: flex; gap: 6px; }
.sort-btn {
  padding: 5px 12px; border: 1px solid var(--color-line); border-radius: var(--radius-pill);
  background: #fff; color: var(--color-sub); font-size: 12.5px; font-weight: 600; cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.sort-btn:hover { color: var(--color-primary); border-color: var(--color-primary); }
.sort-btn.on { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
.more { font-size: 14px; color: var(--color-primary); font-weight: 600; white-space: nowrap; }

@media (max-width: 600px) {
  .sort-btn { padding: 5px 10px; font-size: 12px; }
}
.recent-list {
  border: 1px solid var(--color-line); border-radius: var(--radius);
  overflow: hidden; background: #fff;
}
.recent-list :deep(.row:last-child) { border-bottom: none; }
</style>
