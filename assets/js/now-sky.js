/* ── 지금 서울의 하늘 ── 첫 화면 날씨 카드 위쪽을 three.js 로 그린다.
   home.js 가 카드(.now)에 남기는 값만 읽는다(서로 직접 부르지 않음):
     data-sun-elev  해 높이(도)          data-night  '1' 이면 밤
     data-phase     낮: 해 뜸→해 짐 0~1, 밤: 해 짐→해 뜸 0~1
     data-wx        sun·moon·partly·cloud·fog·rain·snow·storm
     data-cloud     구름 양(%)          data-wind   바람(m/s)
     data-tilt-x·y  카드가 기운 정도(-1~1) — 가까운 층일수록 더 움직여 깊이감을 낸다
   장면: 해 높이로 바뀌는 하늘색, 해·달, 별, 구름, 비·눈, 먼 산과 남산타워, 밤의 도시 불빛, 해를 따라 기우는 태양광 패널.
   화면에 보일 때만 초당 30장 이하로 그리고, 움직임 줄이기면 멈춘 그림만 가끔 다시 그린다. WebGL 이 없으면 CSS 그라데이션이 남는다. */
import * as THREE from 'three';

const box = document.querySelector('[data-now]');
const canvas = box && box.querySelector('[data-now-canvas]');
if (canvas) start();

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
  } catch (e) {
    return; // WebGL 없음 — CSS 하늘 그대로
  }
  box.classList.add('now--3d');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const V = 6; // 화면 세로 = 6 단위
  const HORIZON = -1.05; // 먼 산 밑동 높이
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, V / 2, -V / 2, 0.1, 100);
  camera.position.set(0, 0, 20);
  scene.add(camera);

  const C = (hex) => new THREE.Color(hex);
  const rand = mulberry32(20270101);

  /* ── 하늘: 위·아래 두 색 + 해 둘레 빛 ── */
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      depthWrite: false,
      uniforms: {
        uTop: { value: C('#2f74cf') }, uBottom: { value: C('#b6dbf7') },
        uGlow: { value: C('#ffffff') }, uSun: { value: new THREE.Vector2(0, 0) },
        uGlowSize: { value: 0.4 }, uGlowAmt: { value: 0.5 }, uAspect: { value: 1.6 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `
        uniform vec3 uTop, uBottom, uGlow; uniform vec2 uSun; uniform float uGlowSize, uGlowAmt, uAspect;
        varying vec2 vUv;
        void main(){
          vec3 c = mix(uBottom, uTop, smoothstep(0.18, 1.0, vUv.y));
          vec2 d = (vUv - uSun) * vec2(uAspect, 1.0);
          float g = exp(-dot(d, d) / (uGlowSize * uGlowSize));
          c += uGlow * g * uGlowAmt;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.position.z = -60; // 카메라에 붙여 늘 화면을 채운다
  camera.add(sky);

  /* ── 별(두 무리가 번갈아 반짝) ── */
  const stars = [0, 1].map(() => {
    const pos = [];
    for (let i = 0; i < 70; i++) pos.push((rand() - 0.5) * 24, HORIZON + 0.6 + rand() * 3.2, -50);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
    scene.add(p);
    return p;
  });

  /* ── 해·달 ── 둥근 몸통 + 빛 번짐(가산 합성 스프라이트) */
  const glowTex = radialTexture();
  const sun = new THREE.Group();
  const sunCore = new THREE.Mesh(new THREE.CircleGeometry(0.26, 40), new THREE.MeshBasicMaterial({ color: 0xfff6dc }));
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe3a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sunHalo.scale.set(1.7, 1.7, 1);
  sun.add(sunHalo, sunCore);
  sun.position.z = -40;
  scene.add(sun);

  const moon = new THREE.Group();
  const moonCore = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), new THREE.MeshBasicMaterial({ color: 0xe8ecf6 }));
  const moonShade = new THREE.Mesh(new THREE.CircleGeometry(0.19, 40), new THREE.MeshBasicMaterial({ color: 0x0b1430 })); // 초승달 모양을 만드는 그림자
  moonShade.position.set(0.09, 0.05, 0.01);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x9fb4e8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  moonHalo.scale.set(1.5, 1.5, 1);
  moon.add(moonHalo, moonCore, moonShade);
  moon.position.z = -40;
  scene.add(moon);

  /* ── 빛 ── */
  const sunLight = new THREE.DirectionalLight(0xffffff, 2);
  const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x2a3328, 0.8);
  scene.add(sunLight, sunLight.target, hemi);

  /* ── 구름: 각진 구 여러 개를 뭉친 덩어리 ── */
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x223044 });
  const puff = new THREE.IcosahedronGeometry(1, 1);
  const clouds = [];
  const cloudLayer = new THREE.Group();
  scene.add(cloudLayer);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const n = 5 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(puff, cloudMat);
      const mid = 1 - Math.abs(k - (n - 1) / 2) / n; // 가운데가 높고 크게
      const s = (0.16 + rand() * 0.1) * (0.7 + mid * 0.6);
      m.scale.set(s * 1.5, s * 0.78, s);
      m.position.set((k - (n - 1) / 2) * 0.24 + (rand() - 0.5) * 0.08, mid * 0.12 + (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.25);
      g.add(m);
    }
    g.position.set((rand() - 0.5) * 12, -0.2 + rand() * 2.3, -32 + i * 2.4);
    g.userData.base = 0.7 + rand() * 0.5;
    g.userData.speed = 0.5 + rand() * 0.8;
    g.userData.s = 0; // 보이는 정도(0~1) — 구름 양이 바뀌면 천천히 커지고 작아진다
    g.scale.setScalar(0);
    g.visible = false;
    cloudLayer.add(g);
    clouds.push(g);
  }

  /* ── 산·땅 실루엣 ── 먼 산일수록 하늘색에 묻힌다 */
  const ridgeY = (seed, base, amp, x) => base + amp * (0.55 * Math.sin(x * 0.55 + seed) + 0.3 * Math.sin(x * 1.3 + seed * 2.1) + 0.15 * Math.sin(x * 3.1 + seed * 0.7));
  const ridge = (seed, base, amp, z, color) => {
    const sh = new THREE.Shape();
    sh.moveTo(-14, -4);
    for (let x = -14; x <= 14.01; x += 0.25) sh.lineTo(x, ridgeY(seed, base, amp, x));
    sh.lineTo(14, -4);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color }));
    m.position.z = z;
    scene.add(m);
    return m;
  };
  const farHills = ridge(1.7, HORIZON + 0.28, 0.32, -26, '#6f8aa8');
  const nearHills = ridge(4.2, HORIZON + 0.02, 0.22, -18, '#3d4f5e');
  const ground = ridge(0.4, HORIZON - 0.48, 0.12, -4, '#1f2a2c');

  /* 남산타워 — 가까운 산 위 */
  const tower = new THREE.Group();
  const towerMat = new THREE.MeshBasicMaterial({ color: '#2b3946' });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.62, 12), towerMat);
  shaft.position.y = 0.31;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.12, 16), towerMat);
  deck.position.y = 0.6;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.34, 6), towerMat);
  mast.position.y = 0.83;
  const beacon = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), new THREE.MeshBasicMaterial({ color: 0xff4b4b, transparent: true }));
  beacon.position.set(0, 1.0, 0.1);
  tower.add(shaft, deck, mast, beacon);
  tower.position.z = -17.5;
  scene.add(tower);

  /* 밤의 도시 불빛 */
  const cityPos = [];
  for (let i = 0; i < 90; i++) cityPos.push((rand() - 0.5) * 22, HORIZON - 0.08 + rand() * 0.2, -10);
  const cityGeo = new THREE.BufferGeometry();
  cityGeo.setAttribute('position', new THREE.Float32BufferAttribute(cityPos, 3));
  const city = new THREE.Points(cityGeo, new THREE.PointsMaterial({ color: 0xffd38a, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(city);

  /* ── 태양광 패널 — 해를 따라 동서로 도는 단축 추적식 ── */
  const panelMat = new THREE.MeshStandardMaterial({ color: '#1c3766', metalness: 0.55, roughness: 0.28, emissive: '#0a1424' });
  const frameMat = new THREE.MeshLambertMaterial({ color: '#8a96a3' });
  const panels = [];
  const panelRow = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), frameMat);
    post.position.set(i * 0.82, 0.16, 0);
    const pivot = new THREE.Group();
    pivot.position.set(i * 0.82, 0.34, 0);
    const tilt = new THREE.Group();
    tilt.rotation.x = 0.85; // 윗면이 보이게 앞으로 기울임
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.035, 0.42), panelMat);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.025, 0.45), frameMat);
    edge.position.y = -0.02;
    tilt.add(edge, face);
    pivot.add(tilt);
    panelRow.add(post, pivot);
    panels.push(pivot);
  }
  panelRow.position.set(0, HORIZON - 0.62, -2);
  scene.add(panelRow);

  /* ── 비·눈 ── */
  const RAIN = 240;
  const rainPos = new Float32Array(RAIN * 6);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xcfe0f5, transparent: true, opacity: 0.55, depthWrite: false }));
  rain.position.z = 4;
  scene.add(rain);
  const drops = Array.from({ length: RAIN }, () => ({ x: (rand() - 0.5) * 14, y: (rand() - 0.5) * V, v: 0.8 + rand() * 0.4 }));

  const SNOW = 160;
  const snowPos = new Float32Array(SNOW * 3);
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false }));
  snow.position.z = 4;
  scene.add(snow);
  const flakes = Array.from({ length: SNOW }, () => ({ x: (rand() - 0.5) * 14, y: (rand() - 0.5) * V, v: 0.25 + rand() * 0.3, p: rand() * 6.28 }));

  /* 안개 — 앞에 덮는 반투명 막 */
  const fog = new THREE.Mesh(new THREE.PlaneGeometry(40, V * 2), new THREE.MeshBasicMaterial({ color: 0xc9d1da, transparent: true, opacity: 0, depthWrite: false }));
  fog.position.z = 6;
  scene.add(fog);

  /* ── 해 높이 → 색 ── [해 높이, 하늘 위, 하늘 아래, 해 둘레 빛, 햇빛 색, 햇빛 세기, 주변광] */
  const KEYS = [
    [-18, '#060a18', '#111a33', '#1a2547', '#8aa2d6', 0.15, 0.22],
    [-7, '#121a3a', '#353b6a', '#5d4f86', '#9aa8d8', 0.2, 0.28],
    [-1.5, '#283670', '#e07d66', '#ff9466', '#ff9a6a', 0.7, 0.4],
    [4, '#4a78c0', '#ffbe88', '#ffd59c', '#ffc48a', 1.6, 0.6],
    [12, '#3c7ed3', '#a8cff2', '#fff1cc', '#fff3dd', 2.4, 0.75],
    [45, '#2f74cf', '#b8dcf7', '#ffffff', '#ffffff', 2.8, 0.85],
  ].map(([e, ...cs]) => ({ e, top: C(cs[0]), bottom: C(cs[1]), glow: C(cs[2]), light: C(cs[3]), li: cs[4], amb: cs[5] }));

  const palette = (elev) => {
    const e = Math.max(KEYS[0].e, Math.min(KEYS[KEYS.length - 1].e, elev));
    let i = 0;
    while (i < KEYS.length - 2 && e > KEYS[i + 1].e) i++;
    const a = KEYS[i], b = KEYS[i + 1];
    const t = (e - a.e) / (b.e - a.e);
    return {
      top: a.top.clone().lerp(b.top, t), bottom: a.bottom.clone().lerp(b.bottom, t),
      glow: a.glow.clone().lerp(b.glow, t), light: a.light.clone().lerp(b.light, t),
      li: a.li + (b.li - a.li) * t, amb: a.amb + (b.amb - a.amb) * t,
    };
  };
  // 흐린 날은 같은 밝기의 회색 쪽으로
  const overcast = (color, amt) => {
    const l = color.r * 0.2126 + color.g * 0.7152 + color.b * 0.0722;
    return color.lerp(new THREE.Color(l, l, l * 1.04).multiplyScalar(0.92), amt);
  };

  /* ── 깊이감 ── 카드가 기울면 가까운 층일수록 더 많이 밀린다 [층, 깊이] */
  const layers = [
    [stars[0], 0.05], [stars[1], 0.05], [cloudLayer, 0.16], [farHills, 0.1], [nearHills, 0.2], [tower, 0.2],
    [city, 0.22], [ground, 0.3], [panelRow, 0.42], [rain, 0.5], [snow, 0.5],
  ];
  for (const [obj] of layers) obj.userData.home = obj.position.clone();
  const parallax = (tx, ty) => {
    for (const [obj, depth] of layers) {
      obj.position.x = obj.userData.home.x - tx * depth;
      obj.position.y = obj.userData.home.y + ty * depth * 0.5;
    }
  };

  /* ── 상태: 카드 값 → 부드럽게 따라가는 현재 값 ── */
  const num = (v, d) => (v == null || v === '' || Number.isNaN(Number(v)) ? d : Number(v));
  const cur = { elev: num(box.dataset.sunElev, 30), phase: num(box.dataset.phase, 0.5), cloud: 0, wind: 2 };
  // 실제 날씨를 받기 전에는 보이지 않게 두고, 받으면 그 값으로 바로 맞춘 뒤 나타난다(구름이 떴다 사라지는 일 없게).
  // 3초 안에 못 받으면 구름 없이 나타난다.
  const born = performance.now();
  let ready = false;
  let hw = 5; // 화면 가로 절반(단위)
  let flashAt = 0, nextFlash = 3;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    hw = (V / 2) * (w / h);
    camera.left = -hw; camera.right = hw;
    camera.updateProjectionMatrix();
    sky.scale.set(hw * 2, V, 1);
    sky.material.uniforms.uAspect.value = w / h;
    tower.position.x = hw * 0.18;
    tower.position.y = ridgeY(4.2, HORIZON + 0.02, 0.22, tower.position.x) - 0.04; // 가까운 산 능선 위
    panelRow.position.x = hw - 2.25;
    for (const [obj] of layers) obj.userData.home = obj.position.clone();
    fog.scale.x = hw / 10 + 1;
  }

  function update(dt, t) {
    const d = box.dataset;
    const target = {
      elev: num(d.sunElev, 30), phase: num(d.phase, 0.5),
      cloud: d.wx ? num(d.cloud, 0) : 0, wind: num(d.wind, 2),
    };
    const snap = !ready && (!!d.wx || performance.now() - born > 3000);
    const k = reduce || snap ? 1 : 1 - Math.exp(-dt * 2.5);
    for (const key of ['elev', 'cloud', 'wind']) cur[key] += (target[key] - cur[key]) * k;
    cur.phase = target.phase; // 낮↔밤이 바뀔 때 값이 튀므로 바로 맞춘다
    const night = d.night === '1';
    const wx = d.wx || (night ? 'moon' : 'sun');
    const wet = wx === 'rain' || wx === 'storm';
    const cover = Math.max(0, Math.min(1, cur.cloud / 100));
    const gray = Math.max(0, (cover - 0.45) / 0.55) * (wet || wx === 'fog' ? 0.85 : 0.6);

    // 색
    const p = palette(cur.elev);
    [p.top, p.bottom, p.glow, p.light].forEach((c) => overcast(c, gray));
    const u = sky.material.uniforms;
    u.uTop.value.copy(p.top);
    u.uBottom.value.copy(p.bottom);
    const dark = Math.max(0, Math.min(1, (-cur.elev - 2) / 10)); // 0 낮 ~ 1 깊은 밤

    // 해·달 위치 — 해는 실제 높이로, 달은 밤 동안 호를 그린다
    const sx = -hw * 0.82 + hw * 1.64 * cur.phase;
    if (!night) {
      sun.visible = true; moon.visible = false;
      sun.position.x = sx;
      sun.position.y = HORIZON + 0.15 + (Math.max(-12, Math.min(70, cur.elev)) / 70) * 3.6;
      sunHalo.material.opacity = 0.7 * (1 - gray * 0.8);
      sunCore.material.transparent = true;
      sunCore.material.opacity = 1 - gray * 0.75;
    } else {
      sun.visible = false; moon.visible = true;
      moon.position.x = sx;
      moon.position.y = HORIZON + 0.4 + Math.sin(Math.PI * cur.phase) * 2.1;
      moonShade.material.color.copy(p.top).lerp(p.bottom, 0.25);
      moon.children.forEach((c) => { c.material.transparent = true; c.material.opacity = (c === moonHalo ? 0.55 : 1) * (1 - gray * 0.85); });
    }
    // 기울기 — 해·달은 먼 층이라 조금만
    const tx = num(d.tiltX, 0), ty = num(d.tiltY, 0);
    parallax(tx, ty);
    sun.position.x -= tx * 0.07; sun.position.y += ty * 0.035;
    moon.position.x -= tx * 0.07; moon.position.y += ty * 0.035;
    const body = night ? moon : sun;
    u.uSun.value.set(body.position.x / (hw * 2) + 0.5, body.position.y / V + 0.5);
    u.uGlow.value.copy(p.glow);
    const low = Math.max(0, 1 - cur.elev / 15); // 해가 낮을수록 빛이 넓게 퍼진다(노을)
    u.uGlowAmt.value = (night ? 0.1 : 0.22 + low * 0.3) * (1 - gray * 0.7);
    u.uGlowSize.value = night ? 0.16 : 0.2 + low * 0.22;

    // 빛 — 해(밤엔 달) 쪽에서
    sunLight.position.set(body.position.x, body.position.y + 2, 6);
    sunLight.target.position.set(0, HORIZON, 0);
    sunLight.color.copy(p.light);
    sunLight.intensity = (night ? 0.35 : p.li) * (1 - gray * 0.55);
    hemi.color.copy(p.top).lerp(new THREE.Color(1, 1, 1), 0.4);
    hemi.groundColor.set(0x1a2120);
    hemi.intensity = p.amb * 1.4;

    // 별·도시 불빛·타워 불
    const starAmt = dark * (1 - cover * 0.9);
    stars[0].material.opacity = starAmt * (0.75 + 0.25 * Math.sin(t * 1.7));
    stars[1].material.opacity = starAmt * (0.75 + 0.25 * Math.sin(t * 1.3 + 2));
    city.material.opacity = Math.min(1, dark * 1.3) * 0.9;
    beacon.material.opacity = dark > 0.2 ? (Math.sin(t * 3) > 0 ? 1 : 0.15) : 0;

    // 산·땅 — 하늘 아래 색에 묻히는 정도
    const ink = new THREE.Color('#121a1e');
    farHills.material.color.copy(p.bottom).lerp(ink, 0.32 + dark * 0.4);
    nearHills.material.color.copy(p.bottom).lerp(ink, 0.6 + dark * 0.25);
    towerMat.color.copy(nearHills.material.color).lerp(ink, 0.15);
    ground.material.color.copy(p.bottom).lerp(ink, 0.88);

    // 구름 — 양만큼 보이고 바람만큼 흐른다
    const shown = Math.round(cover * clouds.length);
    const cloudTone = wet ? 0.55 : wx === 'snow' ? 0.85 : 1;
    cloudMat.color.setScalar(cloudTone).lerp(p.light, 0.18);
    cloudMat.emissive.copy(p.top).multiplyScalar(0.35 + dark * 0.2);
    clouds.forEach((c, i) => {
      const want = ready || snap ? (i < Math.max(shown, d.wx === 'partly' ? 2 : 0) ? 1 : 0) : 0;
      c.userData.s = reduce || snap ? want : c.userData.s + (want - c.userData.s) * (1 - Math.exp(-dt * 0.8));
      c.scale.setScalar(c.userData.base * c.userData.s);
      c.visible = c.userData.s > 0.01;
      if (!reduce) c.position.x += dt * (0.08 + cur.wind * 0.035) * c.userData.speed;
      if (c.position.x > hw + 2) c.position.x = -hw - 2;
    });

    // 패널 — 낮엔 해 쪽으로, 밤엔 수평으로 눕힌다
    const aim = night ? 0 : (0.5 - cur.phase) * 1.3;
    panels.forEach((pv) => { pv.rotation.z += (aim - pv.rotation.z) * k; });
    if (snap) { ready = true; requestAnimationFrame(() => box.classList.add('now--sky-ready')); }

    // 비·눈·안개·번개
    rain.visible = wet;
    if (wet) {
      const slant = 0.02 + cur.wind * 0.012;
      drops.forEach((r, i) => {
        if (!reduce) { r.y -= dt * 7 * r.v; r.x += dt * slant * 7; }
        if (r.y < -V / 2) { r.y = V / 2; r.x = (rand() - 0.5) * hw * 2.4; }
        rainPos.set([r.x, r.y, 0, r.x - slant * 1.6, r.y + 0.22, 0], i * 6);
      });
      rainGeo.attributes.position.needsUpdate = true;
    }
    snow.visible = wx === 'snow';
    if (snow.visible) {
      flakes.forEach((f, i) => {
        if (!reduce) { f.y -= dt * f.v; f.x += Math.sin(t + f.p) * dt * 0.15 + dt * cur.wind * 0.02; }
        if (f.y < -V / 2) { f.y = V / 2; f.x = (rand() - 0.5) * hw * 2.4; }
        snowPos.set([f.x, f.y, 0], i * 3);
      });
      snowGeo.attributes.position.needsUpdate = true;
    }
    fog.material.opacity = wx === 'fog' ? 0.45 : 0;
    fog.material.color.copy(p.bottom).lerp(new THREE.Color(0.8, 0.82, 0.85), 0.5);
    if (wx === 'storm' && !reduce) {
      if (t > nextFlash) { flashAt = t; nextFlash = t + 3 + rand() * 6; }
      const f = Math.max(0, 1 - (t - flashAt) / 0.18);
      hemi.intensity += f * 3;
      u.uTop.value.lerp(new THREE.Color(0.75, 0.8, 0.95), f * 0.5);
    }
  }

  /* ── 그리기 고리 ── */
  let visible = true;
  let last = performance.now(), acc = 0, clock = 0;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(() => { resize(); frame(true); }).observe(canvas);

  function frame(force) {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    if (!force && acc < 1 / 30) return;
    clock += acc;
    update(acc, clock);
    acc = 0;
    renderer.render(scene, camera);
  }
  let running = false;
  function loop() {
    if (!visible || document.hidden) { running = false; return; }
    frame(false);
    requestAnimationFrame(loop);
  }
  function kick() {
    if (reduce) { frame(true); return; }
    if (!running && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  }
  resize();
  frame(true);
  if (reduce) setInterval(() => { if (visible && !document.hidden) frame(true); }, 5000);
  else kick();
}

/* 가운데가 밝고 바깥으로 사라지는 둥근 빛 텍스처 */
function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* 매번 같은 배치가 나오게 하는 씨앗 난수 */
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
