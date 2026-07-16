<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchPost, createPost, updatePost } from '@/api'

const route = useRoute()
const router = useRouter()
const isEdit = computed(() => !!route.params.id)

const title = ref('')
const content = ref('')
const nickname = ref('')
const region = ref('')
const password = ref('')
const errors = ref({})
const submitting = ref(false)

onMounted(async () => {
  if (isEdit.value) {
    const post = await fetchPost(route.params.id)
    if (post) {
      title.value = post.title
      content.value = post.content
      nickname.value = post.nickname || ''
      region.value = post.region || ''
    }
  }
})

function validate() {
  errors.value = {}
  if (!title.value.trim()) errors.value.title = '제목을 입력해 주세요.'
  else if (title.value.length > 100) errors.value.title = '제목은 100자 이내로 입력해 주세요.'
  if (!content.value.trim()) errors.value.content = '내용을 입력해 주세요.'
  if (!nickname.value.trim()) errors.value.nickname = '별명을 입력해 주세요.'
  if (!region.value.trim()) errors.value.region = '지역을 입력해 주세요.'
  if (password.value.length < 4) errors.value.password = '비밀번호는 4자 이상이어야 합니다.'
  return Object.keys(errors.value).length === 0
}

async function submit() {
  if (!validate() || submitting.value) return
  submitting.value = true

  const payload = {
    title: title.value,
    content: content.value,
    nickname: nickname.value,
    region: region.value,
    password: password.value
  }

  if (isEdit.value) {
    const updated = await updatePost(route.params.id, payload)
    submitting.value = false
    if (updated) router.push(`/community/${route.params.id}`)
    else errors.value.password = '비밀번호가 일치하지 않습니다.'
  } else {
    const created = await createPost(payload)
    submitting.value = false
    router.push(`/community/${created.id}`)
  }
}

function cancel() { router.back() }
</script>

<template>
  <div class="page">
    <div class="container narrow">
      <h1 class="section-title">{{ isEdit ? '여행 후기 수정' : '여행 후기 작성' }}</h1>

      <div class="field">
        <label class="label">제목 <em>*</em></label>
        <input v-model="title" class="input" :class="{ error: errors.title }" placeholder="제목을 입력하세요 (최대 100자)" maxlength="100" />
        <p v-if="errors.title" class="field-error">{{ errors.title }}</p>
      </div>

      <div class="field">
        <label class="label">별명 <em>*</em></label>
        <input v-model="nickname" class="input" :class="{ error: errors.nickname }" placeholder="사용할 별명을 입력하세요" />
        <p v-if="errors.nickname" class="field-error">{{ errors.nickname }}</p>
      </div>

      <div class="field">
        <label class="label">지역 <em>*</em></label>
        <input v-model="region" class="input" :class="{ error: errors.region }" placeholder="예: 광주, 전주, 서울" />
        <p v-if="errors.region" class="field-error">{{ errors.region }}</p>
      </div>

      <div class="field">
        <label class="label">내용 <em>*</em></label>
        <textarea v-model="content" class="input textarea" :class="{ error: errors.content }" placeholder="다녀온 여행지의 경험을 자유롭게 공유해 주세요" rows="10" />
        <p v-if="errors.content" class="field-error">{{ errors.content }}</p>
      </div>

      <div class="field">
        <label class="label">수정용 비밀번호 <em>*</em></label>
        <input v-model="password" type="password" class="input pw" :class="{ error: errors.password }" placeholder="4자 이상" />
        <p v-if="errors.password" class="field-error">{{ errors.password }}</p>
        <p class="warn">ⓘ 수정·삭제 시 필요합니다. 다른 곳에서 쓰는 비밀번호는 사용하지 마세요.</p>
      </div>

      <div class="actions">
        <button class="btn btn-ghost" @click="cancel">취소</button>
        <button class="btn btn-primary" :disabled="submitting" @click="submit">
          {{ isEdit ? '수정 완료' : '등록' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.narrow { max-width: 720px; }
.field { margin-bottom: 20px; }
.label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 8px; }
.label em { color: var(--color-error); font-style: normal; }
.textarea { resize: vertical; line-height: 1.7; }
.pw { max-width: 260px; }
.warn { font-size: 12.5px; color: var(--color-error); margin-top: 6px; }
.actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 8px; }
.btn:disabled { opacity: 0.5; cursor: default; }
</style>