<script setup>
// ═══════════════════════════════════════════════════════════
// SC-02 지도 · 경로 탐색
// 좌측: 접이식 패널(여행지 정보 + 경로) / 우측: 카카오맵
//
// 카카오맵은 .env의 VITE_KAKAO_MAP_KEY가 있어야 뜬다.
//   1) developers.kakao.com에서 앱 생성 → JavaScript 키 복사
//   2) 콘솔 > 플랫폼 > Web에 http://localhost:5173 등록
//   3) FE/.env 에 VITE_KAKAO_MAP_KEY=키 입력 후 서버 재시작
// 키가 없으면 안내 플레이스홀더가 대신 표시된다 (개발 막힘 방지)
// ═══════════════════════════════════════════════════════════
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fetchLocations, fetchNearbyRestaurants, fetchRoute, geocode } from '@/api'
import MapPanel from '@/components/MapPanel.vue'

const route = useRoute()
const router = useRouter()

const places = ref([])
const selected = ref(null)     // 패널에 표시할 여행지
const panelOpen = ref(true)    // ④ 패널 열림/닫힘
const mapReady = ref(false)    // 카카오 SDK 로드 성공 여부
const mapEl = ref(null)        // 지도가 그려질 div
const nearbyRestaurants = ref([]) // 선택된 여행지 주변 5km 음식점

// ── 길찾기 상태 ──
const origin = ref(null)       // 출발지 { id, name, lat, lng }
const destination = ref(null)  // 도착지 { id, name, lat, lng }
const originCandidates = ref([]) // 출발지 검색 후보 목록 (동명 주소 다수)
const routeInfo = ref(null)    // 경로 결과 { distanceKm, durationMin, path, ... }
const routeLoading = ref(false)
const routePanelOpen = ref(false) // 길찾기 패널이 열려 있는가 (마커 클릭 = 출발/도착 지정 모드)
// ⑤ 마커 클릭이 어느 슬롯을 채울지: 'origin'(출발) | 'dest'(도착) | null(지정 안 함)
// 패널의 "출발"/"도착" 행을 누르면 해당 슬롯이 armed 되고, 이어서 클릭한 마커가 그 슬롯에 들어간다.
const pickTarget = ref(null)
let currentMode = 'car'        // 현재 이동수단

let map = null
let markers = []               // 지도 위 여행지 마커들 (재그리기용)
let restaurantMarkers = []     // 지도 위 음식점 마커들
let restaurantMarkerImage = null
let originMarker = null        // 출발지 마커
let destMarker = null          // 도착지 마커
let infoWindow = null          // 마커 클릭 시 title을 보여주는 말풍선
let routeLine = null           // 경로 폴리라인

// ── 지도 줌 상수 ──
// 카카오맵 level은 값이 작을수록 확대(1=가장 확대, 14=가장 축소)
const INITIAL_LEVEL = 10       // 첫 로드: 전라 권역 전체가 보이는 넓은 뷰
const FOCUS_LEVEL = 2          // 여행지 선택 시 확대 정도 — 값을 낮추면 더 중앙 집중(확대)

const KAKAO_KEY = import.meta.env.VITE_KAKAO_MAP_KEY

/* ── 카카오 SDK를 동적으로 로드 (index.html을 깨끗하게 유지) ── */
function loadKakaoSdk() {
  return new Promise((resolve, reject) => {
    if (window.kakao?.maps) return resolve()            // 이미 로드됨
    if (!KAKAO_KEY) return reject(new Error('no-key'))  // 키 미설정
    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&autoload=false`
    script.onload = () => window.kakao.maps.load(resolve) // load 콜백 안에서만 지도 생성 가능
    script.onerror = () => reject(new Error('load-fail'))
    document.head.appendChild(script)
  })
}

/* ── 마커 그리기: DB의 위도/경도 기반 ── */
function drawMarkers() {
  markers.forEach(m => m.setMap(null)) // 기존 마커 제거
  markers = places.value.map(p => {
    const marker = new kakao.maps.Marker({
      map,
      position: new kakao.maps.LatLng(p.lat, p.lng),
      title: p.name,
    })
    // ⑤ 마커 클릭 →
    //   길찾기 픽 모드면 출발/도착으로 지정(카드도 갱신), 아니면 여행지 선택
    kakao.maps.event.addListener(marker, 'click', () => {
      if (!pickFromMarker(p, marker)) selectPlace(p, marker)
    })
    return marker
  })
}

/* ── 마커 위에 title 텍스트 라벨 표시 (CustomOverlay 사용) ──
   InfoWindow는 카카오 기본 흰 상자·꼬리 chrome이 내 div를 한 번 더 감싸서
   글씨와 배경 상자 크기가 어긋나 보였다. CustomOverlay는 내 요소를 그대로
   그려주므로 배경 상자가 텍스트에 딱 맞는다. ── */
function openInfoWindow(marker, title) {
  if (!map) return
  const el = document.createElement('div')
  el.className = 'marker-label'
  el.textContent = title
  const overlay = new kakao.maps.CustomOverlay({
    content: el,
    position: marker.getPosition(),
    yAnchor: 2.2,  // 마커 위쪽에 라벨이 뜨도록
    zIndex: 5,
  })
  if (infoWindow) infoWindow.setMap(null) // 이전 라벨 제거
  infoWindow = overlay
  overlay.setMap(map)
}

/* ── 음식점 마커 아이콘 (여행지 마커와 구분되는 색상) ── */
function getRestaurantMarkerImage() {
  if (!restaurantMarkerImage) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="36" viewBox="0 0 26 36">
      <path d="M13 0C5.8 0 0 5.8 0 13c0 9.7 13 23 13 23s13-13.3 13-23C26 5.8 20.2 0 13 0z" fill="#f58c6e"/>
      <circle cx="13" cy="13" r="5.5" fill="#fff"/>
    </svg>`
    const src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg)
    restaurantMarkerImage = new kakao.maps.MarkerImage(
      src,
      new kakao.maps.Size(26, 36),
      { offset: new kakao.maps.Point(13, 36) },
    )
  }
  return restaurantMarkerImage
}

/* ── 선택된 여행지 주변 5km 음식점 마커 그리기 ── */
function drawRestaurantMarkers() {
  restaurantMarkers.forEach(m => m.setMap(null))
  restaurantMarkers = []
  if (!map) return
  restaurantMarkers = nearbyRestaurants.value.map(r => {
    const marker = new kakao.maps.Marker({
      map,
      position: new kakao.maps.LatLng(r.lat, r.lng),
      title: r.name,
      image: getRestaurantMarkerImage(),
      zIndex: 2,
    })
    // 픽 모드면 이 음식점을 출발/도착으로 지정(길찾기 유지), 아니면 카드 표시
    kakao.maps.event.addListener(marker, 'click', () => {
      const item = { ...r, category: r.category || '음식점' }
      if (!pickFromMarker(item, marker)) selectRestaurant(r, marker)
    })
    return marker
  })
}

/* ── 새 여행지를 선택하면 이전 경로/출발·도착 지정 상태를 모두 초기화 ── */
function resetRoute() {
  routePanelOpen.value = false
  pickTarget.value = null
  origin.value = null
  destination.value = null
  originCandidates.value = []
  routeInfo.value = null
  if (routeLine) { routeLine.setMap(null); routeLine = null }
  if (originMarker) { originMarker.setMap(null); originMarker = null }
  if (destMarker) { destMarker.setMap(null); destMarker = null }
}

/* ── 카드 정보만 갱신 (경로/출발·도착 상태는 그대로) ──
   픽 모드에서 마커를 눌렀을 때, 길찾기를 취소하지 않고 카드만 바꿔 보여준다. ── */
function showCard(item, marker) {
  selected.value = item
  panelOpen.value = true
  if (map) map.panTo(new kakao.maps.LatLng(item.lat, item.lng))
  if (marker) openInfoWindow(marker, item.name)
}

/* ── 픽 모드에서 마커(관광지/음식점)를 출발/도착으로 지정 + 카드 갱신 ──
   반환값 true = 픽으로 처리함(여행지 선택 동작을 건너뜀), false = 픽 모드 아님 ── */
function pickFromMarker(item, marker) {
  if (!routePanelOpen.value) return false
  if (pickTarget.value === 'origin') {
    if (destination.value && item.id === destination.value.id) return true // 출발=도착 방지
    setOrigin({ id: item.id, name: item.name, lat: item.lat, lng: item.lng })
  } else if (pickTarget.value === 'dest') {
    if (origin.value && item.id === origin.value.id) return true
    setDestination({ id: item.id, name: item.name, lat: item.lat, lng: item.lng })
  } else {
    return false
  }
  showCard(item, marker) // 지정한 지점의 정보를 카드에 표시
  return true
}

/* ── 음식점 마커 선택: 관광지와 동일한 형식으로 패널 카드에 표시 ── */
function selectRestaurant(r, marker) {
  resetRoute()
  // 카드가 음식점으로 인식되도록 category 보정 (BE값이 비어도 배지가 뜨게)
  selected.value = { ...r, category: r.category || '음식점' }
  panelOpen.value = true
  if (map) map.panTo(new kakao.maps.LatLng(r.lat, r.lng))
  if (marker) openInfoWindow(marker, r.name)
}

/* ── 선택된 여행지 기준 반경 5km 음식점 조회 ── */
async function loadNearbyRestaurants(p) {
  if (!mapReady.value || !p?.lat || !p?.lng) {
    nearbyRestaurants.value = []
    drawRestaurantMarkers()
    return
  }
  try {
    nearbyRestaurants.value = await fetchNearbyRestaurants(p.lat, p.lng, 5)
  } catch (e) {
    console.error('[MapView] 주변 음식점 조회 실패:', e)
    nearbyRestaurants.value = []
  }
  drawRestaurantMarkers()
}

/* ── 좌측 아래 음식점 목록에서 클릭 시 해당 위치로 이동 + 카드 표시 ── */
function panToRestaurant(r) {
  if (!map) return
  const marker = restaurantMarkers[nearbyRestaurants.value.indexOf(r)]
  selectRestaurant(r, marker)
}

/* ── 여행지 선택: 패널 갱신 + 지도 중심 이동/확대 + 마커 말풍선 + 주변 음식점 조회 ── */
function selectPlace(p, marker) {
  resetRoute()
  selected.value = p
  panelOpen.value = true
  if (map) {
    // 선택한 여행지를 중앙에 두고 FOCUS_LEVEL로 확대
    // (panTo는 중심만 옮길 뿐 확대가 안 돼서, 넓은 뷰 그대로 보이던 문제 해결)
    const center = new kakao.maps.LatLng(p.lat, p.lng)
    map.setLevel(FOCUS_LEVEL, { anchor: center })
    map.setCenter(center)
  }
  if (marker) openInfoWindow(marker, p.name)
  loadNearbyRestaurants(p)
}

/* ── ⑥ 경로 폴리라인 그리기: BE가 돌려준 실제 경로 좌표(path)로 그림
   path는 [[경도, 위도], ...] 형식 (BE routing.py) ── */
function drawRoutePath(path, estimated = false) {
  if (!map || !path?.length) return
  if (routeLine) routeLine.setMap(null)
  const latLngs = path.map(([lng, lat]) => new kakao.maps.LatLng(lat, lng))
  routeLine = new kakao.maps.Polyline({
    map,
    path: latLngs,
    strokeWeight: 5,
    strokeColor: '#f58c6e', // 디자인 토큰 accent
    strokeOpacity: 0.9,
    // 실제 경로가 아닌 근사(직선)일 땐 점선으로 구분해 오해를 막는다
    strokeStyle: estimated ? 'shortdash' : 'solid',
  })
  // 경로 전체가 보이도록 지도 범위 조정
  const bounds = new kakao.maps.LatLngBounds()
  latLngs.forEach(ll => bounds.extend(ll))
  map.setBounds(bounds)
}

/* ── 출발지 마커 표시 ── */
function drawOriginMarker(o) {
  if (!map || !o) return
  if (originMarker) originMarker.setMap(null)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="36" viewBox="0 0 26 36">
    <path d="M13 0C5.8 0 0 5.8 0 13c0 9.7 13 23 13 23s13-13.3 13-23C26 5.8 20.2 0 13 0z" fill="#8fc1a9"/>
    <circle cx="13" cy="13" r="5.5" fill="#fff"/></svg>`
  const image = new kakao.maps.MarkerImage(
    'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
    new kakao.maps.Size(26, 36),
    { offset: new kakao.maps.Point(13, 36) },
  )
  originMarker = new kakao.maps.Marker({
    map, position: new kakao.maps.LatLng(o.lat, o.lng), image, zIndex: 3,
  })
}

/* ── 도착지 마커 표시 (accent 색 · 출발지와 구분) ── */
function drawDestMarker(d) {
  if (!map || !d) return
  if (destMarker) destMarker.setMap(null)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="42" viewBox="0 0 26 36">
    <path d="M13 0C5.8 0 0 5.8 0 13c0 9.7 13 23 13 23s13-13.3 13-23C26 5.8 20.2 0 13 0z" fill="#f0554e"/>
    <circle cx="13" cy="13" r="5.5" fill="#fff"/></svg>`
  const image = new kakao.maps.MarkerImage(
    'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
    new kakao.maps.Size(30, 42),
    { offset: new kakao.maps.Point(15, 42) },
  )
  destMarker = new kakao.maps.Marker({
    map, position: new kakao.maps.LatLng(d.lat, d.lng), image, zIndex: 4,
  })
}

/* ── 실제 길찾기 실행: 현재 출발지+도착지+이동수단 → BE 프록시 호출 ── */
async function runRoute(mode = currentMode) {
  currentMode = mode
  // 출발·도착이 모두 정해져야 경로를 그린다 (하나만 있으면 안내만 표시)
  if (!origin.value || !destination.value || !mapReady.value) {
    routeInfo.value = null
    if (routeLine) { routeLine.setMap(null); routeLine = null }
    return
  }
  routeLoading.value = true
  try {
    routeInfo.value = await fetchRoute({
      sx: origin.value.lng, sy: origin.value.lat,
      ex: destination.value.lng, ey: destination.value.lat,
      mode,
    })
    // 경로 없음(도서·미연결 등): 가짜 직선을 그리지 않고 기존 선만 지운다
    if (routeInfo.value?.unavailable) {
      if (routeLine) { routeLine.setMap(null); routeLine = null }
    } else {
      drawRoutePath(routeInfo.value.path, routeInfo.value.estimated)
    }
  } catch (e) {
    console.error('[MapView] 길찾기 실패:', e)
    routeInfo.value = null
  } finally {
    routeLoading.value = false
  }
}

/* ── 패널 "길찾기" 클릭: 길찾기 패널을 열고 현재 카드의 여행지를 도착지로 지정.
   기본으로 "출발" 슬롯을 armed → 사용자가 지도 마커를 클릭하면 바로 출발지가 된다. ── */
function onFindRoute({ dest, mode }) {
  routePanelOpen.value = true
  currentMode = mode
  destination.value = { id: dest.id, name: dest.name, lat: dest.lat, lng: dest.lng }
  drawDestMarker(destination.value)
  pickTarget.value = 'origin'
  runRoute(mode)
}

/* ── 이동수단 탭 변경: 현재 출발·도착 그대로 경로만 다시 계산 ── */
function onChangeMode(mode) {
  runRoute(mode)
}

/* ── 패널 "출발"/"도착" 행 클릭: 마커 클릭이 채울 슬롯을 지정(토글) ── */
function onSetPickTarget(target) {
  pickTarget.value = pickTarget.value === target ? null : target
}

/* ── 패널 출발지 검색(지명/주소) → 후보 목록 표시 ── */
async function onSearchOrigin(query) {
  const results = await geocode(query)
  originCandidates.value = results
  if (!results.length) {
    alert('해당 위치를 찾지 못했습니다. (검색어를 바꾸거나, 서버에 KAKAO_REST_API_KEY가 설정되어 있는지 확인하세요)')
    return
  }
  // 후보가 1개면 바로 확정, 여러 개면 사용자가 리스트에서 고름
  if (results.length === 1) pickOrigin(results[0])
}

/* ── 후보 리스트에서 출발지 확정 ── */
function pickOrigin(cand) {
  originCandidates.value = []
  setOrigin({ name: cand.name, lat: cand.lat, lng: cand.lng })
}

/* ── 출발지 지정 공통 처리: 마커 표시 + 경로 재계산 ── */
function setOrigin(o) {
  origin.value = o
  drawOriginMarker(o)
  if (map) map.panTo(new kakao.maps.LatLng(o.lat, o.lng))
  runRoute(currentMode)
}

/* ── 도착지 지정 공통 처리: 마커(도착) 표시 + 경로 재계산 ── */
function setDestination(d) {
  destination.value = d
  drawDestMarker(d)
  if (map) map.panTo(new kakao.maps.LatLng(d.lat, d.lng))
  runRoute(currentMode)
}

/* ── 줌 컨트롤: 확대/축소 ── */
function zoomIn() {
  if (map) map.setLevel(map.getLevel() - 1)
}
function zoomOut() {
  if (map) map.setLevel(map.getLevel() + 1)
}

/* ── 패널의 "관련 글" 클릭: 장소명을 검색어로 커뮤니티 이동 ── */
function onRelatedPosts(dest) {
  router.push({ path: '/community', query: { q: dest.name } })
}

/* ── 좌측 패널(검색/목록)에서 선택: 해당 마커를 찾아 함께 강조 ── */
function onSelectFromPanel(p) {
  const idx = places.value.findIndex(pl => pl.id === p.id)
  selectPlace(p, idx !== -1 ? markers[idx] : undefined)
}

/* ── URL의 ?dest= 처리: 홈 캐러셀에서 넘어온 여행지 마킹 ── */
function applyDestQuery() {
  const idx = places.value.findIndex(p => p.id === route.query.dest)
  if (idx !== -1) selectPlace(places.value[idx], markers[idx])
}

onMounted(async () => {
  places.value = await fetchLocations()

  try {
    await loadKakaoSdk()
    map = new kakao.maps.Map(mapEl.value, {
      center: new kakao.maps.LatLng(34.95, 127.3), // 전라 권역 중심
      level: INITIAL_LEVEL,
    })
    mapReady.value = true
    drawMarkers()
  } catch (e) {
    console.error('[MapView] 카카오맵 로드 실패:', e) // 원인 확인용 (키 없음/도메인 미등록/네트워크 등)
    mapReady.value = false
  }

  applyDestQuery()
})

// 지도 화면에 있는 상태에서 캐러셀 등으로 dest가 바뀌어도 반응
watch(() => route.query.dest, applyDestQuery)

/* ── 좌측 패널을 여닫으면 지도 영역 크기가 바뀐다.
   카카오맵은 컨테이너 크기 변화를 자동 감지하지 못해 타일이 잘려 보인다.
   패널 전환(0.3s) 뒤 map.relayout()으로 다시 그리고 중심을 복원한다. ── */
watch(panelOpen, () => {
  if (!map) return
  const center = map.getCenter() // relayout 시 중심이 틀어지지 않도록 저장
  setTimeout(() => {
    map.relayout()
    map.setCenter(center)
  }, 320) // CSS transition(0.3s)보다 살짝 뒤에 실행
})
</script>

<template>
  <div class="map-page">
    <!-- ①②③④ 좌측 접이식 패널 -->
    <MapPanel
      :open="panelOpen"
      :places="places"
      :selected="selected"
      :origin="origin"
      :destination="destination"
      :pick-target="pickTarget"
      :origin-candidates="originCandidates"
      :route="routeInfo"
      :route-loading="routeLoading"
      @toggle="panelOpen = !panelOpen"
      @select="onSelectFromPanel"
      @find-route="onFindRoute"
      @change-mode="onChangeMode"
      @set-pick-target="onSetPickTarget"
      @search-origin="onSearchOrigin"
      @pick-origin="pickOrigin"
      @related="onRelatedPosts"
    />

    <!-- ⑤⑥ 지도 영역 -->
    <div class="map-area">
      <div ref="mapEl" class="kakao-map" />

      <!-- 지도타입 라벨 (지도만 표시) -->
      <div v-if="mapReady" class="map-typecontrol radius_border">
        <span class="selected_btn">지도</span>
      </div>

      <!-- 줌 컨트롤 (확대/축소) -->
      <div v-if="mapReady" class="map-zoomcontrol radius_border">
        <span class="zoom-btn" @click="zoomIn" aria-label="확대">+</span>
        <span class="zoom-btn" @click="zoomOut" aria-label="축소">−</span>
      </div>

      <!-- 좌측 아래: 선택된 여행지 주변 5km 음식점 -->
      <div v-if="mapReady && selected" class="nearby-panel radius_border">
        <div class="nearby-head">
          <strong>{{ selected.name }} 주변 음식점</strong>
          <span class="nearby-count">5km 이내 {{ nearbyRestaurants.length }}곳</span>
        </div>
        <ul v-if="nearbyRestaurants.length" class="nearby-list">
          <li
            v-for="r in nearbyRestaurants" :key="r.id"
            class="nearby-item"
            @click="panToRestaurant(r)"
          >
            <span class="nearby-name">{{ r.name }}</span>
            <span class="nearby-dist">{{ r.distanceKm }}km</span>
          </li>
        </ul>
        <p v-else class="nearby-empty">주변 5km 이내 음식점 정보가 없습니다.</p>
      </div>

      <!-- 키 미설정 시 안내 (개발이 막히지 않도록) -->
      <div v-if="!mapReady" class="map-placeholder">
        <div class="ph-card">
          <strong>카카오맵 준비 중</strong>
          <p>
            지도를 보려면 <code>FE/.env</code>에
            <code>VITE_KAKAO_MAP_KEY</code>를 설정하세요.
          </p>
          <ol>
            <li>developers.kakao.com → 앱 생성 → <b>JavaScript 키</b> 복사</li>
            <li>콘솔 &gt; 플랫폼 &gt; Web에 <code>http://localhost:5173</code> 등록</li>
            <li><code>.env</code> 저장 후 <code>npm run dev</code> 재시작</li>
          </ol>
          <p class="ph-sub">키가 없어도 좌측 패널·여행지 선택은 동작합니다.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.map-page {
  display: flex;
  height: calc(100vh - var(--gnb-height));
  overflow: hidden;
}
.map-area { flex: 1; position: relative; } /* 패널이 닫히면 자동으로 전체 폭 */
.kakao-map { width: 100%; height: 100%; }

.radius_border { border: 1px solid #919191; border-radius: 5px; }

/* 마커 위 라벨 (CustomOverlay content) — 지도 DOM에 붙으므로 :global 필요 */
:global(.marker-label) {
  display: inline-block;
  padding: 6px 10px;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.2;
  color: #2c2c2c;
  background: #fff;
  border: 1px solid #e2e2e2;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  white-space: nowrap;
}

/* 지도타입 라벨 (지도만) */
.map-typecontrol {
  position: absolute; top: 10px; right: 10px; z-index: 1;
  overflow: hidden; width: 58px; height: 30px;
  font-size: 12px; font-family: 'Malgun Gothic', '맑은 고딕', sans-serif;
}
.map-typecontrol span {
  display: block; width: 56px; height: 30px;
  line-height: 30px; text-align: center;
}
.map-typecontrol .selected_btn {
  color: #fff; background: #425470; background: linear-gradient(#425470, #5b6d8a);
}

/* 줌 컨트롤 — "지도" 라벨(width 56px)과 가로 중심을 맞춰 우측 정렬 */
.map-zoomcontrol {
  position: absolute; top: 50px; right: 10px; z-index: 1;
  width: 56px; height: 72px; overflow: hidden; background-color: #f5f5f5;
}
.map-zoomcontrol .zoom-btn {
  display: flex; align-items: center; justify-content: center;
  width: 54px; height: 36px; cursor: pointer;
  font-size: 20px; font-weight: 700; color: #444; user-select: none;
}
.map-zoomcontrol .zoom-btn:hover { background: #e9e9e9; color: #222; }
.map-zoomcontrol .zoom-btn:first-child { border-bottom: 1px solid #bfbfbf; }

/* 좌측 아래 주변 음식점 패널 */
.nearby-panel {
  position: absolute; left: 10px; bottom: 10px; z-index: 2;
  width: 260px; max-height: 280px; overflow-y: auto;
  background: #fff; padding: 12px; box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
}
.nearby-head { display: flex; flex-direction: column; gap: 2px; margin-bottom: 8px; }
.nearby-head strong { font-size: 13.5px; }
.nearby-count { font-size: 11.5px; color: var(--color-faint); }
.nearby-list { display: grid; gap: 4px; }
.nearby-item {
  display: flex; justify-content: space-between; align-items: center; gap: 8px;
  padding: 6px 8px; border-radius: 6px; font-size: 12.5px; cursor: pointer;
}
.nearby-item:hover { background: var(--color-surface); }
.nearby-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nearby-dist { color: var(--color-primary); font-weight: 600; flex-shrink: 0; }
.nearby-empty { font-size: 12.5px; color: var(--color-faint); }

.map-placeholder {
  position: absolute; inset: 0;
  background:
    radial-gradient(circle at 30% 30%, var(--color-surface-pale), transparent 55%),
    radial-gradient(circle at 75% 70%, #eaf2ed, transparent 50%),
    var(--color-surface);
  display: flex; align-items: center; justify-content: center;
}
.ph-card {
  max-width: 420px; background: #fff; border: 1px solid var(--color-line);
  border-radius: calc(var(--radius) + 4px); padding: 24px 28px;
  box-shadow: 0 10px 30px rgba(62, 147, 192, 0.12);
  font-size: 14px; color: var(--color-sub);
}
.ph-card strong { display: block; font-size: 17px; color: var(--color-text); margin-bottom: 8px; }
.ph-card ol { margin: 10px 0 10px 18px; display: grid; gap: 4px; }
.ph-card code {
  background: var(--color-surface); padding: 1px 6px; border-radius: 6px;
  font-size: 12.5px; color: var(--color-primary-deep);
}
.ph-sub { font-size: 12.5px; color: var(--color-faint); }

@media (max-width: 768px) {
  .map-page { flex-direction: column; }
}
</style>
