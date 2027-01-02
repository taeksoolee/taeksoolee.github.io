/* ── 메인(/) 동작 ──
   내용은 전부 index.html 에 있다. 여기서는 없어도 되는 것만 얹는다:
   스크롤 등장, 숫자 올라가기, 전체 프로젝트 검색 창(바로 가기·초성 검색), 문의 폼 전송,
   지금 서울(시계·날씨·해 뜨고 지는 시각), npm·서버·GitHub 실제 값, 이메일 복사, 단축키, 로고 우클릭 메뉴. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 스크롤 등장 ──
     첫 화면에 보이는 것은 바로 is-in(연출 없음). 화면 밖에 있던 것만 is-wait 로 숨겨 두고 보일 때 드러낸다.
     숨김은 html.js-reveal 이 있을 때만 걸린다(head 의 인라인 스크립트). */
  function initReveal() {
    if (!root.classList.contains('js-reveal')) return;
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!items.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });

    var fold = window.innerHeight;
    items.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < fold) { el.classList.add('is-in'); return; } // 첫 화면 — 바로 보인다
      el.classList.add('is-wait');
      io.observe(el);
    });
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
        el.textContent = Math.round(target * eased).toLocaleString('ko-KR');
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
  var EMAIL = 'leets1490@gmail.com';

  // 바로 가기 — url 이 있으면 이동, run 이 있으면 실행. same 이면 같은 창에서 연다.
  var ACTIONS = [
    { title: '이메일 주소 복사', cat: 'go', desc: EMAIL,                       run: function () { copyText(EMAIL); } },
    { title: '이력서',           cat: 'go', desc: '경력과 프로젝트 전체',        url: '/projects/resume/', same: true },
    { title: '하루의 태양 (3D)', cat: 'go', desc: '태양광 발전소의 하루를 3D로', url: '/projects/3d-page/portfoilo/', same: true },
    { title: '블로그',           cat: 'go', desc: 'blog.taeksoolee.com',         url: 'https://blog.taeksoolee.com' },
    { title: '연락하기',         cat: 'go', desc: '문의 폼으로 이동',            url: '#contact', same: true },
    { title: '단축키 보기',      cat: 'go', desc: '? 키로도 열려요',             run: function () { openKeys(); } },
  ];

  var PROJECTS = [
    { title: 'AI Workflow',        url: 'https://taeksoolee.github.io/ai-workflow/',      cat: 'productivity', desc: 'AI 에이전트 설정 통합 CLI' },
    { title: '온새미로 UI',        url: 'https://www.npmjs.com/package/onsaemiro',  cat: 'productivity', desc: '소스를 복사해 쓰는 Vue 디자인 시스템' },
    { title: 'render-box',         url: 'https://github.com/taeksoolee/render-box', cat: 'productivity', desc: 'AI로 만든 HTML 시안 공유 도구' },
    { title: 'Evcaro',             url: 'https://evcaro.taeksoolee.com',            cat: 'life',  desc: '지역별 전기차 보조금 현황' },
    { title: 'JumpFit',            url: 'https://jumpfit.taeksoolee.com',           cat: 'productivity',  desc: '트램펄린 센터 회원 앱 제작 샘플(데모 체험)' },
    { title: 'Hedge Escape',       url: 'https://hedge-escape.taeksoolee.com',      cat: 'game', desc: '3D 생울타리 미로 탈출 게임' },
    { title: 'Mounted Chess',      url: '/projects/mounted-chess/',                 cat: 'game', desc: '고른 말에 직접 타고 싸우는 체스' },
    { title: '포켓북',             url: 'https://pokebook.taeksoolee.com',          cat: 'game', desc: '포켓몬 챔피언스 배틀 도감' },
    { title: 'Clock Pet',          url: 'https://clock-pet.taeksoolee.com',         cat: 'life', desc: '초 단위 시계와 고양이 PWA' },
    { title: 'Traveler',           url: 'https://traveler.taeksoolee.com',          cat: 'life',  desc: '여행 일정·예약·기록 저널' },
    { title: '눈썰미 탐정',        url: 'https://eagle-eye.taeksoolee.com',         cat: 'game',  desc: 'AI가 만드는 틀린 그림 찾기 (웹 알파)' },
    { title: 'sync-tmp',           url: 'https://sync-tmp.taeksoolee.com',          cat: 'productivity', desc: 'tmp/ 맥락 동기화 MCP 서버' },
    { title: 'Background Remover', url: '/projects/background-remover-app/',        cat: 'productivity',  desc: 'AI 온디바이스 배경 제거' },
    { title: '3D Tetris',          url: 'https://3d-tetris.taeksoolee.com',         cat: 'game', desc: 'WebRTC 멀티플레이 3D 테트리스' },
    { title: '시장가장',            url: 'https://sijangajang.taeksoolee.com',       cat: 'life',  desc: '시장 물가 기록·비교 앱' },
    { title: '하루의 태양',        url: '/projects/3d-page/portfoilo/',             cat: 'lab', desc: '태양광 컨셉 3D 스크롤 포트폴리오' },
    { title: 'Mobile Template',    url: '/projects/mobile-app-template/home.html',  cat: 'lab',   desc: '모바일 앱 UI 템플릿' },
    { title: 'Profile Card',       url: '/projects/profile-card/',                  cat: 'lab',   desc: '인터랙티브 프로필 카드' },
    { title: 'PDF Converter',      url: '/projects/pdf-convert/',                   cat: 'productivity', desc: '이미지 → PDF 변환' },
    { title: 'Color Picker',       url: '/projects/tools/color-picker.html',        cat: 'productivity', desc: 'RGB ↔ Hex 변환기' },
    { title: 'Digital Clock',      url: '/projects/digital-clock/',                 cat: 'life', desc: '실시간 디지털 시계' },
    { title: 'Image Services',     url: '/projects/image-services/imgbb.html',      cat: 'productivity', desc: 'ImgBB 이미지 업로드' },
    { title: 'Pokemon Explorer',   url: '/projects/pokemon/',                       cat: 'lab', desc: 'PokeAPI 포켓몬 탐색기' },
    { title: 'With Speech',        url: '/projects/with-speech/',                   cat: 'lab', desc: '음성 명령 텍스트 리더' },
    { title: 'Scroll Snap',        url: '/projects/scroll-snap/',                   cat: 'lab', desc: 'CSS 스크롤 스냅 데모' },
    { title: 'Music Synth',        url: '/projects/music/',                         cat: 'lab', desc: '웹 신시사이저' },
    { title: 'Cursor Eyes',        url: '/projects/cursor-eyes/',                   cat: 'lab', desc: '마우스 추적 눈 효과' },
    { title: 'Vibe Coding',        url: '/projects/vibe-coding/firework.html',      cat: 'game',  desc: '파티클 폭죽 & 테트리스' },
    { title: 'White Day Candy',    url: '/projects/my-gifts/white-day-candy.html',  cat: 'lab',  desc: '화이트데이 캔디 페이지' },
    { title: 'Boo Snot',           url: '/projects/boo_snot/',                      cat: 'lab',  desc: '캐릭터 루프 애니메이션' },
  ];

  // 대표 카드 탭과 같은 분류
  var CATS = [
    { key: 'all',          label: '전체' },
    { key: 'go',           label: '바로 가기' },
    { key: 'productivity', label: '생산성' },
    { key: 'life',         label: '생활' },
    { key: 'game',         label: '게임' },
    { key: 'lab',          label: '기록·실험' },
  ];
  var CAT_LABEL = {};
  CATS.forEach(function (c) { CAT_LABEL[c.key] = c.label; });

  // 한글 초성 검색 — 'ㅅㅈㄱㅈ' 로 '시장가장' 을 찾는다
  var CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  function chosung(str) {
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      out += (c >= 0xAC00 && c <= 0xD7A3) ? CHO[Math.floor((c - 0xAC00) / 588)] : str[i];
    }
    return out;
  }

  var openPalette = function () {};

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
      var choOnly = /^[ㄱ-ㅎ\s]+$/.test(q);
      var qc = q.replace(/\s+/g, '');
      // 검색어가 없을 땐 프로젝트만, 있을 땐 바로 가기도 함께
      var pool = (q || state.cat === 'go') ? ACTIONS.concat(PROJECTS) : PROJECTS;
      return pool.filter(function (p) {
        var okCat = state.cat === 'all' || p.cat === state.cat;
        var hay = (p.title + ' ' + p.desc).toLowerCase();
        var okQ = !q || hay.indexOf(q) !== -1 || (choOnly && chosung(hay).replace(/\s+/g, '').indexOf(qc) !== -1);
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
        a.href = p.url || '#';
        if (!p.same && !p.run) { a.target = '_blank'; a.rel = 'noopener'; }
        a.id = 'palette-item-' + i;

        var mark = document.createElement('span');
        mark.className = 'mini-list__mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = p.cat === 'go' ? '→' : Array.from(p.title)[0].toUpperCase();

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
        a.addEventListener('click', function (e) {
          if (p.run) { e.preventDefault(); close(); p.run(); return; }
          close();
        });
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
    openPalette = open;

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
        var it = state.items[idx];
        close();
        if (it.run) it.run();
        else if (it.same && it.url.charAt(0) === '#') goTo(it.url.slice(1));
        else if (it.same) location.href = it.url;
        else window.open(it.url, '_blank', 'noopener');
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

  /* ── 짧은 알림 ── */
  var toastTimer = 0;
  function toast(msg) {
    var el = document.querySelector('[data-toast]');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 1800);
  }

  /* ── 복사 ── data-copy 가 붙은 버튼은 어디에 있든 누르면 그 값을 복사한다 */
  function copyText(text, btn) {
    function done() {
      toast('복사했어요 · ' + text);
      if (btn && btn.classList.contains('copy')) {
        btn.classList.add('is-copied');
        setTimeout(function () { btn.classList.remove('is-copied'); }, 1600);
      }
    }
    function fallback() {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('복사하지 못했어요'); }
      t.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  function initCopy() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-copy]');
      if (!b) return;
      e.preventDefault();
      copyText(b.getAttribute('data-copy'), b);
      var pop = b.closest('[popover]');
      if (pop && pop.hidePopover) pop.hidePopover();
    });
  }

  /* ── 지금 서울의 해 ──
     해 위치는 NOAA 간이식(적위·균시차·시간각)으로 직접 계산한다.
     일사량·기온만 Open-Meteo 에서 받고, 못 받으면 그 두 줄을 숨긴 채로 둔다. */
  var SEOUL = { lat: 37.5665, lon: 126.978 };
  var RAD = Math.PI / 180;
  function seoulNow() {
    var d = new Date();
    var k = new Date(d.getTime() + 9 * 3600e3); // UTC 필드로 읽으면 서울 시각
    var doy = Math.floor((Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - Date.UTC(k.getUTCFullYear(), 0, 0)) / 864e5);
    return { h: k.getUTCHours() + k.getUTCMinutes() / 60 + k.getUTCSeconds() / 3600, doy: doy, k: k };
  }
  function solar(doy, h) {
    var g = 2 * Math.PI / 365 * (doy - 1 + (h - 12) / 24);
    var decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); // 분
    var lat = SEOUL.lat * RAD;
    var ha = ((h * 60 + eqt + 4 * SEOUL.lon - 540) / 4 - 180) * RAD;
    var cosZ = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
    var elev = 90 - Math.acos(Math.max(-1, Math.min(1, cosZ))) / RAD;
    var cosH0 = (Math.sin(-0.833 * RAD) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
    var H0 = Math.acos(Math.max(-1, Math.min(1, cosH0))) / RAD;
    var noon = (720 - 4 * SEOUL.lon - eqt + 540) / 60;
    return { elev: elev, rise: noon - H0 / 15, set: noon + H0 / 15 };
  }
  function hhmm(h) {
    var m = Math.round(h * 60);
    return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  // 날씨 코드(WMO) → 글자와 아이콘 종류
  function wxInfo(code, isDay) {
    var c = Number(code);
    if (c === 0) return { t: '맑음', i: isDay ? 'sun' : 'moon' };
    if (c === 1) return { t: '대체로 맑음', i: isDay ? 'sun' : 'moon' };
    if (c === 2) return { t: '구름 조금', i: isDay ? 'partly' : 'cloud' };
    if (c === 3) return { t: '흐림', i: 'cloud' };
    if (c === 45 || c === 48) return { t: '안개', i: 'fog' };
    if (c >= 51 && c <= 57) return { t: '이슬비', i: 'rain' };
    if (c >= 61 && c <= 67) return { t: '비', i: 'rain' };
    if (c >= 71 && c <= 77) return { t: '눈', i: 'snow' };
    if (c >= 80 && c <= 82) return { t: '소나기', i: 'rain' };
    if (c === 85 || c === 86) return { t: '눈 소나기', i: 'snow' };
    if (c >= 95) return { t: '뇌우', i: 'storm' };
    return { t: '', i: 'cloud' };
  }

  // 영하는 하이픈 대신 빼기 기호(−)로
  function deg(v) { var n = Math.round(v); return (n < 0 ? '−' : '') + Math.abs(n); }

  /* ── 지금 서울 ── 시계(초 단위)와 해 뜨고 지는 시각 사이 지금 위치는 직접 계산, 날씨는 Open-Meteo */
  function initNow() {
    var box = document.querySelector('[data-now]');
    if (!box) return;
    var q = function (sel) { return box.querySelector(sel); };
    var p2 = function (v) { return String(v).padStart(2, '0'); };
    var clockEl = q('[data-now-clock]');

    function day() {
      var n = seoulNow();
      var s = solar(n.doy, 12);
      q('[data-now-rise]').textContent = hhmm(s.rise);
      q('[data-now-set]').textContent = hhmm(s.set);
      var t = (n.h - s.rise) / (s.set - s.rise);
      var up = t >= 0 && t <= 1;
      var pos = Math.max(0, Math.min(1, t));
      q('[data-now-fill]').style.width = (pos * 100).toFixed(1) + '%';
      q('[data-now-sun]').style.left = (pos * 100).toFixed(1) + '%';
      box.classList.toggle('is-night', !up);
      document.documentElement.classList.toggle('sky-night', !up);
      // 하늘 장면(now-sky.js)이 읽는 값 — 해 높이(도), 낮이면 해 뜸→해 짐 사이 위치, 밤이면 해 짐→해 뜸 사이 위치(0~1)
      var night = 24 - (s.set - s.rise);
      box.dataset.sunElev = solar(n.doy, n.h).elev.toFixed(2);
      box.dataset.night = up ? '0' : '1';
      box.dataset.phase = (up ? pos : ((n.h >= s.set ? n.h - s.set : n.h + 24 - s.set) / night)).toFixed(4);
      var left = up ? s.set - n.h : (n.h < s.rise ? s.rise - n.h : s.rise + 24 - n.h);
      var hh = Math.floor(left), mm = Math.round((left - hh) * 60);
      q('[data-now-left]').textContent = (up ? '해 지기까지 ' : '해 뜨기까지 ') + (hh ? hh + '시간 ' : '') + mm + '분';
    }
    function tick() {
      var n = seoulNow();
      clockEl.textContent = p2(n.k.getUTCHours()) + ':' + p2(n.k.getUTCMinutes()) + ':' + p2(n.k.getUTCSeconds());
      if (n.k.getUTCSeconds() === 0) day();
      setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    }
    day();
    tick();

    function weather() {
      if (!window.fetch) { q('[data-now-range]').textContent = ''; unskel(box); return; }
      getJSON('https://api.open-meteo.com/v1/forecast?latitude=37.57&longitude=126.98&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m,cloud_cover,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=1&wind_speed_unit=ms')
        .then(function (j) {
          var c = j.current, d = j.daily;
          if (!c || typeof c.temperature_2m !== 'number') return Promise.reject();
          var w = wxInfo(c.weather_code, c.is_day === 1);
          unskel(box);
          // 하늘 장면이 읽는 날씨 — 종류(sun·moon·partly·cloud·fog·rain·snow·storm)·구름 양(%)·바람(m/s)
          box.dataset.wx = w.i;
          box.dataset.cloud = String(typeof c.cloud_cover === 'number' ? c.cloud_cover : (w.i === 'partly' ? 40 : w.i === 'sun' || w.i === 'moon' ? 5 : 85));
          box.dataset.wind = String(c.wind_speed_10m);
          q('[data-now-temp]').textContent = deg(c.temperature_2m);
          q('[data-now-desc]').textContent = w.t;
          var range = '체감 ' + deg(c.apparent_temperature) + '°';
          if (d && d.temperature_2m_max) range += ' · 최고 ' + deg(d.temperature_2m_max[0]) + '° / 최저 ' + deg(d.temperature_2m_min[0]) + '°';
          q('[data-now-range]').textContent = range;
          q('[data-now-hum]').textContent = Math.round(c.relative_humidity_2m) + '%';
          q('[data-now-wind]').textContent = c.wind_speed_10m.toFixed(1) + ' m/s';
          q('[data-now-pop]').textContent = (d && d.precipitation_probability_max ? d.precipitation_probability_max[0] : 0) + '%';
        })
        .catch(function () {
          if (box.dataset.wx) return;
          q('[data-now-range]').textContent = '날씨를 불러오지 못했어요';
          unskel(box);
        });
    }
    weather();
    setInterval(weather, 15 * 60 * 1000);
  }

  /* ── 지금 서울 카드 기울이기 ── 마우스를 따라 살짝 기울고 빛이 비친다.
     기운 정도(-1~1)는 data-tilt-x·y 로도 남겨 3D 하늘(now-sky.js)이 층마다 다르게 움직이게 한다(깊이감).
     마우스가 없는 화면과 움직임 줄이기에서는 끈다. */
  function initNowTilt() {
    var box = document.querySelector('[data-now]');
    if (!box || reduceMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    function step() {
      cx += (tx - cx) * 0.14;
      cy += (ty - cy) * 0.14;
      box.style.setProperty('--ry', (cx * 6).toFixed(2) + 'deg');
      box.style.setProperty('--rx', (-cy * 5).toFixed(2) + 'deg');
      box.style.setProperty('--gx', ((cx + 1) * 50).toFixed(1) + '%');
      box.style.setProperty('--gy', ((cy + 1) * 50).toFixed(1) + '%');
      box.dataset.tiltX = cx.toFixed(3);
      box.dataset.tiltY = cy.toFixed(3);
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(step) : 0;
    }
    function go() { if (!raf) raf = requestAnimationFrame(step); }
    box.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = box.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      box.classList.add('is-tilting');
      go();
    });
    box.addEventListener('pointerleave', function () {
      tx = 0; ty = 0;
      box.classList.remove('is-tilting');
      go();
    });
  }

  /* ── 숫자 칸 실제 값 ── 못 받으면 마크업 값 그대로 */
  function setCount(el, n) {
    if (!el) return;
    el.setAttribute('data-count', String(n));
    el.textContent = n.toLocaleString('ko-KR');
  }
  // 스켈레톤 끄기 — 값이 들어왔거나 못 받게 됐을 때
  function unskel(el) {
    if (!el) return;
    el.removeAttribute('data-skel');
    el.removeAttribute('aria-busy');
  }
  function getJSON(url) {
    return fetch(url).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); });
  }
  function initNpm() {
    var cnt = document.querySelector('[data-npm-count]');
    var dl = document.querySelector('[data-npm-dl]');
    var note = document.querySelector('[data-npm-dl-note]');
    if (!cnt || !dl || !window.fetch) { if (dl) dl.closest('.stat').hidden = true; return; }
    getJSON('https://registry.npmjs.org/-/v1/search?text=maintainer:taeksoolee&size=50')
      .then(function (j) {
        var names = (j.objects || []).map(function (o) { return o.package.name; });
        if (!names.length) return Promise.reject();
        setCount(cnt, names.length);
        // 스코프 패키지는 묶어서 물을 수 없어 하나씩
        return Promise.all(names.map(function (n) {
          return getJSON('https://api.npmjs.org/downloads/point/last-month/' + n).catch(function () { return null; });
        })).then(function (rs) {
          var total = rs.reduce(function (sum, r) { return sum + ((r && r.downloads) || 0); }, 0);
          setCount(dl, total);
          dl.dataset.loaded = '1';
          unskel(dl.parentNode);
          if (note) note.textContent = '최근 30일 · 패키지 ' + names.length + '개 합계';
        });
      })
      .catch(function () {
        if (!dl.dataset.loaded) dl.closest('.stat').hidden = true; // 숫자 올라가기가 '-' 를 0 으로 바꿨을 수 있어 글자로 보지 않는다
        unskel(dl.parentNode);
      });
  }
  function initLive() {
    var box = document.querySelector('[data-live]');
    if (!box) return;
    if (!window.fetch || !('IntersectionObserver' in window)) { box.hidden = true; return; }
    // CORS 를 허용하는 곳은 응답 시간까지, 아닌 곳은 연결되는지만(no-cors) 본다
    var targets = [
      { name: 'API', url: 'https://pocketbase.taeksoolee.com/api/health', cors: true },
      { name: '동기화', url: 'https://sync-tmp.taeksoolee.com/health', cors: false },
    ];
    function ping(t) {
      var t0 = performance.now();
      return fetch(t.url, { mode: t.cors ? 'cors' : 'no-cors', cache: 'no-store' })
        .then(function (r) { return { ok: t.cors ? r.ok : true, ms: Math.round(performance.now() - t0) }; })
        .catch(function () { return { ok: false }; });
    }
    var io = new IntersectionObserver(function (entries, obs) {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      Promise.all(targets.map(ping)).then(function (rs) {
        box.textContent = '';
        rs.forEach(function (r, i) {
          var span = document.createElement('span'), dotEl = document.createElement('i');
          if (r.ok) dotEl.className = 'is-up';
          span.appendChild(dotEl);
          span.appendChild(document.createTextNode(targets[i].name + ' ' + (r.ok ? (targets[i].cors ? r.ms + 'ms' : '응답 중') : '응답 없음')));
          box.appendChild(span);
        });
        unskel(box);
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(box.closest('.stat'));
  }

  /* ── GitHub 지난 1년 ── 화면 가까이 오면 받아 온다 */
  function initGithub() {
    var card = document.querySelector('[data-gh]');
    if (!card || !window.fetch || !('IntersectionObserver' in window)) return;
    // 받아 오기 전엔 같은 크기의 빈 격자(53주 × 7일)를 스켈레톤으로 — 받아 와도 카드 높이가 그대로다
    var grid = card.querySelector('[data-gh-grid]');
    var ph = document.createDocumentFragment();
    for (var k = 0; k < 53 * 7; k++) ph.appendChild(document.createElement('i'));
    grid.appendChild(ph);
    card.setAttribute('data-skel', '');
    card.hidden = false;
    var io = new IntersectionObserver(function (entries, obs) {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      getJSON('https://github-contributions-api.jogruber.de/v4/taeksoolee?y=last').then(function (j) {
        var days = j.contributions || [];
        if (!days.length) return Promise.reject();
        var frag = document.createDocumentFragment();
        var pad = new Date(days[0].date + 'T00:00:00').getDay(); // 첫 줄을 일요일부터
        for (var i = 0; i < pad; i++) { var e = document.createElement('i'); e.style.visibility = 'hidden'; frag.appendChild(e); }
        var total = 0;
        days.forEach(function (d) {
          var c = document.createElement('i');
          c.setAttribute('data-l', String(d.level || 0));
          c.title = d.date + ' · ' + d.count + '번';
          total += d.count;
          frag.appendChild(c);
        });
        grid.textContent = '';
        grid.appendChild(frag);
        unskel(card);
        card.querySelector('[data-gh-total]').textContent = ((j.total && j.total.lastYear) || total).toLocaleString('ko-KR');
        card.hidden = false;
        grid.scrollLeft = grid.scrollWidth; // 좁은 화면에선 최근 쪽이 보이게
      }).catch(function () {
        unskel(card);
        card.querySelector('[data-gh-total]').textContent = '–';
        card.querySelector('.gh__note').textContent = 'GitHub 활동을 불러오지 못했어요';
      });
    }, { rootMargin: '400px 0px' });
    io.observe(document.getElementById('about'));
  }

  /* ── 바닥글: 마지막 수정 ── */
  function initUpdated() {
    var el = document.querySelector('[data-last-commit]');
    if (!el) return;
    if (!window.fetch) { el.hidden = true; return; }
    function show(c) {
      var mins = Math.max(0, Math.round((Date.now() - new Date(c.date).getTime()) / 60000));
      var rel = mins < 2 ? '방금' : mins < 60 ? mins + '분 전' : mins < 1440 ? Math.round(mins / 60) + '시간 전' : Math.round(mins / 1440) + '일 전';
      var a = document.createElement('a');
      a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = rel + ' 고침';
      el.textContent = '';
      el.appendChild(a);
      el.appendChild(document.createTextNode(' · ' + (c.msg.length > 36 ? c.msg.slice(0, 36) + '…' : c.msg)));
      unskel(el);
    }
    try { var cached = JSON.parse(sessionStorage.getItem('last-commit') || 'null'); if (cached) return show(cached); } catch (e) {}
    getJSON('https://api.github.com/repos/taeksoolee/taeksoolee.github.io/commits?per_page=1').then(function (j) {
      if (!j[0]) return Promise.reject();
      var c = { date: j[0].commit.committer.date, msg: j[0].commit.message.split('\n')[0], url: j[0].html_url };
      try { sessionStorage.setItem('last-commit', JSON.stringify(c)); } catch (e) {}
      show(c);
    }).catch(function () {
      // 못 받아도 줄을 숨기지 않는다(맨 아래가 짧아지며 밀리지 않게) — 수정 기록 링크로 대신
      var a = document.createElement('a');
      a.href = 'https://github.com/taeksoolee/taeksoolee.github.io/commits/master';
      a.target = '_blank'; a.rel = 'noopener';
      a.textContent = '수정 기록 보기';
      el.textContent = '';
      el.appendChild(a);
      unskel(el);
    });
  }

  /* ── 카드 업데이트 날짜 ──
     마크업 날짜는 scripts/project-dates.mjs 가 로컬 git 으로 채운 값.
     공개 저장소는 GitHub 에서 더 최신 시각을 받으면 바꿔 쓴다(비공개는 그대로). */
  function initProjectDates() {
    var cards = document.querySelectorAll('.project[data-repo]');
    if (!cards.length || !window.fetch) return;
    function p2(v) { return String(v).padStart(2, '0'); }
    function label(iso) {
      var k = new Date(new Date(iso).getTime() + 9 * 3600e3);
      return k.getUTCFullYear() + '.' + p2(k.getUTCMonth() + 1) + '.' + p2(k.getUTCDate()) + ' ' + p2(k.getUTCHours()) + ':' + p2(k.getUTCMinutes());
    }
    function apply(map) {
      cards.forEach(function (c) {
        var iso = map[c.getAttribute('data-repo')];
        var t = c.querySelector('.project__time');
        if (!iso || !t || new Date(iso) <= new Date(c.getAttribute('data-updated') || 0)) return;
        c.setAttribute('data-updated', iso);
        t.setAttribute('datetime', iso);
        t.textContent = label(iso);
      });
    }
    try { var cached = JSON.parse(sessionStorage.getItem('repo-dates') || 'null'); if (cached) return apply(cached); } catch (e) {}
    Promise.all([
      getJSON('https://api.github.com/users/taeksoolee/repos?per_page=100&sort=pushed').catch(function () { return []; }),
      getJSON('https://api.github.com/repos/taeksoolee/taeksoolee.github.io/commits?path=projects/3d-page&per_page=1').catch(function () { return []; }),
      getJSON('https://api.github.com/repos/taeksoolee/taeksoolee.github.io/commits?path=projects/mounted-chess&per_page=1').catch(function () { return []; }),
    ]).then(function (rs) {
      var map = {};
      rs[0].forEach(function (r) { map[r.name] = r.pushed_at; });
      if (rs[1][0]) map['taeksoolee.github.io:projects/3d-page'] = rs[1][0].commit.committer.date;
      if (rs[2][0]) map['taeksoolee.github.io:projects/mounted-chess'] = rs[2][0].commit.committer.date;
      try { sessionStorage.setItem('repo-dates', JSON.stringify(map)); } catch (e) {}
      apply(map);
    });
  }

  /* ── 단축키 ── 입력칸에 있을 땐 무시. 한글 자판에서도 되도록 e.code 로 본다 */
  function openKeys() {
    var d = document.getElementById('keys-dialog');
    if (d && !d.open && typeof d.showModal === 'function') d.showModal();
  }
  function initShortcuts() {
    var keys = document.getElementById('keys-dialog');
    document.querySelectorAll('[data-open-keys]').forEach(function (b) { b.addEventListener('click', openKeys); });
    var gAt = 0;
    window.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      var help = e.key === '?' || (e.code === 'Slash' && e.shiftKey);
      if (help) { e.preventDefault(); if (keys && keys.open) keys.close(); else openKeys(); return; }
      if (document.querySelector('dialog[open]')) return;
      if (e.code === 'Slash') { e.preventDefault(); openPalette(); return; }
      if (e.code === 'KeyE') { copyText(EMAIL); return; }
      if (e.code === 'KeyG') { gAt = Date.now(); return; }
      if (Date.now() - gAt < 900) {
        var id = { KeyA: 'about', KeyW: 'projects', KeyC: 'contact' }[e.code];
        gAt = 0;
        var el = id && document.getElementById(id);
        if (el) { e.preventDefault(); goTo(id); }
      }
    });
  }

  /* ── 대표 카드 분류 탭 ── 고른 분류는 주소(#projects/life)에 남긴다 */
  function initProjectTabs() {
    var box = document.querySelector('[data-ptabs]');
    var list = document.querySelector('.projects');
    if (!box || !list) return;
    var items = Array.prototype.slice.call(list.children);
    var btns = Array.prototype.slice.call(box.querySelectorAll('[data-pcat]'));
    btns.forEach(function (b) {
      var k = b.getAttribute('data-pcat');
      var n = String(k === 'all' ? items.length : items.filter(function (li) { return li.getAttribute('data-cat') === k; }).length);
      b.querySelector('span').textContent = n;
      // 소개 카드의 관심 분야 버튼에도 같은 개수
      document.querySelectorAll('[data-pcount="' + k + '"]').forEach(function (el) { el.textContent = n; });
    });
    function apply(cat, remember) {
      if (!box.querySelector('[data-pcat="' + cat + '"]')) cat = 'all';
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pcat') === cat ? 'true' : 'false'); });
      items.forEach(function (li) {
        var show = cat === 'all' || li.getAttribute('data-cat') === cat;
        li.hidden = !show;
        if (!show) return;
        li.classList.add('is-in'); // 등장 연출을 기다리지 않고 바로 보이게
        li.classList.remove('is-entering');
        if (!reduceMotion && remember) { void li.offsetWidth; li.classList.add('is-entering'); }
      });
      if (remember && history.replaceState) history.replaceState(null, '', cat === 'all' ? '#projects' : '#projects/' + cat);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { apply(b.getAttribute('data-pcat'), true); }); });
    nav.selectCategory = function (cat) { apply(cat, true); }; // 소개 카드의 #projects/<분류> 링크가 쓴다
    box.hidden = false;
    // 분류 주소(#projects/<분류>)로 들어오거나, 주소창에서 해시만 바꿨을 때 — 그 분류를 고르고 만든 것들로 바로
    function fromHash(delay) {
      var m = location.hash.match(/^#projects\/(\w+)/);
      if (!m) return;
      apply(m[1], false);
      setTimeout(function () { goTo('projects', { smooth: false, hash: false }); }, delay);
    }
    fromHash(60);
    window.addEventListener('hashchange', function () { fromHash(0); });
  }

  /* ── 페이지 안 이동 ──
     목차·버튼·단축키·검색 창의 #링크를 모두 여기서 처리한다.
     - 스크롤 위치를 직접 계산해 옮긴다. 브라우저 기본 앵커 이동은 목표 요소의 '지금 위치'로 계산하는데,
       '처음'(#top)은 화면 위에 붙어 다니는 상단 바(position: sticky)라 늘 거의 보이는 것으로 보고 조금씩만 올라갔다.
     - 주소는 replaceState 로만 바꾼다 — 여러 번 눌러도 뒤로 가기 기록이 쌓이지 않고, 스크롤로 바뀌는 주소와 같은 방식이다.
     - 옮기는 동안과 도착한 뒤에는 목차 표시를 누른 섹션에 고정한다. 사용자가 직접 스크롤하면 다시 화면을 따라간다
       (짧은 섹션을 눌렀는데 화면 가운데가 다음 섹션에 걸려 엉뚱한 항목이 켜지는 일 없게).
     - 옮기는 사이 위쪽 높이가 바뀌면(이미지 등) 멈춘 뒤 한 번 더 맞춘다. */
  var nav = { lock: null, onLock: null, onUnlock: null };
  var TOP_IDS = { top: 1, hero: 1 };

  function replaceHash(hash) {
    if (!history.replaceState || hash === location.hash) return;
    history.replaceState(history.state, '', location.pathname + location.search + hash);
  }
  // 그 섹션의 주소 — 맨 위는 해시 없음, 만든 것들은 골라 둔 분류(#projects/<분류>)를 유지
  function hashFor(id) {
    if (TOP_IDS[id]) return '';
    if (id === 'projects' && /^#projects\//.test(location.hash)) return location.hash;
    return '#' + id;
  }
  function targetTop(id) {
    if (TOP_IDS[id]) return 0;
    var el = document.getElementById(id);
    if (!el) return null;
    var pad = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0; // 상단 바에 가리지 않게
    var max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(max, Math.round(el.getBoundingClientRect().top + window.scrollY - pad)));
  }
  // 스크롤이 멈추면 한 번 부른다(scrollend 가 없으면 위치가 두 번 연속 같을 때)
  function whenSettled(fn) {
    var last = -1, still = 0, done = false;
    function finish() { if (!done) { done = true; window.removeEventListener('scrollend', finish); fn(); } }
    if ('onscrollend' in window) window.addEventListener('scrollend', finish, { once: true });
    (function poll() {
      if (done) return;
      var y = Math.round(window.scrollY);
      still = y === last ? still + 1 : 0;
      last = y;
      if (still >= 3) finish(); else setTimeout(poll, 100);
    })();
  }
  function goTo(id, opts) {
    opts = opts || {};
    var top = targetTop(id);
    if (top === null) return false;
    nav.lock = id;
    if (nav.onLock) nav.onLock(id);
    if (opts.hash !== false) replaceHash(hashFor(id));
    window.scrollTo({ top: top, behavior: opts.smooth === false || reduceMotion ? 'auto' : 'smooth' });
    whenSettled(function () {
      if (nav.lock !== id) return; // 그 사이 사용자가 움직였거나 다른 곳을 눌렀다
      var again = targetTop(id);
      if (again !== null && Math.abs(window.scrollY - again) > 2) window.scrollTo({ top: again, behavior: 'auto' });
      if (opts.focus && !TOP_IDS[id]) { // 키보드로 눌렀으면 그 섹션으로 초점도 옮긴다
        var el = document.getElementById(id);
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        el.focus({ preventScroll: true });
      }
    });
    return true;
  }
  function initInPageNav() {
    // 사용자가 직접 스크롤하면 고정을 푼다
    function unlock() {
      if (!nav.lock) return;
      nav.lock = null;
      if (nav.onUnlock) nav.onUnlock();
    }
    var SCROLL_KEYS = { ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1, ' ': 1 };
    window.addEventListener('wheel', unlock, { passive: true });
    window.addEventListener('touchmove', unlock, { passive: true });
    window.addEventListener('keydown', function (e) { if (SCROLL_KEYS[e.key]) unlock(); });
    window.addEventListener('pointerdown', function (e) { if (!(e.target.closest && e.target.closest('a[href^="#"]'))) unlock(); });

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('skip-link')) return; // 건너뛰기 링크는 브라우저 기본 동작(초점 이동)을 쓴다
      var id = decodeURIComponent(a.getAttribute('href').slice(1));
      var cat = id.match(/^projects\/(\w+)$/); // #projects/<분류> — 그 분류 탭을 고르고 만든 것들로
      if (cat && nav.selectCategory) { e.preventDefault(); nav.selectCategory(cat[1]); goTo('projects', { focus: e.detail === 0 }); return; }
      if (!id || (!TOP_IDS[id] && !document.getElementById(id))) return;
      e.preventDefault();
      goTo(id, { focus: e.detail === 0 });
    });
  }

  /* ── 이 페이지 목차 — 화면 가운데 걸친 섹션을 표시하고 주소 해시도 맞춘다 ──
     해시는 replaceState 로만 바꾼다. 맨 위(처음)는 해시를 뺀다.
     해시 주소로 들어오면 사용자가 직접 움직이기 전까지는 주소를 바꾸지 않는다. */
  function initToc() {
    var links = document.querySelectorAll('[data-toc]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('data-toc')] = a; });
    function mark(id) {
      links.forEach(function (a) {
        var on = a === byId[id];
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    var ready = false, seen = 'hero';
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) {
      window.addEventListener(t, function () { ready = true; }, { once: true, passive: true });
    });
    function follow(id) {
      seen = id;
      if (nav.lock) return; // 누른 곳으로 옮기는 중 — 표시는 누른 섹션에 고정
      mark(id);
      if (ready) replaceHash(hashFor(id));
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) follow(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    nav.onLock = function (id) { mark(TOP_IDS[id] ? 'hero' : byId[id] ? id : seen); };
    nav.onUnlock = function () { follow(seen); };
    mark('hero');
  }

  /* ── 로고 우클릭 메뉴 ── */
  function initLogoMenu() {
    var menu = document.getElementById('logo-menu');
    var logo = document.querySelector('.site-logo');
    if (!menu || !logo || typeof menu.showPopover !== 'function') return;
    logo.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      menu.style.left = Math.min(e.clientX, window.innerWidth - 230) + 'px';
      menu.style.top = Math.min(e.clientY, window.innerHeight - 200) + 'px';
      menu.showPopover();
      var first = menu.querySelector('a, button');
      if (first) first.focus();
    });
  }

  /* ── 개발자 도구 콘솔 인사 ── */
  function greet() {
    try {
      console.log('%c이택수 · taeksoolee.github.io%c  소스 https://github.com/taeksoolee/taeksoolee.github.io · ' + EMAIL,
        'font: 700 13px Pretendard, sans-serif', 'font: 12px sans-serif; color: #6b7684');
    } catch (e) {}
  }

  /* ── 바닥글 연도 ── */
  function initYear() {
    var y = document.querySelector('[data-year]');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  function boot() {
    root.classList.add('home-ready'); // 스켈레톤 안전장치(6초 뒤 끄기)를 끈다 — 이제 home.js 가 직접 뗀다
    initReveal();
    initCountUp();
    initPalette();
    initContact();
    initCopy();
    initNow();
    initNowTilt();
    initNpm();
    initLive();
    initGithub();
    initUpdated();
    initProjectDates();
    initShortcuts();
    initInPageNav();
    initToc();
    initProjectTabs();
    initLogoMenu();
    greet();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
