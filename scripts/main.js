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
    const SLIDE_DURATION = 900;   // 한 장 넘어가는 시간(ms)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let currentIndex = 0;
    let rafId = null;

    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    const animateTo = (left) => {
      cancelAnimationFrame(rafId);
      if (reduceMotion) { track.scrollLeft = left; return; }
      const from = track.scrollLeft;
      const delta = left - from;
      if (Math.abs(delta) < 1) return;
      const start = performance.now();
      track.style.scrollSnapType = 'none';   // 보간 중에는 스냅이 끼어들지 않게
      const tick = (now) => {
        const t = Math.min(1, (now - start) / SLIDE_DURATION);
        track.scrollLeft = from + delta * easeInOut(t);
        if (t < 1) rafId = requestAnimationFrame(tick);
        else track.style.scrollSnapType = '';
      };
      rafId = requestAnimationFrame(tick);
    };

    /* 정지 위치는 세 곳: 처음 → 한 장 넘긴 자리 → 끝. 끝을 보여준 뒤 처음으로 되돌아옴 */
    const getStops = () => {
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : max;
      if (max <= 1) return [0];
      if (step >= max - 1) return [0, max];
      return [0, step, max];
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
