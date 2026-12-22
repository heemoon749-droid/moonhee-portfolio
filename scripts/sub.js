/* ============================================================
 * sub.js — 마케팅 디자인 뷰어
 *
 * [data-viewer-thumb] 클릭 → 같은 순서의 [data-viewer-slide] 노출
 * 키보드 ←/→ 로 이전·다음 이동, 라벨과 순번 갱신
 * ============================================================ */
(function () {
  'use strict';

  const viewer = document.querySelector('[data-viewer]');
  if (!viewer) return;

  const slides = viewer.querySelectorAll('[data-viewer-slide]');
  const thumbs = viewer.querySelectorAll('[data-viewer-thumb]');
  const label  = viewer.querySelector('[data-viewer-label]');
  const count  = viewer.querySelector('[data-viewer-count]');
  if (!slides.length || slides.length !== thumbs.length) return;

  function show(index) {
    const next = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      if (i === next) { slide.removeAttribute('hidden'); slide.scrollTop = 0; }
      else slide.setAttribute('hidden', '');
    });
    thumbs.forEach((thumb, i) => {
      thumb.classList.toggle('is-active', i === next);
      thumb.setAttribute('aria-pressed', i === next ? 'true' : 'false');
    });
    if (label) label.textContent = thumbs[next].getAttribute('data-label');
    if (count) count.textContent = (next + 1) + ' / ' + slides.length;
  }

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', () => show(i));
    thumb.addEventListener('keydown', (e) => {
      let target = null;
      if (e.key === 'ArrowRight') target = (i + 1) % thumbs.length;
      else if (e.key === 'ArrowLeft') target = (i - 1 + thumbs.length) % thumbs.length;
      if (target === null) return;
      e.preventDefault();
      show(target);
      thumbs[target].focus();
    });
  });
})();
