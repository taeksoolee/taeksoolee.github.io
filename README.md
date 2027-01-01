# taeksoolee.github.io

프론트엔드 개발자 이택수의 포트폴리오 및 개인 프로젝트 저장소입니다.

🌐 **[taeksoolee.github.io](https://taeksoolee.github.io)**

---

## 메인 포트폴리오

**`/`** — 빌드 없이 손으로 쓴 HTML · CSS · JS 포트폴리오. 밝고 단순한 화면에 내용이 바로 보이도록 만들었습니다.

| 스택 | |
|---|---|
| 마크업 | 순수 HTML — 내용을 `index.html` 에 직접 적어 JS 없이도 전부 보임 |
| 스타일 | 직접 쓴 CSS — 공용 `assets/css/base.css` + 메인 전용 `assets/css/home.css` |
| 스크립트 | 순수 JS 한 파일 (`assets/js/home.js`, 라이브러리 없음) |
| 폰트 | Pretendard (Variable, dynamic subset) |
| 아이콘 | 인라인 SVG |

**주요 기능**
- 밝은 화면 하나로만 보여 줌(다크 모드 없음, 색 변수는 `base.css`)
- 소개 · GitHub 지난 1년 · 숫자로 보면 · 만든 것들(본업 해줌V + 대표 12개 + 그 밖의 작업) · 연락하기 구성
- 대표 카드 분류 탭(전체·생산성·생활·게임·기록·실험, 주소 `#projects/<분류>` 로 공유), 카드는 최신 업데이트 순, 카드마다 업데이트 날짜·시각 — `node scripts/project-dates.mjs` 로 날짜 갱신과 정렬
- 첫 화면 "지금 서울" 카드: 초 단위 서울 시계, 날씨(기온·체감·최고/최저·습도·바람·강수 확률·구름 양, Open-Meteo), 해 뜨고 지는 시각과 지금 위치(NOAA 간이식으로 직접 계산). 아래에 하루의 태양(3D) 링크
  - 위쪽 하늘은 three.js(`assets/js/now-sky.js`): 실제 해 높이로 바뀌는 하늘색, 해·달의 지금 위치, 별, 구름 양·바람만큼 흐르는 구름, 비·눈·안개·번개, 먼 산과 남산타워, 밤의 도시 불빛, 해를 따라 기우는 태양광 패널. 화면에 보일 때만 초당 30장 이하, 움직임 줄이기면 멈춘 그림, WebGL 이 없으면 CSS 그라데이션. 마우스를 따라 카드가 살짝 기울고 빛이 비치며, 하늘 속 층이 깊이에 따라 다르게 움직인다(마우스 있는 화면만)
- 실제 값: npm 패키지 수·지난 30일 다운로드(npm API), 운영 서버 응답 상태, GitHub 지난 1년 활동 격자(github-contributions-api), 바닥글 마지막 수정(GitHub API). 못 받으면 마크업 값 그대로 두거나 숨김
- 검색 창 (`<dialog>`, ⌘K / Ctrl+K · `/`): 프로젝트 + 바로 가기(이메일 복사·이력서·3D·블로그·연락), 한글 초성 검색, 분류 필터, ↑↓ · Enter
- 단축키: `?` 도움말, `G A`·`G W`·`G C` 섹션 이동, `E` 이메일 복사 / 로고 우클릭 메뉴 / 이메일 복사 버튼
- 문의 폼 — PocketBase `common_contacts` 로 전송, 검증 · 허니팟 · 재시도 · 10초 쿨다운
- 첫 화면 글꼴: 첫 화면 글자가 든 Pretendard 조각 7개(92개 중 81·86~91번)를 preload 하고, 글꼴이 오기 전엔 최대 0.8초만 가렸다가 한 번에 보인다(기본 글꼴 → Pretendard 로 바뀌며 메뉴·시계가 흔들리지 않게). 첫 화면 문구를 바꾸면 조각 번호를 다시 확인
- 받아 오는 값(날씨·npm 다운로드·서버 상태·GitHub 활동·마지막 수정)은 같은 크기의 스켈레톤으로 자리를 잡아 두고 값만 바꾼다(레이아웃 밀림 없음). 못 받으면 안내 문구나 링크로 대신
- 넓은 화면 오른쪽 목차: 지금 보는 섹션을 표시하고 주소 해시(#about 등)도 따라 바꾼다(뒤로 가기 기록은 안 쌓음, 들어온 주소는 직접 스크롤하기 전까지 그대로)
- 페이지 안 이동(목차·작업 보기·단축키·검색 창)은 `goTo()` 한곳에서: 위치를 직접 계산해 부드럽게 옮기고(상단 바가 sticky 라 기본 앵커 이동은 '처음'에서 조금씩만 올라감), 옮기는 동안 목차 표시를 누른 섹션에 고정, 멈춘 뒤 위치를 한 번 더 맞춤
- 첫 화면은 연출 없이 바로 보이고, 스크롤로 새로 보이는 것만 옅은 흐림이 걷히며 떠오른다. 숫자 올라가기 (움직임 줄이기 설정이면 끔)
- 390px 폰 폭부터 데스크톱까지 반응형

---

## 프로젝트 목록

### 🎮 3D Tetris
**`/projects/3d-tetris/`**

Three.js WebGL 기반 3D 테트리스 게임.

- 7종 테트로미노 + 고스트 피스 미리보기
- 라인 클리어 시 파티클 폭발 이펙트
- 점수 시스템 및 레벨업(속도 증가)
- 소프트 드롭 / 하드 드롭 지원
- PCF 소프트 쉐도우 맵핑

**스택:** Three.js, ES6 Modules

---

### 🖼️ Background Remover App
**`/projects/background-remover-app/`**

브라우저에서 실행되는 온디바이스 AI 배경 제거 도구.

- 서버 없이 브라우저에서 직접 AI 모델 추론
- 사용 모델: `briaai/RMBG-1.4`, `Xenova/modnet`
- 드래그 앤 드롭 업로드, before/after 비교 뷰
- 처리된 이미지 다운로드

**스택:** Alpine.js, Transformers.js (Hugging Face), IndexedDB

---

### ♞ Mounted Chess
**`/projects/mounted-chess/`**

고른 말에 직접 타고 싸우는 체스. 탄 말이 잡히면 그 자리에서 지고, 킹은 원래 체스처럼 체크메이트된다.

- 객체 지향 엔진(Piece 6종 · Board · Move · ChessEngine), 캐슬링·앙파상·승격·무승부 판정, perft 검증
- 3수 앞을 보는 흑 AI(미니맥스 · 알파베타)
- 흑백 화면: 탑승 고르기, 이동 미리보기(누가 노리는지 '!'), 경고 한 줄, 기보 되짚기, 무르기
- 자세한 규칙·구조·3D 계획: `projects/mounted-chess/README.md`

**스택:** Vanilla JS(ES Modules), node:test

---

### ☀️ 하루의 태양 (3D Portfolio)
**`/projects/3d-page/portfoilo/`**

스크롤하면 새벽 5시부터 밤 9시까지 하루가 흐르고, 밤이 되면 발전소 위로 솟구쳐 한반도와 지구로 멀어지는 태양광 컨셉 3D 포트폴리오.

- 스크롤 위치 → 시각 → 해 궤도(정동→정남→정서)·하늘색·빛·카메라 위치가 함께 바뀜
- 해를 따라 동서로 도는 단축 추적식 태양광 패널, 패널 줄 그림자
- 발전소 → 변전소 → 송전선 → 도시로 흐르는 전기, 밤에는 배터리(ESS)가 방전
- 하루 발전 곡선 위로 지금 시각이 움직이는 발전량 계기판(kW·누적 kWh)
- 시간대별 글: 소개 · 해줌V · 관제 화면 · 해줌V 이전 · 퇴근하고 만든 것 · 밤 · (한반도, 글 없이 장면만) · 연락(지구)
- 21시 뒤: 발전소 바로 위로 솟구쳐 우주에서 본 같은 자리로 겹쳐 넘어가고, 밤의 한반도 → 지구 전체로. 낮밤 경계는 12월 한국 시각 기준 해 위치, 마지막엔 지구가 자전하며 도시 사이를 빛줄기 호가 잇는다
- 하늘은 GLSL 셰이더, 패널 유리 반사는 하늘로 만든 환경맵, Neutral 톤매핑, 격자 송전탑
- 장 위치를 재서 시각을 맞추고, 가만히 있으면 30fps, 움직임 줄이기 설정이면 카메라 이동 없이 장면 전환
- 글꼴: Hahmlet(제목) · Instrument Serif(시각·숫자) · Geist Mono(데이터) · Pretendard(본문)
- 지구 텍스처: NASA 공개 이미지(three.js 예제 사본, `textures/`)

**스택:** Three.js 0.170 (ES 모듈, 빌드 없음), GLSL, SVG

---

### 📱 Mobile App Template
**`/projects/mobile-app-template/`**

소셜 기반 모바일 앱 UI 템플릿. 다수의 화면으로 구성된 멀티 페이지 구조.

| 화면 | 경로 |
|---|---|
| 홈(피드) | `home.html` |
| 로그인 / 회원가입 | `login.html` |
| 프로필 | `profile.html` |
| 메시지 | `message.html` |
| 검색 | `search.html` |
| 알림 | `notification.html` |
| 글 작성 | `create.html` |

- 중첩 탐색 구조 (설정 → 보안 → 비밀번호 변경 등)
- 모바일 퍼스트 반응형 레이아웃
- 북마크, 좋아요, 최근 본 게시물 등 세부 화면 포함

**스택:** Bulma CSS, Font Awesome

---

### 🎤 With Speech
**`/projects/with-speech/`**

Web Speech API를 활용한 한국어 음성 기반 텍스트 리더.

- STT (Speech-to-Text): 한국어 `ko-KR` 음성 인식
- TTS (Text-to-Speech): 단어 단위 추적, 재개 기능
- 음성 명령: `처음부터` / `멈춰·그만` / `다시 시작·재생` / `이전·뒤로`
- 재생 속도 0.85x (명확한 발음)

**스택:** Web Speech API (SpeechRecognition, SpeechSynthesis), Vanilla JS

---

### 📄 PDF Converter
**`/projects/pdf-convert/`**

여러 이미지를 하나의 PDF로 변환하는 브라우저 내 도구.

- 복수 이미지 선택 → 이미지당 PDF 1페이지 생성
- Canvas API로 이미지 변환 후 jsPDF로 패키징
- 완성된 PDF 즉시 다운로드

**스택:** jsPDF 2.5.1, Canvas API, File API

---

### 🖼️ Image Services (ImgBB)
**`/projects/image-services/imgbb.html`**

ImgBB 이미지 호스팅 서비스 연동 업로드 도구.

- ImgBB API 키 관리 및 이미지 업로드
- 업로드 이력 IndexedDB 로컬 캐싱
- 이미지 갤러리 캐러셀, 파일명 커스터마이즈

**스택:** Alpine.js, Dexie.js (IndexedDB), ImgBB API, Pico CSS

---

### 🎵 Music Synthesizer
**`/projects/music/`**

Web Audio API 기반 간단한 신시사이저.

- 버튼 클릭으로 음표 시퀀스 재생
- C2~C5 옥타브 범위 실시간 오디오 합성

**스택:** Tone.js 14.8.49

---

### 🐾 Pokemon Explorer
**`/projects/pokemon/`**

PokéAPI 연동 포켓몬 탐색기. AngularJS SPA.

- 리스트 뷰 (페이지네이션: first / prev / next / last)
- 상세 뷰 (스프라이트 이미지, 스탯)
- 검색 및 필터 기능
- Angular Route 기반 SPA 라우팅

**스택:** AngularJS 1.8.3, Angular Route, PokéAPI v2, Tailwind CSS

---

### 👤 Profile Card
**`/projects/profile-card/`**

클릭으로 펼쳐지는 인터랙티브 프로필/연락처 카드.

- 토글 애니메이션으로 상세 정보 표시
- GitHub / 블로그 / 이메일 소셜 링크
- SVG 아이콘 포함 (Rocketpunch)

**스택:** Vanilla JS, CSS, Font Awesome

---

### 📋 Resume
**`/projects/resume/`** — 이력서 페이지. 사이트에서는 링크하지 않는다.

---

### 🎇 Vibe Coding
**`/projects/vibe-coding/`**

창의적 코딩 실험 모음.

| 파일 | 내용 |
|---|---|
| `firework.html` | 클릭 위치에서 파티클 폭죽 발사 (물리 시뮬레이션) |
| `firework-emoji.html` | 이모지 파티클 버전 |
| `particle.html` | 파티클 시스템 데모 |
| `tetris.html` | Canvas 2D 테트리스 |
| `tetris-2.html` | 테트리스 변형 버전 |

**스택:** Canvas API, requestAnimationFrame, Vanilla JS

---

### 🖱️ Cursor Eyes
**`/projects/cursor-eyes/`**

마우스를 따라 움직이는 눈 인터랙션.

- 동공이 마우스 위치를 실시간 추적
- 클릭 시 배경색 8가지 순환

**스택:** Vanilla JS, CSS Transform

---

### 🕐 Digital Clock
**`/projects/digital-clock/`**

실시간 디지털 시계. HH:MM 형식 표시.

- 분 단위 자동 업데이트 (경과 시간 보정으로 정밀 동기화)

**스택:** Vanilla JS, Date API

---

### 📜 Scroll Snap
**`/projects/scroll-snap/`**

CSS Scroll Snap을 활용한 풀 뷰포트 슬라이드 네비게이션 데모.

- 섹션별 스냅 스크롤 (mandatory)
- 오른쪽 사이드 네비게이션 도트 인디케이터
- IntersectionObserver로 현재 섹션 감지
- 마지막 방문 섹션 LocalStorage 저장/복원

**스택:** CSS Scroll Snap, jQuery, IntersectionObserver, LocalStorage

---

### 🎨 Tools
**`/projects/tools/`**

소규모 유틸리티 도구 모음.

**Color Picker** (`color-picker.html`)
- RGB ↔ Hex 색상 변환기
- 실시간 색상 미리보기, 유효성 검사 (0~255, 올바른 Hex 형식)

**스택:** jQuery, Pico CSS

---

### 🍬 My Gifts
**`/projects/my-gifts/`**

특별한 날을 위한 선물 페이지 모음.

| 파일 | 내용 |
|---|---|
| `white-day-candy.html` | 화이트데이 캔디 인터랙티브 페이지 |

---

### 👻 Boo Snot
**`/projects/boo_snot/`**

CSS/JS 기반 단순 캐릭터 애니메이션 실험.

- 부우 캐릭터에서 코딱지가 튀어나오는 루프 애니메이션

**스택:** Vanilla JS, CSS

---

## 디렉토리 구조

```
taeksoolee.github.io/
├── index.html              # 메인 포트폴리오
├── sitemap.xml
├── robots.txt
├── CNAME                   # taeksoolee.github.io
├── assets/
│   ├── css/
│   │   ├── base.css        # 사이트 공용 기본값 (색 · 글꼴 · 상단 바 · 버튼)
│   │   └── home.css        # 메인 전용 스타일
│   ├── js/
│   │   └── home.js         # 메인 동작 (등장 연출 · 검색 창 · 문의 폼)
│   └── fonts/              # 폰트 등 정적 에셋
├── images/                 # 프로필 사진 · 프로젝트 썸네일
├── lib/                    # Lit 공유 라이브러리 (예전 버전용)
├── v1/v1.0.2/              # 예전 버전 보관 (Lit 컴포넌트 메인, 지금은 쓰지 않음)
├── v0/                     # 예전 버전 보관
└── projects/               # 개별 프로젝트
    ├── 3d-tetris/
    ├── 3d-page/
    ├── background-remover-app/
    ├── boo_snot/
    ├── cursor-eyes/
    ├── digital-clock/
    ├── image-services/
    ├── mobile-app-template/
    ├── mounted-chess/
    ├── music/
    ├── my-gifts/
    ├── pdf-convert/
    ├── pokemon/
    ├── profile-card/
    ├── resume/
    ├── scroll-snap/
    ├── tools/
    ├── vibe-coding/
    └── with-speech/
```

---

## 개발 환경

빌드 도구 없이 순수 정적 파일로 구성되어 있습니다. 로컬 실행 시 CORS 이슈로 인해 HTTP 서버가 필요합니다.

```bash
# 예시 (http-server, Python 등)
npx http-server -c-1 -o
python3 -m http.server 8080
```
