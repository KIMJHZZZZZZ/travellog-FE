<script setup>
// ═══════════════════════════════════════════
// MD-01 비밀번호 확인 모달
// 부모(상세 화면)와의 통신:
//   - 부모 → 자식: v-if로 열고 닫음 (+ errorMsg props)
//   - 자식 → 부모: emit('confirm', 입력값) / emit('close')
// 검증 자체는 부모가 서버 API로 수행한다 (모달은 입력만 받음)
// ═══════════════════════════════════════════
import { ref } from 'vue'

const props = defineProps({
  title: { type: String, default: '비밀번호 확인' },
  errorMsg: { type: String, default: '' }, // 부모가 "불일치" 결과를 내려줌
})
const emit = defineEmits(['confirm', 'close'])

const password = ref('')

function submit() {
  if (!password.value) return
  emit('confirm', password.value)
}
</script>

<template>
  <!-- 반투명 배경: 클릭하면 닫힘 -->
  <div class="dim" @click.self="emit('close')">
    <div class="modal" role="dialog" aria-modal="true">
      <h3 class="title">{{ title }}</h3>
      <p class="hint">작성 시 등록한 수정용 비밀번호를 입력하세요.</p>
      <input
        v-model="password"
        type="password"
        class="input"
        :class="{ error: errorMsg }"
        placeholder="비밀번호"
        @keyup.enter="submit"
        autofocus
      />
      <p v-if="errorMsg" class="field-error">{{ errorMsg }}</p>
      <div class="actions">
        <button class="btn btn-ghost btn-sm" @click="emit('close')">취소</button>
        <button class="btn btn-primary btn-sm" @click="submit">확인</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dim {
  position: fixed; inset: 0; z-index: 200;
  background: rgba(29, 59, 73, 0.45);
  display: flex; align-items: center; justify-content: center;
}
.modal {
  width: 340px; max-width: calc(100vw - 40px);
  background: #fff; border-radius: calc(var(--radius) + 4px);
  padding: 24px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
}
.title { font-size: 17px; font-weight: 700; }
.hint { font-size: 13px; color: var(--color-sub); margin: 6px 0 14px; }
.actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
</style>
