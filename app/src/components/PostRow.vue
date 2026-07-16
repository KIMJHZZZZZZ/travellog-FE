<script setup>
// SC-03 ③④ 게시글 한 줄 — 목록/홈에서 재사용하는 조각
// no: 화면에 표시할 순번(1,2,3…). 없으면 글 id로 폴백
const props = defineProps({
  post: { type: Object, required: true },
  no: { type: Number, default: null },
})
</script>

<template>
  <RouterLink :to="`/community/${props.post.id}`" class="row">
    <span class="no">{{ props.no ?? props.post.id }}</span>
    <span class="title">{{ props.post.title }}</span>
    <span class="views">조회 {{ props.post.views }}</span>
    <span class="date">{{ props.post.createdAt }}</span>
  </RouterLink>
</template>

<style scoped>
.row {
  display: grid; grid-template-columns: 56px 1fr 90px 100px;
  align-items: center; gap: 16px;
  padding: 14px 16px; border-bottom: 1px solid var(--color-line);
  transition: background 0.12s;
}
.row:hover { background: var(--color-surface); }
.no { color: var(--color-faint); font-size: 13px; text-align: center; }
.title { font-size: 15px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.views, .date { color: var(--color-sub); font-size: 13px; text-align: right; white-space: nowrap; }
@media (max-width: 600px) {
  .row { grid-template-columns: 1fr 70px; }
  .no, .date { display: none; }
}
</style>
