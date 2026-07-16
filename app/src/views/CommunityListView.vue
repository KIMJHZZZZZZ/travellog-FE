<script setup>
// ═══════════════════════════════════════════
// SC-03 커뮤니티 목록 — 검색 · 조회수 · 페이지네이션
// 지도의 "관련 글"에서 /community?q=장소명 으로 진입하면
// 검색어가 자동으로 채워진다 (①)
// ═══════════════════════════════════════════
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { fetchPosts } from '@/api'
import PostRow from '@/components/PostRow.vue'

const route = useRoute()
const posts = ref([])
const total = ref(0)
const page = ref(1)
const keyword = ref(String(route.query.q ?? '')) // 지도에서 넘어온 검색어
const LIMIT = 5
const loading = ref(false)

// 정렬 옵션 (서버가 전체 데이터를 기준으로 정렬 → 페이지 전환에도 일관)
const sort = ref('id_desc')
const sortOptions = [
  { key: 'id_desc', label: '최신순' },
  { key: 'id_asc', label: '오래된순' },
  { key: 'views', label: '조회순' },
]

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / LIMIT)))

async function load() {
  loading.value = true
  const res = await fetchPosts(page.value, keyword.value, LIMIT, sort.value)
  posts.value = res.items
  total.value = res.total
  loading.value = false
}

function search() {
  page.value = 1 // 새 검색은 1페이지부터
  load()
}
function changeSort(key) {
  sort.value = key
  page.value = 1 // 정렬 바꾸면 1페이지부터
  load()
}
function goPage(p) {
  if (p < 1 || p > totalPages.value) return
  page.value = p
  load() // 검색 상태(keyword) 유지한 채 페이지만 전환 (⑤)
}
function resetSearch() {
  keyword.value = ''
  search()
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="container narrow">
      <h1 class="section-title">여행 커뮤니티</h1>
      <p class="sub">로그인 없이 누구나 익명으로 여행 경험을 나눕니다.</p>

      <!-- ①② 검색 + 글쓰기 -->
      <div class="toolbar">
        <div class="search">
          <input
            v-model="keyword"
            class="input"
            placeholder="제목·내용 검색"
            @keyup.enter="search"
          />
          <button class="btn btn-ghost" @click="search">검색</button>
        </div>
        <RouterLink to="/community/write" class="btn btn-primary">✎ 글쓰기</RouterLink>
      </div>

      <!-- 정렬 -->
      <div class="sortbar">
        <button
          v-for="opt in sortOptions"
          :key="opt.key"
          class="sort-btn"
          :class="{ on: sort === opt.key }"
          @click="changeSort(opt.key)"
        >{{ opt.label }}</button>
      </div>

      <!-- ③④ 목록 -->
      <div class="list">
        <div class="list-head">
          <span class="h-no">번호</span>
          <span>제목</span>
          <span class="h-views">조회수</span>
          <span class="h-date">작성일</span>
        </div>

        <template v-if="posts.length">
          <!-- 번호는 글 id가 아니라 화면 순번(페이지 반영해 이어짐) -->
          <PostRow
            v-for="(p, i) in posts"
            :key="p.id"
            :post="p"
            :no="(page - 1) * LIMIT + i + 1"
          />
        </template>

        <!-- Empty state: 화면설계서 지정 문구 + 초기화 버튼 -->
        <div v-else-if="!loading" class="empty">
          <p>검색 결과가 없습니다.</p>
          <button class="btn btn-outline btn-sm" @click="resetSearch">검색 초기화</button>
        </div>
      </div>

      <!-- ⑤ 페이지네이션 -->
      <nav class="pager" v-if="totalPages > 1">
        <button class="pg" @click="goPage(page - 1)">‹</button>
        <button
          v-for="p in totalPages"
          :key="p"
          class="pg"
          :class="{ on: p === page }"
          @click="goPage(p)"
        >{{ p }}</button>
        <button class="pg" @click="goPage(page + 1)">›</button>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.narrow { max-width: 860px; }
.sub { color: var(--color-sub); font-size: 14px; margin: -8px 0 20px; }
.toolbar { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.search { display: flex; gap: 8px; flex: 1; max-width: 480px; }
.search .btn { white-space: nowrap; flex-shrink: 0; }
.sortbar { display: flex; gap: 6px; margin-bottom: 10px; }
.sort-btn {
  padding: 6px 14px; border: 1px solid var(--color-line); border-radius: var(--radius-pill);
  background: #fff; color: var(--color-sub); font-size: 13px; font-weight: 600; cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.sort-btn:hover { color: var(--color-primary); border-color: var(--color-primary); }
.sort-btn.on { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
.list {
  border: 1px solid var(--color-line); border-radius: var(--radius);
  overflow: hidden; background: #fff;
}
.list-head {
  display: grid; grid-template-columns: 56px 1fr 90px 100px; gap: 16px;
  padding: 12px 16px; background: var(--color-surface);
  font-size: 13px; font-weight: 600; color: var(--color-sub);
  border-bottom: 1px solid var(--color-line);
}
.h-no { text-align: center; }
.h-views, .h-date { text-align: right; }
.list :deep(.row:last-child) { border-bottom: none; }
.empty { text-align: center; padding: 56px 0; color: var(--color-sub); }
.empty .btn { margin-top: 12px; }
.pager { display: flex; justify-content: center; gap: 6px; margin-top: 20px; }
.pg {
  min-width: 34px; height: 34px; border-radius: 8px;
  border: 1px solid var(--color-line); background: #fff;
  font-size: 14px; color: var(--color-sub);
}
.pg.on { background: var(--color-primary); border-color: var(--color-primary); color: #fff; font-weight: 700; }
@media (max-width: 600px) {
  .list-head { grid-template-columns: 1fr 70px; }
  .h-no, .h-date { display: none; }
}
</style>
