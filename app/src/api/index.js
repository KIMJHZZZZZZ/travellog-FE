import axios from "axios";
import tourismData from "../../../data/광주_전라권_관광지.json";

// 광주광역시의 자치구 목록 (이 5개만 "광주 ~구" 형태로 표시)
const GWANGJU_DISTRICTS = ["남구", "북구", "서구", "동구", "광산구"];

function getRegionLabel(addr1 = "") {
  const normalized = (addr1 || "").replace(/\s+/g, " ").trim();
  if (!normalized) return "전라권";

  const tokens = normalized.split(" ");
  const secondToken = tokens[1] || ""; // 시/군/구 이름은 항상 두 번째 토큰

  if (!secondToken) return "전라권";

  // 두 번째 토큰이 광주 자치구면 "광주 ○○구"
  if (GWANGJU_DISTRICTS.includes(secondToken)) {
    return `광주 ${secondToken}`;
  }

  // 그 외(전남 시/군, 전북 시)는 "시"/"군" 접미사만 제거
  // 예: 여수시→여수, 해남군→해남, 담양군→담양, 전주시→전주, 남원시→남원
  return secondToken.replace(/(시|군)$/, "");
}

function toRecommendationItem(item, index) {
  const region = getRegionLabel(item.addr1);
  const colors = ["#8fc1a9", "#3e93c0", "#f3c879", "#f58c6e", "#5ba88a"];

  return {
    id: item.contentid,
    name: item.title,
    image: item.firstimage || "",
    region,
    address: region,
    color: colors[index % colors.length],
  };
}
// TODO [BE연동] 배포된 FastAPI 주소를 .env(VITE_API_URL)에 넣고 주석 해제
// const api = axios.create({ baseURL: import.meta.env.VITE_API_URL })

// 실제 통신처럼 살짝 기다리게 하는 도우미 (로딩 UI 테스트용)
const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

// /** 오늘의 여행 추천지 목록 */
// export async function fetchRecommendations() {
//   // TODO [BE연동] GET /recommendations
//   // return (await api.get('/recommendations')).data
//   await delay();
//   return tourismRecommendations;
// }

function getRandomRecommendations(items, count = 5) {
  const shuffled = [...items].sort(() => Math.random() - 0.5);
  return shuffled
    .filter((item) => item.title && item.firstimage)
    .slice(0, count)
    .map((item, index) => toRecommendationItem(item, index));
}

const tourismRecommendations = getRandomRecommendations(
  tourismData?.items || [],
  5,
);

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
  timeout: 10000,
});

function normalizePost(item) {
  return {
    id: item.post_id ?? item.id,
    title: item.title ?? "",
    content: item.content ?? "",
    views: item.views ?? 0,
    createdAt: item.created_at
      ? new Date(item.created_at).toISOString().slice(0, 10)
      : "",
    updatedAt: item.updated_at
      ? new Date(item.updated_at).toISOString().slice(0, 10)
      : "",
    nickname: item.nickname ?? "익명",
    region: item.region ?? "",
    category: item.category ?? "",
    raw: item,
  };
}

export async function fetchPosts(page = 1, q = "", limit = 5, sort = "id_desc") {
  const { data } = await api.get("/posts/", { params: { page, q, limit, sort } });
  return {
    items: data.items.map(normalizePost),
    total: data.total,
    page: data.page,
    limit: data.limit,
  };
}

export async function fetchPost(id) {
  const { data } = await api.get(`/posts/${id}`);
  await api.post(`/posts/${id}/view`).catch(() => {});
  return normalizePost(data);
}

export async function verifyPassword(id, password) {
  const { data } = await api.post(`/posts/${id}/verify`, { password });
  return data.valid;
}

export async function deletePost(id, password) {
  try {
    await api.delete(`/posts/${id}`, { data: { password } });
    return true;
  } catch (error) {
    return false;
  }
}

export async function createPost({
  title,
  content,
  nickname,
  region,
  password,
}) {
  const payload = {
    nickname,
    password,
    title,
    content,
    region,
    category: "",
  };
  const { data } = await api.post("/posts/", payload);
  return normalizePost(data);
}

export async function updatePost(
  id,
  { title, content, nickname, region, password },
) {
  const payload = {
    title,
    content,
    region,
    category: "",
    password,
  };
  try {
    const { data } = await api.put(`/posts/${id}`, payload);
    return normalizePost(data);
  } catch (error) {
    return null;
  }
}

export async function fetchRecommendations() {
  await delay();
  return tourismRecommendations;
}

const LOCATION_PALETTE = ["#8fc1a9", "#3e93c0", "#f3c879", "#f58c6e", "#5ba88a"];

function normalizeLocation(item, index = 0) {
  return {
    id: String(item.id),
    name: item.name ?? "",
    lat: item.lat,
    lng: item.lng,
    address: item.address ?? "",
    region: item.address ?? "",
    category: item.category ?? "",
    image: item.image ?? "",
    color: LOCATION_PALETTE[index % LOCATION_PALETTE.length],
  };
}

/** 지도에 표시할 여행지 목록 (DB의 위도/경도 기반) */
export async function fetchLocations() {
  const { data } = await api.get("/locations");
  return data.map((item, index) => normalizeLocation(item, index));
}

/** 여행지 이름으로 DB 검색 */
export async function searchLocations(q) {
  const { data } = await api.get("/locations/search", { params: { q } });
  return data.map((item, index) => normalizeLocation(item, index));
}

/** 특정 좌표 주변 radiusKm(기본 5km) 이내 음식점 */
export async function fetchNearbyRestaurants(lat, lng, radiusKm = 5) {
  const { data } = await api.get("/restaurants/nearby", {
    params: { lat, lng, radius_km: radiusKm },
  });
  return data.map((item, index) => ({
    ...normalizeLocation(item, index),
    distanceKm: item.distanceKm,
  }));
}

export async function sendChat(message) {
  const { data } = await api.post('/chat', { message });
  return data.reply;
}

/** 지명/주소 → 좌표 후보 목록 (동명 주소 다수 대응). 실패 시 [] */
export async function geocode(query) {
  try {
    const { data } = await api.get("/geocode", { params: { query } });
    return data.items || []; // [{ name, address, lat, lng }, ...]
  } catch (e) {
    return [];
  }
}

/**
 * 길찾기. 출발/도착 좌표와 이동수단으로 실제 경로·거리·시간 조회.
 * @returns { mode, distanceKm, durationMin, path:[[lng,lat]...], estimated, transfers?, fare? }
 */
export async function fetchRoute({ sx, sy, ex, ey, mode = "car" }) {
  const { data } = await api.get("/route", {
    params: { sx, sy, ex, ey, mode },
  });
  return data;
}
