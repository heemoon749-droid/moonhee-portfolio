/* ============================================================
 * main.js — index.html 전용
 * Gallery 스크롤 progress / 화살표 / Section rail 인디케이터
 * ============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------
   * Gallery
   * ---------------------------------------------------------- */
  const track = document.getElementById('gallery-track');
  const fill = document.querySelector('.cmp-gallery__progress-fill');
  const prevBtn = document.querySelector('[data-gallery-prev]');
  const nextBtn = document.querySelector('[data-gallery-next]');

  if (track && fill) {
    const updateProgress = () => {
      const max = track.scrollWidth - track.clientWidth;
      const ratio = max > 0 ? track.scrollLeft / max : 0;
      fill.style.transform = `scaleX(${ratio})`;
    };

    track.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    /* 카드 인덱스 기반 이동 — 직접 보간해 부드럽게 넘김 */
    const cards = Array.from(track.querySelectorAll('.cmp-gallery__card'));
    const AUTO_INTERVAL = 2500;   // 자동 넘김 간격(ms)
    const SLIDE_DURATION = 1600;  // 끝까지 넘어가는 시간(ms)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let currentIndex = 0;
    let rafId = null;

    /* 사인 곡선 — 출발과 도착이 완만하고 중간 속도가 낮아 급하게 보이지 않음 */
    const easeInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

    /* 카드들을 한 겹 감싸 transform으로 움직임 — scrollLeft는 정수 픽셀 단위로 끊겨 보이지만
       transform은 소수점 단위로 그려져, 손으로 끌어 넘길 때처럼 매끄럽게 이동함 */
    const rail = document.createElement('div');
    rail.className = 'cmp-gallery__rail';
    while (track.firstChild) rail.appendChild(track.firstChild);
    track.appendChild(rail);

    let anim = null;   // { from, delta, start }

    const visualLeft = (now) => {
      const t = Math.min(1, (now - anim.start) / SLIDE_DURATION);
      return { t, left: anim.from + anim.delta * easeInOut(t) };
    };

    /* 보이는 위치 그대로 실제 스크롤 위치에 반영하고 애니메이션 종료 */
    const settle = (left) => {
      cancelAnimationFrame(rafId);
      rail.style.transform = '';
      rail.style.willChange = '';
      track.scrollLeft = left;
      track.style.scrollSnapType = '';
      anim = null;
    };

    const animateTo = (left) => {
      if (anim) settle(visualLeft(performance.now()).left);
      if (reduceMotion) { track.scrollLeft = left; return; }
      const from = track.scrollLeft;
      const delta = left - from;
      if (Math.abs(delta) < 1) return;
      const max = Math.max(1, track.scrollWidth - track.clientWidth);
      anim = { from, delta, start: performance.now() };
      track.style.scrollSnapType = 'none';   // 이동 중에는 스냅이 끼어들지 않게
      rail.style.willChange = 'transform';
      const tick = (now) => {
        if (!anim) return;
        const v = visualLeft(now);
        if (v.t >= 1) { settle(left); return; }
        rail.style.transform = 'translate3d(' + (from - v.left) + 'px, 0, 0)';
        fill.style.transform = 'scaleX(' + Math.min(1, Math.max(0, v.left / max)) + ')';
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    /* 이동 중에 사용자가 직접 스크롤·터치하면 그 자리에서 멈추고 넘겨줌 */
    ['wheel', 'touchstart', 'pointerdown'].forEach((type) => {
      track.addEventListener(type, () => { if (anim) settle(visualLeft(performance.now()).left); }, { passive: true });
    });

    /* 정지 위치는 두 곳: 처음 ↔ 끝. 한 번에 끝까지 넘긴 뒤 처음으로 되돌아옴 */
    const getStops = () => {
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      return max <= 1 ? [0] : [0, max];
    };

    const scrollToCard = (dir) => {
      const stops = getStops();
      /* 사용자가 직접 스크롤했을 수 있으므로 현재 위치에서 가장 가까운 정지 위치를 기준으로 삼음 */
      let nearest = 0;
      stops.forEach((left, i) => {
        if (Math.abs(left - track.scrollLeft) < Math.abs(stops[nearest] - track.scrollLeft)) nearest = i;
      });
      currentIndex = (nearest + dir + stops.length) % stops.length;
      animateTo(stops[currentIndex]);
    };

    let autoTimer = null;
    const startAuto = () => {
      clearInterval(autoTimer);
      autoTimer = setInterval(() => scrollToCard(1), AUTO_INTERVAL);
    };
    const resetAuto = startAuto;

    if (prevBtn) prevBtn.addEventListener('click', () => { resetAuto(); scrollToCard(-1); });
    if (nextBtn) nextBtn.addEventListener('click', () => { resetAuto(); scrollToCard(1); });

    startAuto();

    /* 마우스가 트랙 위에 있을 때 일시 정지 */
    track.addEventListener('mouseenter', () => clearInterval(autoTimer));
    track.addEventListener('mouseleave', startAuto);
  }

  /* ----------------------------------------------------------
   * Section Rail — IntersectionObserver로 활성 섹션 감지
   * ---------------------------------------------------------- */
  const railItems = document.querySelectorAll('.cmp-section-rail__item');
  if (railItems.length === 0) return;

  const sectionIds = Array.from(railItems).map(btn => btn.dataset.railTarget);
  const sections = sectionIds
    .map(id => document.getElementById(id))
    .filter(Boolean);

  let labelTimer = null;

  const setActive = (id) => {
    railItems.forEach(btn => {
      btn.classList.toggle('is-active', btn.dataset.railTarget === id);
    });

    /* 활성 아이템 라벨을 2초간 표시 후 숨김 */
    clearTimeout(labelTimer);
    railItems.forEach(btn => btn.classList.remove('is-label-visible'));
    const activeBtn = Array.from(railItems).find(btn => btn.dataset.railTarget === id);
    if (activeBtn) {
      activeBtn.classList.add('is-label-visible');
      labelTimer = setTimeout(() => activeBtn.classList.remove('is-label-visible'), 2000);
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { threshold: 0.4 }
  );

  sections.forEach(el => observer.observe(el));

  railItems.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.railTarget);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });
})();
