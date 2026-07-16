<script setup>
// ═══════════════════════════════════════════
// SC-02 좌측 접이식 패널 (여행지 정보 + 경로 탐색)
// 부모(MapView)와의 역할 분담:
//   패널 = "보여주기 + 사용자의 클릭을 emit으로 올려보내기"
//   지도 조작(마커·경로·이동)은 전부 부모가 담당
// ═══════════════════════════════════════════
import { ref, computed, watch } from 'vue'

const props = defineProps({
  open: Boolean,
  places: { type: Array, default: () => [] },
  selected: { type: Object, default: null },
  origin: { type: Object, default: null },       // 출발지 { name, lat, lng }
  destination: { type: Object, default: null },  // 도착지 { name, lat, lng }
  pickTarget: { type: String, default: null },   // 마커 클릭이 채울 슬롯 'origin'|'dest'|null
  originCandidates: { type: Array, default: () => [] }, // 출발지 검색 후보
  route: { type: Object, default: null },         // 현재 경로 결과
  routeLoading: { type: Boolean, default: false },
})
const emit = defineEmits([
  'toggle', 'select', 'find-route', 'change-mode',
  'set-pick-target', 'related', 'search-origin', 'pick-origin',
])

// ① 여행지 검색 (패널 내 필터)
const keyword = ref('')
const filtered = computed(() =>
  props.places.filter(p => p.name.includes(keyword.value))
)

// 카테고리별 색 구분: 음식점=빨강, 그 외(관광지)=파랑
const RESTAURANT_COLOR = '#f0554e' // 음식점
const TOURIST_COLOR = '#3e93c0'    // 관광지
function isRestaurant(p) {
  return (p.category || '').includes('음식') || (p.category || '').includes('맛집')
}
function categoryColor(p) {
  return isRestaurant(p) ? RESTAURANT_COLOR : TOURIST_COLOR
}
function categoryLabel(p) {
  return isRestaurant(p) ? '음식점' : '관광지'
}

// ③ 경로 탐색 UI 상태 (이동수단 탭)
const mode = ref('car')
const modes = [
  { key: 'car', label: '자동차' },
  { key: 'transit', label: '대중교통' },
  { key: 'walk', label: '도보' },
]
const originQuery = ref('')  // 출발지 주소/지명 입력값

// "길찾기" 클릭: 경로 UI를 열고 현재 카드 여행지를 도착지로 지정
function findRoute() {
  if (!props.selected) return
  emit('find-route', { dest: props.selected, mode: mode.value })
}

// 이동수단 탭 전환: 이미 도착지가 정해져 있으면 새 mode로 경로만 다시 계산
function selectMode(m) {
  mode.value = m
  if (props.destination) emit('change-mode', m)
}

// 출발지 검색: 입력한 지명/주소를 부모로 올려 geocode 요청
function searchOrigin() {
  const q = originQuery.value.trim()
  if (q) emit('search-origin', q)
}

// 부모가 출발지를 정하면(마커/검색) 입력창에도 반영
watch(() => props.origin, (o) => {
  if (o?.name) originQuery.value = o.name
})

// 구간 타입별 아이콘 (도시 내 + 시외/기차/배/항공)
function legIcon(type) {
  return {
    walk: '🚶', bus: '🚌', subway: '🚇',
    express: '🚍', train: '🚆', ferry: '⛴️', air: '✈️', car: '🚕',
  }[type] || '•'
}

// 거리·시간 표시용 포맷
const distanceText = computed(() =>
  props.route ? `${props.route.distanceKm}km` : ''
)
const durationText = computed(() => {
  if (!props.route) return ''
  const min = props.route.durationMin
  if (min < 60) return `${min}분`
  return `${Math.floor(min / 60)}시간 ${min % 60}분`
})
</script>

<template>
  <aside class="panel" :class="{ closed: !open }">
    <div class="panel-body" v-show="open">
      <!-- ① 여행지 검색 -->
      <input v-model="keyword" class="input search" placeholder="여행지 검색" />

      <!-- ② 선택된 여행지 정보 카드 -->
      <div v-if="selected" class="info-card">
        <div
          class="thumb"
          :style="selected.image
            ? { backgroundImage: `url(${selected.image})` }
            : { background: `linear-gradient(135deg, ${categoryColor(selected)}55, ${categoryColor(selected)})` }"
        />
        <div class="info-text">
          <strong class="name">{{ selected.name }}</strong>
          <span class="meta">
            <span class="cat-badge" :style="{ background: categoryColor(selected) }">{{ categoryLabel(selected) }}</span>
            <span v-if="selected.rating">★{{ selected.rating }}</span>
          </span>
          <span class="addr">{{ selected.address }}</span>
        </div>
        <div class="info-actions">
          <button class="btn btn-primary btn-sm" @click="findRoute">길찾기</button>
          <button class="btn btn-outline btn-sm" @click="emit('related', selected)">관련 글</button>
        </div>
      </div>
      <p v-else class="guide">아래 목록이나 지도의 마커를 선택하면<br />여행지 정보가 여기에 표시됩니다.</p>

      <!-- ③ 경로 탐색 (길찾기 후 표시) -->
      <div v-if="destination" class="route">
        <h4 class="route-title">경로 탐색</h4>

        <!-- 출발/도착 지정: 행을 누르면 "다음에 클릭할 마커"가 그 지점이 된다 -->
        <div class="od">
          <button
            type="button" class="od-row" :class="{ active: pickTarget === 'origin' }"
            @click="emit('set-pick-target', 'origin')"
          >
            <span class="pin from" />
            <span class="od-text">출발 · {{ origin?.name || '미지정' }}</span>
            <span class="od-flag" v-if="pickTarget === 'origin'">마커 선택 중</span>
          </button>
          <button
            type="button" class="od-row" :class="{ active: pickTarget === 'dest' }"
            @click="emit('set-pick-target', 'dest')"
          >
            <span class="pin to" />
            <span class="od-text">도착 · {{ destination?.name || '미지정' }}</span>
            <span class="od-flag" v-if="pickTarget === 'dest'">마커 선택 중</span>
          </button>
        </div>
        <p class="origin-hint">
          <template v-if="pickTarget === 'origin'">지도의 마커를 클릭하면 <b>출발지</b>로 지정됩니다.</template>
          <template v-else-if="pickTarget === 'dest'">지도의 마커를 클릭하면 <b>도착지</b>로 지정됩니다.</template>
          <template v-else>위 <b>출발</b>/<b>도착</b>을 누른 뒤 지도의 마커를 클릭해 지정하세요.</template>
        </p>

        <!-- 출발지: 주소/지명으로 검색해 지정할 수도 있다 -->
        <div class="origin-box">
          <div class="origin-input">
            <input
              v-model="originQuery"
              class="input"
              placeholder="출발지 주소·지명 검색"
              @keyup.enter="searchOrigin"
            />
            <button class="btn btn-ghost btn-sm" @click="searchOrigin">검색</button>
          </div>

          <!-- 검색 후보 (동명 주소가 많을 때 선택) -->
          <ul v-if="originCandidates.length > 1" class="cand-list">
            <li class="cand-head">검색 결과 {{ originCandidates.length }}건 — 출발지를 선택하세요</li>
            <li
              v-for="(c, i) in originCandidates" :key="i"
              class="cand-item"
              @click="emit('pick-origin', c)"
            >
              <strong class="cand-name">{{ c.name }}</strong>
              <span class="cand-addr">{{ c.address }}</span>
            </li>
          </ul>
        </div>

        <div class="mode-tabs">
          <button
            v-for="m in modes" :key="m.key"
            class="mode" :class="{ on: mode === m.key }"
            @click="selectMode(m.key)"
          >{{ m.label }}</button>
        </div>

        <!-- 결과: 실제 API 데이터 -->
        <div v-if="routeLoading" class="summary loading">경로를 찾는 중…</div>
        <div v-else-if="!origin" class="summary muted">출발지를 지정하면 경로가 표시됩니다.</div>
        <!-- 경로 없음: 도서·도로 미연결 등으로 실제 경로를 만들 수 없는 구간 -->
        <div v-else-if="route && route.unavailable" class="summary muted">
          {{ route.message || '이 구간은 경로를 찾을 수 없습니다.' }}
        </div>
        <template v-else-if="route">
          <div class="summary">
            총 {{ distanceText }} · 예상 {{ durationText }}
            <span v-if="route.transfers != null"> · 환승 {{ route.transfers }}회</span>
            <span v-if="route.fare"> · {{ route.fare.toLocaleString() }}원</span>
          </div>

          <!-- 대중교통 구간별 상세 -->
          <ol v-if="route.legs && route.legs.length" class="legs">
            <li v-for="(leg, i) in route.legs" :key="i" class="leg" :class="leg.type">
              <span class="leg-ico" :class="leg.type">{{ legIcon(leg.type) }}</span>
              <span class="leg-text">
                <template v-if="leg.type === 'walk'">도보 {{ leg.time }}분</template>
                <template v-else>
                  <strong>{{ leg.name }}</strong>
                  <span class="leg-sub">{{ leg.from }} → {{ leg.to }}<template v-if="leg.stations"> · {{ leg.stations }}정거장</template> · {{ leg.time }}분</span>
                </template>
              </span>
            </li>
          </ol>
        </template>
      </div>

      <!-- 여행지 목록 -->
      <div class="place-list">
        <button
          v-for="p in filtered" :key="p.id"
          class="place" :class="{ on: selected?.id === p.id }"
          @click="emit('select', p)"
        >
          <span class="dot" :style="{ background: categoryColor(p) }" />
          <span class="place-info">
            <span class="place-name">{{ p.name }}</span>
            <span class="place-addr">{{ p.address || p.region }}</span>
          </span>
        </button>
        <p v-if="!filtered.length" class="guide">검색 결과가 없습니다.</p>
      </div>
    </div>

    <!-- ④ 열기/닫기 토글 핸들 (패널 오른쪽 가장자리) -->
    <button class="toggle" :aria-label="open ? '패널 닫기' : '패널 열기'" @click="emit('toggle')">
      {{ open ? '‹' : '›' }}
    </button>
  </aside>
</template>

<style scoped>
.panel {
  position: relative; width: 460px; flex-shrink: 0;
  background: #fff; border-right: 1px solid var(--color-line);
  transition: width 0.3s ease;
}
.panel.closed { width: 0; border-right: none; }
.panel-body {
  width: 460px; height: 100%; overflow-y: auto;
  padding: 18px; display: flex; flex-direction: column; gap: 16px;
}

.search { font-size: 14px; }

/* 카드 1.5배 확대 (thumb 76→114, 폰트·여백·간격 전반 1.5배) */
.info-card {
  border: 1px solid var(--color-line); border-radius: var(--radius);
  padding: 24px; display: grid; grid-template-columns: 114px 1fr; gap: 21px;
}
.thumb {
  width: 114px; height: 114px; border-radius: 18px;
  background-size: cover; background-position: center;
}
.info-text { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.name {
  font-size: 25px; line-height: 1.25;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.meta { font-size: 18px; color: var(--color-sub); display: flex; align-items: center; gap: 9px; }
.cat-badge {
  display: inline-block; padding: 2px 12px; border-radius: var(--radius-pill);
  color: #fff; font-size: 15px; font-weight: 600;
}
.addr { font-size: 18px; color: var(--color-faint); line-height: 1.35; }
.info-actions { grid-column: 1 / -1; display: flex; gap: 12px; margin-top: 3px; }
.info-actions .btn { font-size: 15px; padding: 9px 18px; }

.guide { font-size: 13px; color: var(--color-faint); text-align: center; padding: 8px 0; line-height: 1.6; }

.route { border-top: 1px solid var(--color-line); padding-top: 12px; }
.route-title { font-size: 14px; margin-bottom: 8px; }
.origin-box { margin-bottom: 10px; }
.origin-input { display: flex; gap: 6px; }
.origin-input .input { flex: 1; font-size: 13px; }
.origin-hint { font-size: 11.5px; color: var(--color-faint); margin-top: 5px; }

/* 출발지 검색 후보 리스트 */
.cand-list {
  margin-top: 6px; border: 1px solid var(--color-line); border-radius: 8px;
  overflow: hidden; max-height: 200px; overflow-y: auto;
}
.cand-head { padding: 7px 10px; font-size: 11.5px; color: var(--color-sub); background: var(--color-surface); }
.cand-item {
  display: flex; flex-direction: column; gap: 1px; padding: 8px 10px; cursor: pointer;
  border-top: 1px solid var(--color-line);
}
.cand-item:hover { background: var(--color-surface-pale); }
.cand-name { font-size: 13px; }
.cand-addr { font-size: 11.5px; color: var(--color-faint); }

/* 대중교통 구간별 상세 */
.legs { margin-top: 8px; display: grid; gap: 6px; }
.leg { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; }
.leg-ico {
  flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: 12px;
  background: var(--color-surface);
}
.leg-ico.bus { background: #e3f0fb; }
.leg-ico.subway { background: #eae6fb; }
.leg-ico.car { background: #fdeede; }
.leg-text { display: flex; flex-direction: column; line-height: 1.35; }
.leg-sub { font-size: 11.5px; color: var(--color-faint); }
.mode-tabs { display: flex; gap: 6px; margin-bottom: 10px; }
.mode {
  flex: 1; padding: 6px 0; font-size: 12.5px;
  border: 1px solid var(--color-line); border-radius: var(--radius-pill);
  color: var(--color-sub); background: #fff;
}
.mode.on { background: var(--color-primary); border-color: var(--color-primary); color: #fff; font-weight: 600; }
.od { display: grid; gap: 6px; font-size: 13px; margin-bottom: 8px; }
.od-row {
  display: flex; align-items: center; gap: 8px;
  width: 100%; text-align: left; cursor: pointer;
  border: 1px solid var(--color-line); border-radius: 8px; padding: 9px 10px;
  background: #fff; color: var(--color-text); font-size: 13px;
  transition: border-color 0.15s, background 0.15s;
}
.od-row:hover { border-color: var(--color-primary); }
/* 현재 "마커 선택 중"인 행을 강조 (다음 마커 클릭이 이 지점이 됨) */
.od-row.active {
  border-color: var(--color-primary); background: var(--color-surface-pale);
  box-shadow: 0 0 0 1px var(--color-primary) inset;
}
.od-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.od-flag {
  flex-shrink: 0; font-size: 11px; font-weight: 700; color: #fff;
  background: var(--color-primary); padding: 2px 8px; border-radius: var(--radius-pill);
}
.pin { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.pin.from { background: var(--color-sage); }
.pin.to { background: var(--color-accent); }
.summary {
  margin-top: 10px; padding: 10px 12px; border-radius: 8px;
  background: var(--color-surface-pale); color: var(--color-primary-deep);
  font-size: 13.5px; font-weight: 700;
}
.summary em { font-weight: 400; font-style: normal; color: var(--color-sub); font-size: 12px; }
.summary.loading, .summary.muted { background: var(--color-surface); color: var(--color-sub); font-weight: 500; }
.est-note { font-weight: 400; color: var(--color-faint); font-size: 12px; }

.place-list { border-top: 1px solid var(--color-line); padding-top: 10px; display: grid; gap: 2px; }
.place {
  display: grid; grid-template-columns: 12px minmax(0, 1fr); align-items: start; gap: 12px;
  text-align: left; padding: 11px 10px; border-radius: 8px;
}
.place:hover { background: var(--color-surface); }
.place.on { background: var(--color-surface-pale); }
.place.on .place-name { font-weight: 600; }
.dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; }
/* 두 줄 표시: 1줄 title · 2줄 주소 — 둘 다 잘리지 않게 줄바꿈 허용 */
.place-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.place-name { font-size: 14.5px; line-height: 1.3; word-break: keep-all; overflow-wrap: anywhere; }
.place-addr { font-size: 12px; color: var(--color-faint); line-height: 1.35; word-break: keep-all; overflow-wrap: anywhere; }

.toggle {
  position: absolute; right: -20px; top: 50%; transform: translateY(-50%); z-index: 10;
  width: 20px; height: 52px;
  background: #fff; border: 1px solid var(--color-line); border-left: none;
  border-radius: 0 8px 8px 0;
  color: var(--color-sub); font-size: 15px;
}

@media (max-width: 768px) {
  .panel { width: 100%; border-right: none; border-bottom: 1px solid var(--color-line); }
  .panel.closed { width: 100%; height: 0; overflow: hidden; }
  .panel-body { width: 100%; max-height: 45vh; }
  .toggle { right: 12px; top: auto; bottom: -16px; transform: none; width: 52px; height: 20px; border-radius: 0 0 8px 8px; border: 1px solid var(--color-line); border-top: none; }
}
</style>
