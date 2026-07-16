<script setup>
// ═══════════════════════════════════════════
// SC-04 게시글 상세 + MD-01 비밀번호 모달
// 수정/삭제 모두 모달을 거친다. 검증은 서버(API) 몫,
// 이 화면은 "입력받기 → API에 물어보기 → 결과 처리"만 한다
// ═══════════════════════════════════════════
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchPost, verifyPassword, deletePost } from '@/api'
import PasswordModal from '@/components/PasswordModal.vue'

const route = useRoute()
const router = useRouter()
const post = ref(null)
const notFound = ref(false)

// 모달 상태: mode가 'edit'면 수정 확인, 'delete'면 삭제 확인
const modalMode = ref(null) // null이면 닫힘
const modalError = ref('')

onMounted(async () => {
  post.value = await fetchPost(route.params.id) // 서버가 이때 조회수 +1
  if (!post.value) notFound.value = true
})

function openModal(mode) {
  modalMode.value = mode
  modalError.value = ''
}

// 모달의 emit('confirm', password)를 여기서 받는다
async function onConfirm(password) {
  if (modalMode.value === 'edit') {
    const ok = await verifyPassword(post.value.id, password)
    if (ok) {
      // 수정 화면으로 이동하면서 검증된 비밀번호를 함께 전달
      router.push({ path: `/community/${post.value.id}/edit`, state: { password } })
    } else {
      modalError.value = '비밀번호가 일치하지 않습니다.'
    }
  } else if (modalMode.value === 'delete') {
    const ok = await deletePost(post.value.id, password)
    if (ok) {
      alert('삭제되었습니다.') // 간단 토스트 대체 (여유 시 토스트 컴포넌트로 교체)
      router.push('/community')
    } else {
      modalError.value = '비밀번호가 일치하지 않습니다.'
    }
  }
}
</script>

<template>
  <div class="page">
    <div class="container narrow">
      <RouterLink to="/community" class="back">‹ 목록으로</RouterLink>

      <template v-if="post">
        <!-- ① 메타: 작성자/작성일/조회수 -->
        <h1 class="title">{{ post.title }}</h1>
        <p class="meta">{{ post.nickname }} · {{ post.createdAt }} · 조회 {{ post.views }}</p>
        <hr class="divider" />

        <!-- ② 본문 -->
        <article class="content">{{ post.content }}</article>

        <!-- ③ 수정/삭제 → 모달 호출 -->
        <div class="actions">
          <button class="btn btn-outline btn-sm" @click="openModal('edit')">수정</button>
          <button class="btn btn-danger-outline btn-sm" @click="openModal('delete')">삭제</button>
        </div>
      </template>

      <div v-else-if="notFound" class="empty">
        <p>게시글을 찾을 수 없습니다.</p>
        <RouterLink to="/community" class="btn btn-outline btn-sm">목록으로</RouterLink>
      </div>
    </div>

    <!-- ④ MD-01: v-if로 열고 닫는 모달 -->
    <PasswordModal
      v-if="modalMode"
      :title="modalMode === 'delete' ? '삭제하려면 비밀번호를 입력하세요' : '수정하려면 비밀번호를 입력하세요'"
      :error-msg="modalError"
      @confirm="onConfirm"
      @close="modalMode = null"
    />
  </div>
</template>

<style scoped>
.narrow { max-width: 720px; }
.back { font-size: 14px; color: var(--color-primary); font-weight: 600; }
.title { font-size: 26px; font-weight: 800; margin-top: 14px; letter-spacing: -0.3px; }
.meta { color: var(--color-faint); font-size: 13px; margin-top: 6px; }
.divider { border: none; border-top: 1px solid var(--color-line); margin: 18px 0; }
.content { font-size: 16px; line-height: 1.8; white-space: pre-wrap; min-height: 140px; }
.actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 28px; }
.empty { text-align: center; padding: 80px 0; color: var(--color-sub); }
.empty .btn { margin-top: 12px; }
</style>
