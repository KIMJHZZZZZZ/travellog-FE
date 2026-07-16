<script setup>
// SC 공통 ① GNB — 홈/지도/커뮤니티 이동 + 현재 탭 하이라이트
// RouterLink는 a태그의 SPA 버전: 새로고침 없이 화면만 교체된다
</script>

<template>
  <header class="gnb">
    <div class="gnb-inner">
      <RouterLink to="/" class="logo">
        Travel<span class="logo-accent">Log</span>
      </RouterLink>
      <nav class="menu">
        <!-- active-class: 현재 URL과 일치하면 자동으로 붙는 클래스 -->
        <RouterLink to="/" class="menu-item" exact-active-class="active">홈</RouterLink>
        <RouterLink to="/map" class="menu-item" active-class="active">지도</RouterLink>
        <RouterLink to="/community" class="menu-item" active-class="active">커뮤니티</RouterLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.gnb {
  position: sticky; top: 0; z-index: 100;
  height: var(--gnb-height);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--color-line);
}
.gnb-inner {
  width: 100%; height: 100%; margin: 0; padding: 0 24px;
  display: flex; align-items: center; justify-content: space-between;
}
.logo { font-size: 21px; font-weight: 800; letter-spacing: -0.5px; }
.logo-accent { color: var(--color-primary); }
.menu { display: flex; gap: 4px; }
.menu-item {
  position: relative; padding: 8px 16px;
  font-size: 15px; font-weight: 500; color: var(--color-sub);
  border-radius: var(--radius-pill); transition: color 0.15s;
  white-space: nowrap;
}
.menu-item:hover { color: var(--color-text); }
.menu-item.active { color: var(--color-primary); font-weight: 700; }
.menu-item.active::after {
  content: ''; position: absolute; left: 16px; right: 16px; bottom: 2px;
  height: 3px; border-radius: 2px; background: var(--color-primary);
}

/* 모바일: 좌우 여백 줄이고 메뉴 간격/패딩 축소해 한 줄 유지 */
@media (max-width: 600px) {
  .gnb-inner { padding: 0 14px; }
  .logo { font-size: 19px; }
  .menu { gap: 0; }
  .menu-item { padding: 8px 10px; font-size: 14px; }
  .menu-item.active::after { left: 10px; right: 10px; }
}
</style>
