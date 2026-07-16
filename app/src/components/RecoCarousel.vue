<script setup>
// ═══════════════════════════════════════════════
// SC-01 ②③ 오늘의 여행 추천 캐러셀 (이 서비스의 시그니처)
// - currentIndex 하나로 굴러간다: 화살표/도트가 ±1, 자동 슬라이드가 +1
// - [지도에서 보기] → /map?dest=:id  (핵심 동선)
// ═══════════════════════════════════════════════
import { ref, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";

// 부모(HomeView)가 places 배열을 내려준다 (props)
const props = defineProps({ places: { type: Array, required: true } });

const router = useRouter();
const currentIndex = ref(0);
let timer = null;

function go(step) {
  const len = props.places.length;
  currentIndex.value = (currentIndex.value + step + len) % len; // 끝↔처음 순환
}
function goToMap(place) {
  router.push({ path: "/map", query: { dest: place.id } });
}
// 옆 카드를 누르면 그 카드로 이동 (활성 카드는 무시). 조작 시 자동 타이머 리셋
function selectCard(i) {
  if (i === currentIndex.value) return;
  currentIndex.value = i;
  startAuto();
}

// 자동 슬라이드: 5초마다 다음 카드. 사용자가 조작하면 타이머 리셋
function startAuto() {
  stopAuto();
  timer = setInterval(() => go(1), 5000);
}
function stopAuto() {
  if (timer) clearInterval(timer);
}

onMounted(startAuto);
onUnmounted(stopAuto); // 화면을 떠날 때 타이머 정리 (메모리 누수 방지)
</script>

<template>
  <section class="carousel" aria-label="오늘의 여행 추천지">
    <div class="track">
      <!-- 카드들을 가로로 나열하고, translateX로 현재 카드가 가운데 오게 민다 -->
      <div
        class="cards"
        :style="{
          transform: `translateX(calc(50% - 160px - ${currentIndex} * 336px))`,
        }"
      >
        <article
          v-for="(p, i) in places"
          :key="p.id"
          class="card"
          :class="{ active: i === currentIndex, clickable: i !== currentIndex }"
          @click="selectCard(i)"
        >
          <div
            class="photo"
            :style="
              !p.image
                ? {
                    background: `linear-gradient(135deg, ${p.color}55, ${p.color})`,
                  }
                : null
            "
          >
            <img
              v-if="p.image"
              class="photo-image"
              :src="p.image"
              :alt="p.name"
            />
            <span v-if="p.region" class="photo-region">{{ p.region }}</span>
          </div>
          <div class="body">
            <div class="row">
              <h3 class="name">{{ p.name }}</h3>
            </div>
            <p class="desc">
              <!-- {{ p.address || p.region || " 추천 여행지" }} -->
            </p>
            <button class="btn btn-primary btn-sm" @click.stop="goToMap(p)">
              지도에서 보기 →
            </button>
          </div>
        </article>
      </div>
    </div>

    <!-- 인디케이터 도트 -->
    <div class="dots">
      <button
        v-for="(p, i) in places"
        :key="p.id"
        class="dot"
        :class="{ on: i === currentIndex }"
        :aria-label="`${i + 1}번째 여행지`"
        @click="
          currentIndex = i;
          startAuto();
        "
      />
    </div>
  </section>
</template>

<style scoped>
.carousel {
  position: relative;
}
.track {
  overflow: hidden;
  padding: 8px 0;
}
.cards {
  display: flex;
  gap: 16px;
  transition: transform 0.45s cubic-bezier(0.25, 0.8, 0.35, 1);
}
.card {
  flex: 0 0 320px;
  background: #fff;
  border: 1px solid var(--color-line);
  border-radius: calc(var(--radius) + 4px);
  overflow: hidden;
  opacity: 0.55;
  transform: scale(0.94);
  transition:
    opacity 0.3s,
    transform 0.3s,
    box-shadow 0.3s;
}
/* 옆(비활성) 카드는 클릭해서 넘어갈 수 있음 */
.card.clickable {
  cursor: pointer;
}
.card.clickable:hover {
  opacity: 0.8;
}
.card.active {
  opacity: 1;
  transform: scale(1);
  box-shadow: 0 10px 30px rgba(62, 147, 192, 0.16);
}
.photo {
  height: 150px;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #eaf4fb, #dceff9);
}
.photo-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.photo-region {
  position: absolute;
  left: 12px;
  bottom: 10px;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  font-weight: 600;
}
.body {
  padding: 14px 16px 16px;
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.name {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
}
.desc {
  font-size: 13px;
  color: var(--color-sub);
  margin: 6px 0 12px;
  min-height: 36px;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-line);
  transition:
    background 0.2s,
    width 0.2s;
}
.dot.on {
  background: var(--color-primary);
  width: 22px;
  border-radius: 4px;
}

</style>
