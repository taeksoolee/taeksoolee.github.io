/* ── 메인(/) 동작 ──
   내용은 전부 index.html 에 있다. 여기서는 없어도 되는 것만 얹는다:
   상단 바 선, 스크롤 등장, 숫자 올라가기, 전체 프로젝트 검색 창, 문의 폼 전송. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 상단 바: 스크롤하면 아래 선 ── */
  function initHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var ticking = false;
    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 4);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ── 스크롤 등장 ──
     숨김은 html.js-reveal 이 있을 때만 걸린다(head 의 인라인 스크립트).
     관찰이 어떤 이유로든 돌지 않으면 3초 뒤 전부 드러낸다. */
  function initReveal() {
    if (!root.classList.contains('js-reveal')) return;
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;

    function show(el) { el.classList.add('is-in'); }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        show(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

    items.forEach(function (el) { io.observe(el); });

    setTimeout(function () {
      items.forEach(show);
      io.disconnect();
    }, 3000);
  }

  /* ── 숫자 올라가기 ──
     마크업에는 최종값이 있다. 처음 보일 때 한 번만 0 부터 다시 센다. */
  function initCountUp() {
    var nums = document.querySelectorAll('[data-count]');
    if (!nums.length || reduceMotion || !('IntersectionObserver' in window)) return;

    function run(el) {
      var target = Number(el.getAttribute('data-count')) || 0;
      var start = performance.now();
      var duration = 700;
      function frame(now) {
        var t = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(target * eased));
        if (t < 1) requestAnimationFrame(frame);
      }
      el.textContent = '0';
      requestAnimationFrame(frame);
    }

    var box = nums[0].closest('.stats') || nums[0];
    var io = new IntersectionObserver(function (entries, obs) {
      if (!entries.some(function (e) { return e.isIntersecting; })) return;
      obs.disconnect();
      Array.prototype.forEach.call(nums, run);
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    io.observe(box);
  }

  /* ── 전체 프로젝트 검색 창 ── */
  var PROJECTS = [
    { title: 'AI Workflow',        url: '/ai-workflow/',                            cat: 'tool', desc: 'AI 에이전트 설정 통합 CLI' },
    { title: 'sync-tmp',           url: 'https://sync-tmp.taeksoolee.com',          cat: 'tool', desc: 'tmp/ 맥락 동기화 MCP 서버' },
    { title: 'Background Remover', url: '/projects/background-remover-app/',        cat: 'app',  desc: 'AI 온디바이스 배경 제거' },
    { title: '3D Tetris',          url: 'https://3d-tetris.taeksoolee.com',         cat: 'game', desc: 'WebRTC 멀티플레이 3D 테트리스' },
    { title: '시장가장',            url: 'https://sijangajang.taeksoolee.com',       cat: 'app',  desc: '시장 물가 기록·비교 앱' },
    { title: '3D Portfolio',       url: '/projects/3d-page/portfoilo/',             cat: 'demo', desc: '3D 스크롤 포트폴리오' },
    { title: 'Mobile Template',    url: '/projects/mobile-app-template/home.html',  cat: 'ui',   desc: '모바일 앱 UI 템플릿' },
    { title: 'Profile Card',       url: '/projects/profile-card/',                  cat: 'ui',   desc: '인터랙티브 프로필 카드' },
    { title: 'Resume',             url: '/projects/resume/',                        cat: 'ui',   desc: '이력서 페이지' },
    { title: 'PDF Converter',      url: '/projects/pdf-convert/',                   cat: 'tool', desc: '이미지 → PDF 변환' },
    { title: 'Color Picker',       url: '/projects/tools/color-picker.html',        cat: 'tool', desc: 'RGB ↔ Hex 변환기' },
    { title: 'Digital Clock',      url: '/projects/digital-clock/',                 cat: 'tool', desc: '실시간 디지털 시계' },
    { title: 'Image Services',     url: '/projects/image-services/imgbb.html',      cat: 'tool', desc: 'ImgBB 이미지 업로드' },
    { title: 'Pokemon Explorer',   url: '/projects/pokemon/',                       cat: 'demo', desc: 'PokeAPI 포켓몬 탐색기' },
    { title: 'With Speech',        url: '/projects/with-speech/',                   cat: 'demo', desc: '음성 명령 텍스트 리더' },
    { title: 'Scroll Snap',        url: '/projects/scroll-snap/',                   cat: 'demo', desc: 'CSS 스크롤 스냅 데모' },
    { title: 'Music Synth',        url: '/projects/music/',                         cat: 'demo', desc: '웹 신시사이저' },
    { title: 'Cursor Eyes',        url: '/projects/cursor-eyes/',                   cat: 'demo', desc: '마우스 추적 눈 효과' },
    { title: 'Vibe Coding',        url: '/projects/vibe-coding/firework.html',      cat: 'fun',  desc: '파티클 폭죽 & 테트리스' },
    { title: 'White Day Candy',    url: '/projects/my-gifts/white-day-candy.html',  cat: 'fun',  desc: '화이트데이 캔디 페이지' },
    { title: 'Boo Snot',           url: '/projects/boo_snot/',                      cat: 'fun',  desc: '캐릭터 루프 애니메이션' },
  ];

  var CATS = [
    { key: 'all',  label: '전체' },
    { key: 'app',  label: '앱' },
    { key: 'game', label: '게임' },
    { key: 'tool', label: '도구' },
    { key: 'ui',   label: 'UI' },
    { key: 'demo', label: '데모' },
    { key: 'fun',  label: '재미' },
  ];
  var CAT_LABEL = {};
  CATS.forEach(function (c) { CAT_LABEL[c.key] = c.label; });

  function initPalette() {
    var dialog = document.getElementById('projects-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') {
      // <dialog> 를 못 쓰는 브라우저 — 열기 버튼을 숨기고 아래 '그 밖의 작업' 목록에 맡긴다
      document.querySelectorAll('[data-open-projects]').forEach(function (b) { b.hidden = true; });
      return;
    }

    var input = dialog.querySelector('.palette__input');
    var catsBox = dialog.querySelector('.palette__cats');
    var countEl = dialog.querySelector('.palette__count');
    var list = dialog.querySelector('.palette__list');

    var state = { query: '', cat: 'all', sel: -1, items: [] };
    var lastFocus = null;

    // ⌘ 표시는 맥에서만. 나머지는 Ctrl K
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    if (!isMac) {
      document.querySelectorAll('[data-shortcut]').forEach(function (k) { k.textContent = 'Ctrl K'; });
    }

    // 분류 버튼
    CATS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'palette__cat';
      b.textContent = c.label;
      b.dataset.cat = c.key;
      b.setAttribute('aria-pressed', c.key === state.cat ? 'true' : 'false');
      b.addEventListener('click', function () {
        state.cat = c.key;
        state.sel = -1;
        catsBox.querySelectorAll('.palette__cat').forEach(function (x) {
          x.setAttribute('aria-pressed', x.dataset.cat === c.key ? 'true' : 'false');
        });
        render();
        input.focus();
      });
      catsBox.appendChild(b);
    });

    function filtered() {
      var q = state.query.trim().toLowerCase();
      return PROJECTS.filter(function (p) {
        var okCat = state.cat === 'all' || p.cat === state.cat;
        var okQ = !q || p.title.toLowerCase().indexOf(q) !== -1 || p.desc.toLowerCase().indexOf(q) !== -1;
        return okCat && okQ;
      });
    }

    function render() {
      state.items = filtered();
      list.textContent = '';
      countEl.textContent = state.items.length + '개';

      if (!state.items.length) {
        var empty = document.createElement('li');
        empty.className = 'palette__empty';
        empty.textContent = '찾는 프로젝트가 없어요.';
        list.appendChild(empty);
        return;
      }

      state.items.forEach(function (p, i) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.className = 'palette__item' + (i === state.sel ? ' is-active' : '');
        a.href = p.url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.id = 'palette-item-' + i;

        var mark = document.createElement('span');
        mark.className = 'mini-list__mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = Array.from(p.title)[0].toUpperCase();

        var text = document.createElement('span');
        text.className = 'mini-list__text';
        var strong = document.createElement('strong');
        strong.textContent = p.title;
        var desc = document.createElement('span');
        desc.textContent = p.desc;
        text.appendChild(strong);
        text.appendChild(desc);

        var cat = document.createElement('span');
        cat.className = 'mini-list__cat';
        cat.textContent = CAT_LABEL[p.cat] || p.cat;

        a.appendChild(mark);
        a.appendChild(text);
        a.appendChild(cat);
        a.addEventListener('mouseenter', function () { select(i, false); });
        a.addEventListener('click', function () { close(); });
        li.appendChild(a);
        list.appendChild(li);
      });
    }

    function select(i, scroll) {
      state.sel = i;
      var els = list.querySelectorAll('.palette__item');
      els.forEach(function (el, idx) { el.classList.toggle('is-active', idx === i); });
      var cur = els[i];
      if (cur) {
        input.setAttribute('aria-activedescendant', cur.id);
        if (scroll) cur.scrollIntoView({ block: 'nearest' });
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }

    function open() {
      if (dialog.open) return;
      lastFocus = document.activeElement;
      state.query = '';
      state.sel = -1;
      input.value = '';
      render();
      dialog.showModal();
      root.style.overflow = 'hidden';   // 열려 있는 동안 본문 스크롤 잠금
      input.focus();
    }

    function close() {
      if (dialog.open) dialog.close();
    }

    function toggle() { dialog.open ? close() : open(); }

    // Esc 로 닫혀도, 버튼으로 닫혀도 여기로 모인다
    dialog.addEventListener('close', function () {
      root.style.overflow = '';
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    });

    // 바깥(배경) 클릭 — 창 자체가 클릭 대상이면 패널 바깥이다
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) close();
    });

    document.querySelectorAll('[data-open-projects]').forEach(function (b) {
      b.addEventListener('click', open);
    });
    dialog.querySelector('[data-close-projects]').addEventListener('click', close);

    input.addEventListener('input', function () {
      state.query = input.value;
      state.sel = -1;
      render();
    });

    window.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        toggle();
        return;
      }
      if (!dialog.open) return;

      var n = state.items.length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (n) select(Math.min(state.sel + 1, n - 1), true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (n) select(Math.max(state.sel - 1, 0), true);
      } else if (e.key === 'Enter' && document.activeElement === input) {
        // 고른 게 없으면 맨 위 항목을 연다
        var idx = state.sel >= 0 ? state.sel : (n ? 0 : -1);
        if (idx < 0) return;
        e.preventDefault();
        window.open(state.items[idx].url, '_blank', 'noopener');
        close();
      }
      // Esc 는 <dialog> 가 알아서 닫는다
    });
  }

  /* ── 문의 폼 ── */

  // PocketBase — 문의는 프로젝트별로 나누지 않고 한 곳에 모은다.
  // 어느 서비스에서 왔는지는 service 컬럼으로 구분한다.
  var PB_URL = 'https://pocketbase.taeksoolee.com';
  var PB_COLLECTION = 'common_contacts';
  var SERVICE = 'portfolio';
  var CONTACT_EMAIL = 'leets1490@gmail.com';

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // 연속 전송 쿨다운.
  // 전송이 끝나도 쿨다운 동안은 계속 '보내는 중' 으로 둔다. 완료 안내와 폼
  // 초기화도 쿨다운이 끝날 때 한꺼번에 처리해서, 전체가 "보내는 중 → 완료"
  // 한 흐름으로 읽히게 한다. 남은 초를 띄우면 "기다려라" 로 읽혀서 뺐다.
  // 어디까지나 UX 용이다 — 실수로 두 번 누르거나 보내고 또 보내는 걸 막는다.
  // 엔드포인트를 직접 부르는 쪽은 이걸 거치지 않으므로 보안 대책이 아니다.
  // 남용 차단은 PocketBase 의 API 규칙과 레이트 리밋에서만 강제된다.
  var COOLDOWN_MS = 10 * 1000;
  var COOLDOWN_KEY = 'tsl:contact-sent-at';

  function initContact() {
    var form = document.getElementById('contact-form');
    if (!form) return;

    var submitBtn = form.querySelector('[type="submit"]');
    var statusBox = form.querySelector('.contact-form__status');
    var fields = form.querySelectorAll('input:not([name="website"]), textarea');

    var status = 'idle';   // idle | sending | ok | error
    var errorMsg = '';
    var cooling = false;
    var tick = null;

    function render() {
      var blocked = status === 'sending' || cooling;
      fields.forEach(function (f) { f.disabled = blocked; });
      submitBtn.disabled = blocked;
      submitBtn.setAttribute('aria-busy', blocked ? 'true' : 'false');
      submitBtn.textContent = '';
      if (blocked) {
        var sp = document.createElement('span');
        sp.className = 'spinner';
        sp.setAttribute('aria-hidden', 'true');
        submitBtn.appendChild(sp);
        submitBtn.appendChild(document.createTextNode('보내는 중'));
      } else {
        submitBtn.textContent = '보내기';
      }

      statusBox.textContent = '';
      var p = document.createElement('p');
      if (status === 'ok') {
        p.className = 'form-ok';
        p.setAttribute('role', 'status');
        p.textContent = '보냈습니다. 확인하는 대로 답장드리겠습니다.';
      } else if (status === 'error') {
        p.className = 'form-error';
        p.setAttribute('role', 'alert');
        p.appendChild(document.createTextNode(errorMsg + ' '));
        var a = document.createElement('a');
        a.href = 'mailto:' + CONTACT_EMAIL;
        a.textContent = '메일로 보내기';
        p.appendChild(a);
      } else {
        p.className = 'form-note';
        p.textContent = '보내 주신 이메일은 답장에만 씁니다.';
      }
      statusBox.appendChild(p);
    }

    function readSentAt() {
      try { return Number(localStorage.getItem(COOLDOWN_KEY)) || 0; } catch (e) { return 0; }
    }

    /** 쿨다운만 건다 (새로고침으로 이어받은 경우) */
    function startCooldown(ms) {
      if (tick) clearTimeout(tick);
      cooling = true;
      render();
      tick = setTimeout(function () { cooling = false; render(); }, ms);
    }

    /** 쿨다운이 끝나는 순간 완료 안내와 폼 초기화를 함께 처리한다 */
    function finishAfterCooldown(ms) {
      if (tick) clearTimeout(tick);
      cooling = true;
      render();
      tick = setTimeout(function () {
        cooling = false;
        status = 'ok';
        // reset 전에 칸을 풀어야 값이 비워진다
        fields.forEach(function (f) { f.disabled = false; });
        form.reset();
        render();
      }, ms);
    }

    function validate(d) {
      if (!d.name) return '이름을 입력해 주세요.';
      if (d.name.length > 80) return '이름이 너무 깁니다.';
      if (!d.email) return '이메일을 입력해 주세요.';
      if (!EMAIL_RE.test(d.email)) return '이메일 형식을 확인해 주세요.';
      if (d.message.length < 5) return '내용을 5자 이상 입력해 주세요.';
      if (d.message.length > 4000) return '내용이 너무 깁니다. 4000자 이내로 부탁드립니다.';
      return '';
    }

    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (status === 'sending' || cooling) return;

      var data = new FormData(form);

      // 봇이 채우는 칸 — 값이 있으면 보내지 않고 성공한 것처럼 둔다
      if (String(data.get('website') || '').trim()) {
        status = 'sending';
        finishAfterCooldown(COOLDOWN_MS);
        return;
      }

      var payload = {
        service: SERVICE,
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        message: String(data.get('message') || '').trim(),
      };

      var err = validate(payload);
      if (err) { status = 'error'; errorMsg = err; render(); return; }

      status = 'sending';
      errorMsg = '';
      render();

      // 터널이 가끔 연결을 끊는다(같은 시각 health 응답이 0.6~6.9초로 흔들림).
      // 네트워크 실패에 한해 한 번만 다시 보낸다. HTTP 오류는 서버가 내린
      // 판정이므로 다시 보내지 않는다.
      function post() {
        var ctrl = new AbortController();
        var timer = setTimeout(function () { ctrl.abort(); }, 12000);
        return fetch(PB_URL + '/api/collections/' + PB_COLLECTION + '/records', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        }).finally(function () { clearTimeout(timer); });
      }

      post()
        .catch(function (netErr) {
          if (netErr.name === 'AbortError') throw netErr;
          return wait(1200).then(post);
        })
        .then(function (res) {
          if (res.ok) return;
          // PocketBase 원문 대신 상황에 맞는 문장을 보여 준다
          if (res.status === 429) throw new Error('요청이 너무 잦습니다. 잠시 후 다시 시도해 주세요.');
          if (res.status === 404) throw new Error('문의 접수처를 찾지 못했습니다.');
          if (res.status === 403) throw new Error('지금은 접수가 막혀 있습니다.');
          if (res.status === 400) {
            return res.json()
              .then(function (body) { return body && body.data ? Object.keys(body.data)[0] : ''; })
              .catch(function () { return ''; })   // 본문이 JSON 이 아닐 수 있다
              .then(function (field) {
                throw new Error(field ? '입력값을 확인해 주세요. (' + field + ')' : '입력값을 확인해 주세요.');
              });
          }
          throw new Error('전송에 실패했습니다. (' + res.status + ')');
        })
        .then(function () {
          try { localStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch (e3) {}
          finishAfterCooldown(COOLDOWN_MS);   // status 는 'sending' 유지
        })
        .catch(function (e2) {
          status = 'error';
          if (e2.name === 'AbortError') {
            errorMsg = '응답이 없습니다. 잠시 후 다시 시도해 주세요.';
          } else if (e2 instanceof TypeError) {
            // fetch 자체가 실패 — 네트워크 끊김, CORS, 차단 등
            errorMsg = '서버에 연결하지 못했습니다.';
          } else {
            errorMsg = e2.message || '전송에 실패했습니다.';
          }
          render();
        });
      // 성공 경로는 status 를 'sending' 으로 둔 채 쿨다운이 끝낸다.
    });

    // 새로고침해도 쿨다운이 이어지도록
    var left = COOLDOWN_MS - (Date.now() - readSentAt());
    if (left > 0) startCooldown(left);
  }

  /* ── 바닥글 연도 ── */
  function initYear() {
    var y = document.querySelector('[data-year]');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  function boot() {
    initHeader();
    initReveal();
    initCountUp();
    initPalette();
    initContact();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
