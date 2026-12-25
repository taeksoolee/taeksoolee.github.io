/* ── 상단 바 ──
   내려 읽을 때는 비켜 주고, 조금이라도 올리면 다시 나온다.
   맨 위가 아니면 아래에 옅은 그림자를 깔아 본문과 경계만 보인다.
   메인·노트가 함께 쓴다. */
(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  if (!header) return;

  var SHOW_TOP = 80;  // 이 높이 안에서는 항상 보인다
  var JITTER = 6;     // 이보다 작은 움직임은 무시한다 (트랙패드 떨림)

  var lastY = Math.max(0, window.scrollY);
  var ticking = false;

  function update() {
    ticking = false;
    var y = Math.max(0, window.scrollY);  // iOS 바운스로 음수가 될 수 있다
    var dy = y - lastY;

    header.classList.toggle('is-scrolled', y > 4);

    if (y < SHOW_TOP) {
      header.classList.remove('is-hidden');
    } else if (Math.abs(dy) >= JITTER) {
      // 키보드로 메뉴를 돌고 있으면 숨기지 않는다
      var focused = header.contains(document.activeElement);
      header.classList.toggle('is-hidden', dy > 0 && !focused);
    } else {
      return;  // 기준점을 옮기지 않아야 느린 스크롤도 누적된다
    }
    lastY = y;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });

  header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });

  update();
})();
