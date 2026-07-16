<script setup>
// ═══════════════════════════════════════════
// SC-06 지역정보 챗봇 — App.vue에 붙는 전역 컴포넌트
// 상태 3개로 굴러간다: isOpen / messages / input
// 라우트가 바뀌어도 이 컴포넌트는 유지되므로 대화가 남는다
// ═══════════════════════════════════════════
import { ref, nextTick } from "vue";
import { sendChat } from "@/api";

const isOpen = ref(false);
const input = ref("");
const loading = ref(false);
const listEl = ref(null); // 대화 영역 DOM 참조 (자동 스크롤용)
const messages = ref([
  {
    role: "bot",
    text: "어디로 떠나볼까요? \n관광지·맛집을 물어보세요!!",
  },
]);
const quickChips = ["관광지 추천", "맛집 알려줘"];

async function send(text) {
  const message = (text ?? input.value).trim();
  if (!message || loading.value) return;
  input.value = "";
  messages.value.push({ role: "user", text: message });
  scrollToBottom();

  loading.value = true; // ② 타이핑 인디케이터 표시
  const reply = await sendChat(message);
  loading.value = false;
  messages.value.push({ role: "bot", text: reply });
  scrollToBottom();
}

// 새 말풍선이 그려진 "다음 프레임"에 스크롤을 내린다
async function scrollToBottom() {
  await nextTick();
  listEl.value?.scrollTo({
    top: listEl.value.scrollHeight,
    behavior: "smooth",
  });
}
</script>

<template>
  <!-- 접힌 상태: 플로팅 버튼 (SC 공통 ⑤) -->
  <button
    v-if="!isOpen"
    class="fab"
    aria-label="챗봇 열기"
    @click="isOpen = true"
  >
    <span class="fab-label">AI</span>
  </button>

  <!-- 펼친 상태: 채팅 패널 -->
  <div v-else class="panel">
    <header class="head">
      <strong>TravelLog 챗봇</strong>
      <div class="head-actions">
        <button aria-label="접기" @click="isOpen = false">─</button>
      </div>
    </header>

    <div ref="listEl" class="list">
      <div v-for="(m, i) in messages" :key="i" class="bubble" :class="m.role">
        {{ m.text }}
      </div>
      <div v-if="loading" class="bubble bot typing">
        <span></span><span></span><span></span>
      </div>
    </div>

    <div class="chips">
      <button v-for="c in quickChips" :key="c" class="chip" @click="send(c)">
        {{ c }}
      </button>
    </div>

    <div class="input-row">
      <input
        v-model="input"
        class="input"
        placeholder="메시지 입력…"
        @keyup.enter="send()"
      />
      <button class="send btn btn-primary" @click="send()">전송</button>
    </div>
  </div>
</template>

<style scoped>
/* 플로팅 버튼: 화면 우측 하단 고정 */
.fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 150;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--color-accent);
  color: #fff;
  box-shadow: 0 6px 20px rgba(245, 140, 110, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.15s;
}
.fab:hover {
  transform: scale(1.06);
}
.fab-label {
  font-weight: 800;
  font-size: 16px;
}

.panel {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 150;
  width: 400px;
  height: 580px;
  background: #fff;
  border: 1px solid var(--color-line);
  border-radius: calc(var(--radius) + 4px);
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.head {
  background: var(--color-primary);
  color: #fff;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.head button {
  color: #fff;
  font-size: 14px;
  padding: 2px 6px;
}

.list {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.bubble {
  max-width: 85%;
  padding: 10px 14px;
  border-radius: 14px;
  font-size: 14px;
  line-height: 1.65;
  white-space: pre-wrap;
}
.bubble.bot {
  align-self: flex-start;
  background: #eef1f4;
  border: 1px solid var(--color-line);
  color: #2b2f33;
  border-bottom-left-radius: 4px;
}
.bubble.user {
  align-self: flex-end;
  background: var(--color-primary);
  color: #fff;
  border-bottom-right-radius: 4px;
}

/* 타이핑 인디케이터 (점 3개) */
.typing {
  display: flex;
  gap: 4px;
  padding: 12px 14px;
}
.typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-faint);
  animation: blink 1.2s infinite;
}
.typing span:nth-child(2) {
  animation-delay: 0.2s;
}
.typing span:nth-child(3) {
  animation-delay: 0.4s;
}
@keyframes blink {
  0%,
  80%,
  100% {
    opacity: 0.25;
  }
  40% {
    opacity: 1;
  }
}

.chips {
  display: flex;
  gap: 6px;
  padding: 0 14px 8px;
  flex-wrap: wrap;
}
.chip {
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--color-primary);
  color: var(--color-primary-deep);
  font-size: 12px;
  background: #fff;
}
.chip:hover {
  background: var(--color-surface-pale);
}

.input-row {
  display: flex;
  gap: 8px;
  padding: 10px 14px 14px;
}
.send {
  padding: 0 22px;
  border-radius: var(--radius);
  font-size: 14px;
  white-space: nowrap;
  flex-shrink: 0;
}

/* SC-06 ⑤ 모바일: 전체 화면 오버레이 */
@media (max-width: 768px) {
  .panel {
    inset: 0;
    width: 100%;
    height: 100%;
    border-radius: 0;
  }
}
</style>
