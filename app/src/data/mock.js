// ═══════════════════════════════════════════════════════
// 백엔드가 완성되기 전까지 화면을 채우는 가짜 데이터.
// 새로고침하면 초기화된다 (진짜 저장은 BE + DB의 몫).
// ═══════════════════════════════════════════════════════

// SC-01 캐러셀 / SC-02 지도에서 함께 쓰는 여행지 데이터
export const mockRecommendations = [
  {
    id: 'suncheon-bay',
    name: '순천만 국가정원',
    region: '전남 순천',
    category: '자연/생태',
    rating: 4.8,
    desc: '도보 1시간 코스 · 갈대밭 일몰 명소',
    address: '전남 순천시 국가정원1호길 47',
    lat: 34.8853, lng: 127.5086,
    color: '#8fc1a9',
  },
  {
    id: 'yeosu-night',
    name: '여수 밤바다 낭만포차',
    region: '전남 여수',
    category: '야경/먹거리',
    rating: 4.6,
    desc: '해안 야경 드라이브 · 포장마차 거리',
    address: '전남 여수시 하멜로 102',
    lat: 34.7429, lng: 127.7458,
    color: '#3e93c0',
  },
  {
    id: 'damyang-forest',
    name: '담양 죽녹원',
    region: '전남 담양',
    category: '자연/산책',
    rating: 4.7,
    desc: '대나무숲 산책로 · 여름에 시원한 코스',
    address: '전남 담양군 담양읍 죽녹원로 119',
    lat: 35.3244, lng: 126.9855,
    color: '#f3c879',
  },
  {
    id: 'jeonju-hanok',
    name: '전주 한옥마을',
    region: '전북 전주',
    category: '문화/역사',
    rating: 4.5,
    desc: '한옥 골목 · 한복 체험 · 야경 명소',
    address: '전북 전주시 완산구 기린대로 99',
    lat: 35.8153, lng: 127.1530,
    color: '#f58c6e',
  },
  {
    id: 'boseong-tea',
    name: '보성 녹차밭',
    region: '전남 보성',
    category: '자연/풍경',
    rating: 4.6,
    desc: '초록 언덕 파노라마 · 도보 코스',
    address: '전남 보성군 보성읍 녹차로 763',
    lat: 34.7159, lng: 127.0806,
    color: '#5ba88a',
  },
]

// SC-03~05 커뮤니티 게시글 (password는 목업 검증용 — 실서비스는 서버만 안다)
export const mockPosts = [
  { id: 12, title: '순천만 국가정원 갈대밭 일몰 명당 공유', content: '서문 쪽 전망대에서 보는 일몰이 최고였어요. 해지기 40분 전에 도착하는 걸 추천합니다.', views: 48, createdAt: '2026-07-14', password: '1234' },
  { id: 11, title: '여수 밤바다 야경 드라이브 코스 추천', content: '돌산대교 → 낭만포차 → 해상케이블카 순서로 돌면 동선이 깔끔해요.', views: 35, createdAt: '2026-07-13', password: '1234' },
  { id: 10, title: '담양 죽녹원 지금 딱 좋아요', content: '대나무숲 그늘이라 한여름에도 시원합니다. 입구 근처 죽순 요리도 추천.', views: 29, createdAt: '2026-07-12', password: '1234' },
  { id: 9, title: '전주 한옥마을 근처 조용한 카페', content: '메인 거리에서 한 블록만 들어가면 한옥 개조 카페가 많아요.', views: 21, createdAt: '2026-07-11', password: '1234' },
  { id: 8, title: '보성 녹차밭 도보 코스 후기', content: '전망대까지 왕복 1시간 정도. 아침 안개 낀 풍경이 장관입니다.', views: 17, createdAt: '2026-07-11', password: '1234' },
]

// 새 글의 id 발급용 (mock 전용)
export let nextId = 13
export function bumpId() { return nextId++ }
