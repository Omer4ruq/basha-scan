/* BashaScan — a procedurally generated tilt-shift miniature of Dhaka.
   One sentence narrows the whole city down to three glowing flats. */
import * as THREE from "https://cdnjs.cloudflare.com/ajax/libs/three.js/0.170.0/three.module.min.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MOBILE = matchMedia("(max-width: 760px)").matches || matchMedia("(hover: none) and (pointer: coarse)").matches;
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => t * t * (3 - 2 * t);
const DEG = Math.PI / 180;

/* =====================================================================
   Page UI (works with or without WebGL)
   ===================================================================== */
let lenis = null;
if (!REDUCED && window.Lenis) lenis = new Lenis({ duration: 1.15, smoothWheel: true, autoRaf: false });

$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
  const id = a.getAttribute("href");
  if (id === "#") return;
  const el = id === "#top" ? document.body : $(id);
  if (!el) return;
  e.preventDefault();
  if (a.dataset.tab) selectTab($("#" + a.dataset.tab));
  if (lenis) lenis.scrollTo(el, { duration: 2 });
  else el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
}));

const nav = $("#nav");
const onScrollUI = () => nav.classList.toggle("is-solid", scrollY > 40);
addEventListener("scroll", onScrollUI, { passive: true }); onScrollUI();

/* tabs */
const tabs = $$(".tab");
function selectTab(t) {
  if ($("#done").hidden === false) return;
  tabs.forEach((x) => {
    const on = x === t;
    x.classList.toggle("is-on", on);
    x.setAttribute("aria-selected", on);
    x.tabIndex = on ? 0 : -1;
    $("#" + x.getAttribute("aria-controls")).hidden = !on;
  });
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => selectTab(t));
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    selectTab(next); next.focus();
  });
});

/* claimed places */
let claimed = 37;
try { if (localStorage.getItem("bs-claimed") === "1") claimed = 38; } catch (e) {}
function paintClaimed() {
  $$(".js-claimed").forEach((b) => (b.textContent = claimed));
  $$(".meter__bar i").forEach((i) => i.style.setProperty("--p", claimed / 100));
}
paintClaimed();

/* forms: this is a front-end concept, so a valid form simply shows success */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
$$(".form").forEach((form) => form.addEventListener("submit", (e) => {
  e.preventDefault();
  let ok = true;
  $$("input[required]", form).forEach((inp) => {
    const bad = inp.type === "email" ? !EMAIL.test(inp.value.trim()) : !inp.value.trim();
    inp.closest(".field").classList.toggle("is-bad", bad);
    if (bad && ok) { inp.focus(); ok = false; }
  });
  if (!ok) return;
  $$(".form").forEach((f) => (f.hidden = true));
  $(".tabs").hidden = true;
  const done = $("#done");
  done.hidden = false; done.focus({ preventScroll: true });
  if (claimed === 37) {
    claimed = 38; paintClaimed();
    try { localStorage.setItem("bs-claimed", "1"); } catch (e) {}
  }
  city && city.claim();
}));
$$(".field input").forEach((i) => i.addEventListener("input", () => i.closest(".field").classList.remove("is-bad")));
$("#finalForm").addEventListener("submit", (e) => { e.preventDefault(); $('.final__form .btn').click(); });
$("#finalBrief").addEventListener("change", (e) => { const t = $("#panel-home textarea"); if (t && !t.value) t.value = e.target.value; });

/* theme */
const themeBtn = $("#themeBtn");
function setTheme(t, save) {
  root.setAttribute("data-theme", t);
  themeBtn.setAttribute("aria-checked", t === "light");
  $('meta[name="theme-color"]').content = t === "light" ? "#f4efe4" : "#0d1216";
  if (save) try { localStorage.setItem("bs-theme", t); } catch (e) {}
}
setTheme(root.getAttribute("data-theme") || "dark");
themeBtn.addEventListener("click", () => setTheme(root.getAttribute("data-theme") === "light" ? "dark" : "light", true));

/* card score count-up */
function countUp(el) {
  if (el.dataset.done) return;
  el.dataset.done = 1;
  const to = +el.dataset.to, t0 = performance.now();
  const tick = (t) => {
    const k = clamp((t - t0) / 900);
    el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* =====================================================================
   The city
   ===================================================================== */
const canvas = $("#city");
let city = null;
try { city = buildCity(); } catch (err) { console.warn("WebGL city unavailable:", err); }

function buildCity() {
  const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl2");

  // seeded randomness: the same Dhaka every visit
  let seed = 20260930;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const R = (a, b) => a + (b - a) * rnd();
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const col = (h) => new THREE.Color(h);

  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let PR = Math.min(devicePixelRatio, MOBILE ? 1.5 : 1.75);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x111a22, 0.0012);
  scene.background = new THREE.Color(0x111a22);
  const camera = new THREE.PerspectiveCamera(MOBILE ? 44 : 36, 1, 1, 4000);

  /* ---------- shared uniforms ---------- */
  const U = {
    uStep: { value: 0 }, uTime: { value: 0 }, uNight: { value: root.dataset.theme === "light" ? 0 : 1 },
    uLift: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() },
    uPick: { value: -1 }, uDim: { value: 0 },
  };

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xbfd4ff, 0x3a3226, 0.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(MOBILE ? 2048 : 4096, MOBILE ? 2048 : 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.4;
  Object.assign(sun.shadow.camera, { near: 1, far: 1600 });
  scene.add(sun, sun.target);
  const SUN_DAY = new THREE.Vector3(-0.55, 0.62, 0.56).normalize();
  const SUN_NIGHT = new THREE.Vector3(0.5, 0.7, -0.3).normalize();

  const THEME = {
    day: { bg: col(0xe6dcc6), hemiSky: col(0xfff2dc), hemiGround: col(0x8a7a60), hemiI: 1.25, sun: col(0xffe2b8), sunI: 2.7, ground: col(0xffffff), water: col(0x4f8894) },
    night: { bg: col(0x15202b), hemiSky: col(0x7088c0), hemiGround: col(0x2a241c), hemiI: 0.95, sun: col(0xa9bcff), sunI: 0.7, ground: col(0xa9b0c2), water: col(0x12303e) },
  };

  /* ---------- the map: one canvas mask drives ground, water, parks and plots ---------- */
  const WORLD = 1000, MS = 1024, GS = 2048;
  const CITY_C = { x: -10, z: -10 }, CITY_R = 300;
  const cityEdge = (x, z) => {
    const a = Math.atan2(z - CITY_C.z, x - CITY_C.x);
    return CITY_R + 18 * Math.sin(a * 3 + 1) + 12 * Math.sin(a * 7 + 2) + 8 * Math.sin(a * 13);
  };
  const inCity = (x, z) => Math.hypot(x - CITY_C.x, z - CITY_C.z) < cityEdge(x, z);

  const WATER = [
    { t: "line", w: 42, pts: [[-520, 300], [-330, 268], [-215, 245], [-100, 240], [0, 232], [100, 238], [200, 250], [300, 236], [520, 252]] }, // Buriganga
    { t: "line", w: 22, pts: [[-250, -520], [-262, -300], [-270, -150], [-262, -20], [-255, 100], [-238, 200], [-215, 246]] }, // Turag
    { t: "line", w: 20, pts: [[340, -520], [322, -250], [302, 0], [312, 150], [300, 240]] }, // Balu
    { t: "line", w: 13, pts: [[40, -15], [60, -35], [95, -38], [120, -15], [125, 15], [105, 30]] }, // Hatirjheel
    { t: "line", w: 11, pts: [[118, -205], [135, -165], [124, -120], [140, -80], [118, -40], [95, -38]] }, // Gulshan–Banani lake
    { t: "line", w: 9, pts: [[-152, 12], [-126, 0], [-106, 25], [-86, 14], [-70, 40]] }, // Dhanmondi lake
    { t: "rect", x: -60, z: -80, w: 102, d: 102 }, // Sangsad lake
    { t: "line", w: 7, pts: [[-100, -146], [-80, -154], [-40, -154], [-20, -146]] }, // Crescent lake
    { t: "line", w: 10, pts: [[-10, -300], [-25, -275], [-18, -240]] }, // Uttara lake
    { t: "rect", x: -318, z: -18, w: 6, d: 30 }, // Savar reflecting pool
    { t: "circle", x: 100, z: 126, r: 5.5 }, // Shapla Chattar pond
  ];
  const PARKS = [
    { t: "rect", x: -60, z: -150, w: 104, d: 26 }, // Chandrima Udyan
    { t: "circle", x: 15, z: 50, r: 16 }, // Ramna Park
    { t: "circle", x: -15, z: 74, r: 16 }, // Suhrawardy Udyan
    { t: "circle", x: -175, z: -218, r: 30 }, // Botanical garden, Mirpur
    { t: "circle", x: -318, z: -52, r: 38 }, // Savar memorial grounds
    { t: "circle", x: 168, z: -128, r: 10 }, // Gulshan park
    { t: "circle", x: -40, z: 10, r: 9 },
    { t: "circle", x: 215, z: -210, r: 14 },
    { t: "circle", x: 60, z: 200, r: 7 },
  ];
  const METRO = [[10, -300], [5, -250], [-30, -215], [-95, -190], [-150, -160], [-138, -120], [-124, -70], [-118, -30], [-75, -15], [-15, -12], [15, 12], [38, 40], [45, 72], [62, 96], [92, 108]];
  const ROADS = [
    { w: 8, pts: METRO },
    { w: 7, pts: [[15, -420], [22, -300], [32, -200], [42, -110], [30, -50], [-15, -12]] }, // Airport Rd
    { w: 6, pts: [[-150, -160], [-165, -60], [-142, 20], [-82, 72], [-20, 96], [40, 104]] }, // Mirpur Rd
    { w: 6, pts: [[160, -340], [192, -150], [186, -40], [170, 100], [150, 200]] }, // Pragati Sarani
    { w: 6, pts: [[55, -150], [160, -118], [262, -140]] }, // Gulshan Ave
    { w: 6, pts: [[92, 108], [60, 160], [0, 192], [-110, 212], [-200, 230]] }, // to Old Dhaka
    { w: 6, pts: [[-15, -12], [60, 25], [120, 50], [240, 60]] },
    { w: 6, pts: [[-165, -60], [-220, -40], [-262, -30], [-330, -40]] }, // Savar road
    { w: 5, pts: [[92, 108], [200, 140], [290, 150]] },
  ];

  // landmark sites (buildings keep out)
  const SITES = {
    sangsad: { x: -60, z: -80 }, minar: { x: -52, z: 104 }, savar: { x: -318, z: -58 },
    ahsan: { x: 10, z: 197 }, lalbagh: { x: -122, z: 186 }, mukarram: { x: 42, z: 118 },
    star: { x: 58, z: 170 }, shapla: { x: 100, z: 126 }, promo: { x: 86, z: -8 }, found: { x: 182, z: 44 },
    airport: { x: 110, z: -300 },
  };
  const KEEP = [
    { t: "rect", x: -60, z: -80, w: 64, d: 64 },
    { t: "rect", x: -52, z: 102, w: 34, d: 26 },
    { t: "rect", x: 10, z: 198, w: 54, d: 26 },
    { t: "rect", x: -122, z: 186, w: 58, d: 44 },
    { t: "rect", x: 42, z: 118, w: 26, d: 26 },
    { t: "rect", x: 58, z: 170, w: 18, d: 14 },
    { t: "circle", x: 100, z: 126, r: 12 },
    { t: "circle", x: 86, z: -8, r: 12 },
    { t: "rect", x: 182, z: 44, w: 36, d: 30 },
    { t: "rect", x: 110, z: -300, w: 50, d: 150 },
  ];

  function shapePath(ctx, s, grow = 0) {
    ctx.beginPath();
    if (s.t === "line") {
      ctx.lineWidth = s.w + grow * 2; ctx.lineCap = "round"; ctx.lineJoin = "round";
      // smooth the polyline with quadratic midpoints
      const p = s.pts;
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        const mx = (p[i][0] + p[i + 1][0]) / 2, mz = (p[i][1] + p[i + 1][1]) / 2;
        ctx.quadraticCurveTo(p[i][0], p[i][1], mx, mz);
      }
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      ctx.stroke();
    } else if (s.t === "rect") {
      ctx.rect(s.x - s.w / 2 - grow, s.z - s.d / 2 - grow, s.w + grow * 2, s.d + grow * 2); ctx.fill();
    } else {
      ctx.arc(s.x, s.z, s.r + grow, 0, Math.PI * 2); ctx.fill();
    }
  }
  const worldCtx = (c, size) => {
    const ctx = c.getContext("2d", { willReadFrequently: size === MS });
    const k = size / WORLD;
    ctx.setTransform(k, 0, 0, k, size / 2, size / 2);
    return ctx;
  };

  // mask: R water, G park, B road, white keep-out
  const maskC = document.createElement("canvas"); maskC.width = maskC.height = MS;
  const mk = worldCtx(maskC, MS);
  mk.fillStyle = "#000"; mk.fillRect(-500, -500, 1000, 1000);
  const paint = (ctx, list, color, grow) => { ctx.fillStyle = ctx.strokeStyle = color; list.forEach((s) => shapePath(ctx, s, grow)); };
  paint(mk, WATER, "#f00", 2);
  paint(mk, PARKS, "#0f0", 1);
  paint(mk, ROADS.map((r) => ({ t: "line", ...r })), "#00f", 2);
  paint(mk, KEEP, "#fff", 0);
  const maskData = mk.getImageData(0, 0, MS, MS).data;
  const maskAt = (x, z) => {
    const px = Math.floor((x / WORLD + 0.5) * MS), pz = Math.floor((z / WORLD + 0.5) * MS);
    if (px < 0 || pz < 0 || px >= MS || pz >= MS) return [255, 255, 255];
    const i = (pz * MS + px) * 4;
    return [maskData[i], maskData[i + 1], maskData[i + 2]];
  };
  const isFree = (x, z) => { const m = maskAt(x, z); return m[0] < 60 && m[1] < 60 && m[2] < 60; };
  const isPark = (x, z) => { const m = maskAt(x, z); return m[1] > 128 && m[0] < 128; };

  // street grid
  const ST = 27, SW = 4;
  const gridLines = [];
  for (let g = -540; g <= 540; g += ST) gridLines.push(g);

  // ground picture
  const groundC = document.createElement("canvas"); groundC.width = groundC.height = GS;
  const gc = worldCtx(groundC, GS);
  gc.fillStyle = "#93a468"; gc.fillRect(-500, -500, 1000, 1000);
  // paddy-field patchwork outside the city
  const FIELD = ["#9aab6c", "#a7b371", "#8c9f60", "#b5b877", "#c2b77c", "#86995c"];
  for (let i = 0; i < 1400; i++) {
    const x = R(-500, 500), z = R(-500, 500);
    gc.fillStyle = pick(FIELD);
    gc.save(); gc.translate(x, z); gc.rotate(R(-0.2, 0.2)); gc.fillRect(0, 0, R(10, 34), R(8, 26)); gc.restore();
  }
  // city: streets first, blocks on top
  gc.beginPath();
  for (let a = 0; a <= 360; a += 2) {
    const r = a * DEG, e = CITY_R + 18 * Math.sin(r * 3 + 1) + 12 * Math.sin(r * 7 + 2) + 8 * Math.sin(r * 13) + 14;
    gc.lineTo(CITY_C.x + Math.cos(r) * e, CITY_C.z + Math.sin(r) * e);
  }
  gc.fillStyle = "#6f6b64"; gc.fill();
  gc.save(); gc.clip();
  for (const gx of gridLines) for (const gz of gridLines) {
    if (!inCity(gx + ST / 2, gz + ST / 2)) continue;
    gc.fillStyle = rnd() < 0.5 ? "#cdbfa6" : "#c7b99f";
    gc.fillRect(gx + SW / 2, gz + SW / 2, ST - SW, ST - SW);
  }
  gc.restore();
  gc.strokeStyle = "#5e5a55";
  ROADS.forEach((r) => shapePath(gc, { t: "line", ...r }));
  gc.setLineDash([2, 3]); gc.strokeStyle = "rgba(240,230,200,.5)";
  ROADS.forEach((r) => shapePath(gc, { t: "line", ...r, w: 0.35 }));
  gc.setLineDash([]);
  // runway
  gc.fillStyle = "#55524e"; gc.fillRect(98, -370, 12, 150);
  gc.fillStyle = "#6a665f"; gc.fillRect(118, -330, 16, 70);
  gc.fillStyle = "rgba(255,255,255,.6)"; for (let z = -365; z < -225; z += 8) gc.fillRect(103.6, z, 0.8, 4);
  // parks, lawns, plazas
  gc.fillStyle = "#6f9152"; PARKS.forEach((s) => shapePath(gc, s));
  gc.fillStyle = "#7fa05c"; shapePath(gc, { t: "rect", x: -60, z: -80, w: 64, d: 64 });
  gc.fillStyle = "#d9d2c4"; [
    { t: "rect", x: -52, z: 102, w: 34, d: 26 }, { t: "rect", x: 42, z: 118, w: 26, d: 26 }, { t: "rect", x: 182, z: 44, w: 36, d: 30 },
    { t: "circle", x: 100, z: 126, r: 12 }, { t: "circle", x: 86, z: -8, r: 12 },
  ].forEach((s) => shapePath(gc, s));
  gc.fillStyle = "#7c9b5a"; shapePath(gc, { t: "rect", x: 10, z: 205, w: 30, d: 10 }); shapePath(gc, { t: "rect", x: -122, z: 186, w: 54, d: 40 });
  // riverbanks, then cut the water out (it shows the water plane underneath)
  gc.fillStyle = gc.strokeStyle = "#8b8069"; WATER.forEach((s) => shapePath(gc, s, 2.2));
  gc.globalCompositeOperation = "destination-out";
  gc.fillStyle = gc.strokeStyle = "#000"; WATER.forEach((s) => shapePath(gc, s));
  gc.globalCompositeOperation = "source-over";
  gc.fillStyle = "#7fa05c"; shapePath(gc, { t: "rect", x: -60, z: -80, w: 62, d: 62 }); // parliament island

  const groundTex = new THREE.CanvasTexture(groundC);
  groundTex.colorSpace = THREE.SRGBColorSpace;
  groundTex.anisotropy = 8;
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, alphaTest: 0.5, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, WORLD), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  const farGround = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0x8e9f63, roughness: 1 }));
  farGround.rotation.x = -Math.PI / 2; farGround.position.y = -0.2;
  scene.add(farGround);

  // water: one plane below the ground, visible through the cut-outs
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x0f2733, roughness: 0.12, metalness: 0.15 });
  waterMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uNight = U.uNight;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform float uTime, uNight;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float rip = sin(vW.x * .9 + uTime * 1.3 + sin(vW.z * .35)) * sin(vW.z * 1.1 - uTime * .9 + sin(vW.x * .2));
        float spark = smoothstep(.82, 1., rip);
        totalEmissiveRadiance += spark * mix(vec3(.25, .22, .18), vec3(.9, .6, .3), uNight) * .35;
        diffuseColor.rgb *= .92 + rip * .08;`);
  };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, WORLD), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.y = -0.9;
  scene.add(water);

  /* ---------- metro geometry helpers ---------- */
  const metroCurve = new THREE.CatmullRomCurve3(METRO.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const metroPts = metroCurve.getSpacedPoints(400);
  const distToMetro = (x, z) => { let d = 1e9; for (const p of metroPts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };

  /* ---------- districts ---------- */
  const DISTRICTS = [
    { id: "uttara", name: "Uttara", bn: "উত্তরা", x: -10, z: -262, r: 70, fl: [6, 12], price: 1.1, pal: "mid" },
    { id: "mirpur", name: "Mirpur", bn: "মিরপুর", x: -150, z: -150, r: 70, fl: [5, 10], price: 0.8, pal: "mid" },
    { id: "banani", name: "Banani", bn: "বনানী", x: 80, z: -170, r: 40, fl: [8, 16], price: 2.3, pal: "posh" },
    { id: "gulshan", name: "Gulshan", bn: "গুলশান", x: 170, z: -110, r: 55, fl: [9, 20], price: 3, pal: "posh" },
    { id: "bashundhara", name: "Bashundhara", bn: "বসুন্ধরা", x: 245, z: -180, r: 60, fl: [7, 14], price: 1.4, pal: "mid" },
    { id: "tejgaon", name: "Tejgaon", bn: "তেজগাঁও", x: 40, z: -80, r: 40, fl: [5, 12], price: 1.2, pal: "mid" },
    { id: "mohammadpur", name: "Mohammadpur", bn: "মোহাম্মদপুর", x: -195, z: -15, r: 55, fl: [5, 9], price: 0.9, pal: "mid" },
    { id: "dhanmondi", name: "Dhanmondi", bn: "ধানমন্ডি", x: -110, z: 30, r: 55, fl: [6, 10], price: 1.6, pal: "mid" },
    { id: "motijheel", name: "Motijheel", bn: "মতিঝিল", x: 100, z: 108, r: 42, fl: [12, 28], price: 2, pal: "cbd" },
    { id: "olddhaka", name: "Old Dhaka", bn: "পুরান ঢাকা", x: -40, z: 180, r: 85, fl: [3, 6], price: 0.7, pal: "old" },
    { id: "badda", name: "Badda", bn: "বাড্ডা", x: 205, z: -20, r: 60, fl: [5, 10], price: 0.9, pal: "mid" },
    { id: "jatrabari", name: "Jatrabari", bn: "যাত্রাবাড়ী", x: 185, z: 170, r: 60, fl: [4, 8], price: 0.7, pal: "mid" },
  ];
  const PAL = {
    mid: [0xefe4cb, 0xe9e5dc, 0xe7c4b3, 0xd28d68, 0xbcd0b1, 0xb9c9d6, 0xe6cf92, 0xb5b0a6, 0xa9d2c2, 0xe3a98a, 0xf0d9b5],
    posh: [0xeeeae2, 0xdcdad4, 0x9aa8b2, 0xc9c3b8, 0x7e8f9a, 0xe8dfcf],
    cbd: [0xdedcd6, 0x8d9ca6, 0xb6b9b8, 0x6f8391, 0xcfc8bb],
    old: [0xb7654a, 0xc98a60, 0xd9b48a, 0xe2c29c, 0xa9573e, 0xd5a37e, 0xcfc0a8, 0x9fb09a],
  };
  const nearestDistrict = (x, z) => {
    let best = null, bd = 1e9;
    for (const d of DISTRICTS) { const k = Math.hypot(x - d.x, z - d.z) / d.r; if (k < bd) { bd = k; best = d; } }
    return { d: best, k: bd };
  };

  /* ---------- plots → buildings ---------- */
  const FH = 1.25; // floor height
  const homes = []; // { x, z, w, d, rot, h, floors, color, dist, rank, fin, seed }
  for (const gx of gridLines) for (const gz of gridLines) {
    const cx = gx + ST / 2, cz = gz + ST / 2;
    if (!inCity(cx, cz)) continue;
    const { d: dist, k } = nearestDistrict(cx, cz);
    const edge = k > 1.5;
    const n = dist.pal === "old" ? 4 : dist.pal === "posh" || dist.pal === "cbd" ? 2 : rnd() < 0.5 ? 3 : 2;
    const cell = (ST - SW) / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if (edge && rnd() < 0.45) continue;
      if (rnd() < 0.05) continue;
      const w = cell * R(0.66, 0.9), dd = cell * R(0.66, 0.9);
      const x = gx + SW / 2 + cell * (i + 0.5) + R(-0.4, 0.4);
      const z = gz + SW / 2 + cell * (j + 0.5) + R(-0.4, 0.4);
      const hw = w / 2 + 0.3, hd = dd / 2 + 0.3;
      if (!isFree(x, z) || !isFree(x - hw, z - hd) || !isFree(x + hw, z - hd) || !isFree(x - hw, z + hd) || !isFree(x + hw, z + hd)) continue;
      let [f0, f1] = dist.fl;
      if (edge) { f0 = 2; f1 = 6; }
      let floors = Math.round(f0 + (f1 - f0) * Math.pow(rnd(), dist.pal === "cbd" ? 0.8 : 1.5));
      if (dist.pal === "cbd" && rnd() < 0.35) floors = Math.round(R(6, 10));
      const rot = dist.pal === "old" ? R(-0.18, 0.18) : R(-0.03, 0.03);
      homes.push({ x, z, w, d: dd, rot, floors, h: floors * FH + 0.6, color: pick(PAL[edge ? "mid" : dist.pal]), dist, edge, rank: 5, fin: 0, seed: rnd() });
    }
  }

  // the three finalists
  const FIN = [
    { x: -94, z: 44, floors: 9, color: 0xf0e2c2, id: "dhanmondi" },
    { x: -142, z: -146, floors: 10, color: 0xbad3b4, id: "mirpur" },
    { x: 2, z: -240, floors: 13, color: 0xd48a66, id: "uttara" },
  ];
  FIN.forEach((f, i) => {
    let best = null, bd = 1e9;
    for (const h of homes) {
      if (h.fin || h.dist.id !== f.id) continue;
      const dd = Math.hypot(h.x - f.x, h.z - f.z);
      if (dd < bd && h.w > 4) { bd = dd; best = h; }
    }
    if (!best) best = homes.reduce((b, h) => (!h.fin && Math.hypot(h.x - f.x, h.z - f.z) < Math.hypot(b.x - f.x, b.z - f.z) ? h : b), homes.find((h) => !h.fin));
    best.fin = i + 1; best.floors = f.floors; best.h = f.floors * FH + 0.6; best.color = f.color;
    f.home = best;
  });

  // which clause filters each building out
  for (const h of homes) {
    if (h.fin) { h.rank = 6; continue; }
    const r = rnd();
    if ((h.dist.pal === "cbd" && h.floors > 11) || h.floors < 5 || r < 0.3) h.rank = 1;
    else if (h.floors < 7 || rnd() < 0.3) h.rank = 2;
    else if (h.dist.price >= 2 || rnd() < 0.22) h.rank = 3;
    else if (distToMetro(h.x, h.z) > 50 || rnd() < 0.2) h.rank = 4;
    else h.rank = 5;
  }
  const TOTAL = homes.length;
  const above = [0, 1, 2, 3, 4, 5, 6].map((k) => homes.filter((h) => h.rank > k).length);
  const remaining = (s) => { const k = Math.min(5, Math.floor(s)), f = s - k; return Math.round(above[k] - f * (above[k] - (above[k + 1] ?? 3))); };

  /* ---------- building material (windows, filtering, glow in-shader) ---------- */
  const VCOMMON = `
    attribute vec3 aSize; attribute vec4 aInfo;
    uniform float uStep, uTime, uPick; uniform vec3 uLift, uGlow;
    float finSel(vec3 v, float f) { return f < .5 ? 0. : f < 1.5 ? v.x : f < 2.5 ? v.y : v.z; }`;
  const vMove = (attach) => `
    float drop = smoothstep(0., 1., clamp(uStep - aInfo.x + 1., 0., 1.));
    float sq = mix(1., .14, drop);
    float lift = finSel(uLift, aInfo.z) * 5.;
    ${attach ? "transformed.y += (-aInfo.w * (1. - sq) + lift) / aSize.y;" : "transformed.y *= sq; transformed.y += lift / aSize.y;"}`;

  function cityMaterial(attach) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          ${VCOMMON}
          varying vec3 vFac; varying vec3 vON; varying float vDrop, vSeed, vGlow, vPick;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          ${vMove(attach)}
          vFac = vec3(position.x * aSize.x, position.y * aSize.y * sq, position.z * aSize.z);
          vON = normal; vDrop = drop; vSeed = aInfo.y; vGlow = finSel(uGlow, aInfo.z);
          vPick = ${attach ? "0." : "float(abs(float(gl_InstanceID) - uPick) < .5)"};`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform float uNight, uTime, uDim;
          varying vec3 vFac; varying vec3 vON; varying float vDrop, vSeed, vGlow, vPick;
          float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            float side = step(abs(vON.y), .5);
            float roof = step(.5, vON.y);
            ${attach ? "float win = 0., slab = 0.; float hsh = 0.;" : `
            float u = abs(vON.x) > .5 ? vFac.z : vFac.x;
            vec2 cell = vec2(u / 1.3 + .5, vFac.y / ${FH.toFixed(3)});
            vec2 id = floor(cell); vec2 f = fract(cell);
            float win = side * step(.22, f.x) * step(f.x, .78) * step(.3, f.y) * step(f.y, .8) * step(.9, id.y);
            float slab = side * step(f.y, .12) * step(.9, id.y);
            float hsh = h21(id + vec2(vSeed * 91.7, vON.x * 3.1 + vON.z * 7.3));`}
            vec3 glass = mix(vec3(.2, .25, .3), vec3(.05, .07, .09), uNight);
            diffuseColor.rgb = mix(diffuseColor.rgb, glass, win * .85);
            diffuseColor.rgb *= (1. - slab * .22) * (1. - roof * .16);
            float lit = step(.6, hsh) * uNight * (1. - vDrop);
            vec3 lamp = mix(vec3(1., .7, .36), vec3(.86, .93, 1.), step(.82, hsh)); // incandescent or tube light
            totalEmissiveRadiance += win * lit * lamp * (1. + .7 * fract(hsh * 13.1));
            diffuseColor.rgb *= mix(.55, 1., smoothstep(0., 2.2, vFac.y + ${attach ? "9." : "0."}));
            float g = dot(diffuseColor.rgb, vec3(.299, .587, .114));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g) * vec3(.6, .64, .7), vDrop * .85);
            diffuseColor.rgb *= 1. - uDim * .5;
            totalEmissiveRadiance *= 1. - uDim * .65;
            float rim = max(vGlow, vPick);
            totalEmissiveRadiance += rim * vec3(1., .58, .16) * (.25 + win * .9 + .1 * sin(uTime * 3.));
          }`);
    };
    return m;
  }
  function cityDepth(attach) {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${VCOMMON}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vMove(attach)}`);
    };
    return m;
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const dummy = new THREE.Object3D();
  function instanced(list, place, attach) {
    const geo = unitBox.clone();
    const n = list.length;
    const aSize = new Float32Array(n * 3), aInfo = new Float32Array(n * 4);
    const mesh = new THREE.InstancedMesh(geo, cityMaterial(attach), n);
    list.forEach((it, i) => {
      const p = place(it);
      dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, col(p.color));
      aSize.set([p.sx, p.sy, p.sz], i * 3);
      aInfo.set([p.rank, p.seed, p.fin, p.H || 0], i * 4);
    });
    geo.setAttribute("aSize", new THREE.InstancedBufferAttribute(aSize, 3));
    geo.setAttribute("aInfo", new THREE.InstancedBufferAttribute(aInfo, 4));
    mesh.customDepthMaterial = cityDepth(attach);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  }
  const buildings = instanced(homes, (h) => ({ x: h.x, y: 0, z: h.z, rot: h.rot, sx: h.w, sy: h.h, sz: h.d, color: h.color, rank: h.rank, seed: h.seed, fin: h.fin }), false);

  // rooftop clutter: water tanks, stair heads, a few rooftop gardens
  const roofs = [];
  for (const h of homes) {
    if (h.floors < 3) continue;
    const c = Math.cos(h.rot), s = Math.sin(h.rot);
    const add = (ox, oz, sx, sy, sz, color) => roofs.push({ x: h.x + ox * c + oz * s, z: h.z - ox * s + oz * c, rot: h.rot, sx, sy, sz, color, H: h.h, rank: h.rank, seed: h.seed, fin: h.fin });
    if (rnd() < 0.8) add(R(-0.25, 0.25) * h.w, R(-0.25, 0.25) * h.d, 1.3, 1.1, 1.3, pick([0x2b2d30, 0x3a4a5c, 0xc9c4ba, 0x2b2d30]));
    if (rnd() < 0.6) add(h.w * 0.28, -h.d * 0.25, h.w * 0.3, 1.5, h.d * 0.32, h.color);
    if (rnd() < 0.15) add(-h.w * 0.2, h.d * 0.2, h.w * 0.35, 0.5, h.d * 0.3, 0x5f8a45);
  }
  instanced(roofs, (r) => ({ x: r.x, y: r.H, z: r.z, rot: r.rot, sx: r.sx, sy: r.sy, sz: r.sz, color: r.color, rank: r.rank, seed: r.seed, fin: r.fin, H: r.H }), true);

  /* ---------- trees ---------- */
  const treePts = [];
  for (let i = 0; i < 26000 && treePts.length < (MOBILE ? 1400 : 2400); i++) {
    const x = R(-420, 420), z = R(-420, 420);
    if (isPark(x, z)) treePts.push({ x, z, s: R(1.6, 3.2), palm: false });
    else if (!inCity(x, z) && isFree(x, z) && rnd() < 0.06) treePts.push({ x, z, s: R(1.8, 3.4), palm: rnd() < 0.35 });
    else if (inCity(x, z) && isFree(x, z) && rnd() < 0.012) treePts.push({ x, z, s: R(1.2, 2), palm: rnd() < 0.3 });
  }
  const canopy = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), treePts.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 1 }), treePts.length);
  const GREENS = [0x4d7a3a, 0x3f6c34, 0x5d8a41, 0x6b9447, 0x39602f];
  treePts.forEach((t, i) => {
    const th = t.palm ? t.s * 2.6 : t.s * 0.9;
    dummy.position.set(t.x, 0, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, th, 1); dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix);
    dummy.position.set(t.x, th + (t.palm ? 0 : t.s * 0.5), t.z);
    dummy.rotation.set(0, rnd() * 6, 0);
    if (t.palm) dummy.scale.set(t.s * 0.7, t.s * 0.35, t.s * 0.7); else dummy.scale.set(t.s, t.s * R(0.8, 1.05), t.s);
    dummy.updateMatrix(); canopy.setMatrixAt(i, dummy.matrix);
    canopy.setColorAt(i, col(pick(GREENS)));
  });
  canopy.castShadow = trunk.castShadow = true; canopy.receiveShadow = true;
  scene.add(canopy, trunk);

  /* ---------- landmark materials ---------- */
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  const stripeTex = (base, line, every) => {
    const c = document.createElement("canvas"); c.width = 8; c.height = 64;
    const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, 8, 64); x.fillStyle = line; x.fillRect(0, 0, 8, 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, every);
    return t;
  };
  const mat = {
    kahn: M(0xffffff, { map: stripeTex("#b8ae9f", "#efe9dd", 0.33) }),
    kahnCyl: M(0xffffff, { map: stripeTex("#b8ae9f", "#efe9dd", 9) }),
    marble: M(0xf1eee8, { roughness: 0.5 }),
    concrete: M(0xe3d8c5),
    brick: M(0xa24c32),
    sand: M(0xe6dcc6),
    gold: M(0xd2a44e, { metalness: 0.6, roughness: 0.35 }),
    red: M(0xd92b2b, { emissive: 0x6a0a0a, roughness: 0.6 }),
    pink: M(0xd9909d),
    pinkDark: M(0xc4707f),
    white: M(0xf4f2ec),
    glass: M(0x486b84, { metalness: 0.55, roughness: 0.22 }),
    dark: M(0x2c3035),
    lawn: M(0x6f9152, { roughness: 1 }),
  };
  const flood = [mat.kahn, mat.kahnCyl, mat.marble, mat.white, mat.concrete, mat.sand, mat.pink, mat.pinkDark, mat.brick];
  flood.forEach((m) => { m.emissive = m.color.clone().multiplyScalar(m.map ? 0.7 : 1); m.emissiveMap = m.map || null; m.emissiveIntensity = 0; });
  const lm = new THREE.Group(); scene.add(lm);
  const add = (geo, m, x, y, z, parent = lm, ry = 0) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.y = ry;
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);

  // Jatiya Sangsad Bhaban (Louis Kahn): an octagonal assembly hall ringed by blocks
  // pierced with huge circles and triangles, standing in its own lake
  {
    const g = new THREE.Group(); g.position.set(SITES.sangsad.x, 0, SITES.sangsad.z); lm.add(g);
    add(box(56, 1, 56), mat.concrete, 0, 0, 0, g);
    add(new THREE.CylinderGeometry(10.5, 10.5, 26, 8).translate(0, 13, 0), mat.kahnCyl, 0, 0.5, 0, g, Math.PI / 8);
    add(new THREE.CylinderGeometry(8.5, 10.5, 2, 8).translate(0, 1, 0), mat.concrete, 0, 26.5, 0, g, Math.PI / 8);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, tall = k % 2 === 0;
      const W = tall ? 13 : 11, H = tall ? 21 : 16, D = 7;
      const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath();
      const hole = new THREE.Path();
      if (tall) hole.absarc(0, H * 0.52, W * 0.34, 0, Math.PI * 2, true);
      else { hole.moveTo(-W * 0.34, H * 0.28); hole.lineTo(0, H * 0.78); hole.lineTo(W * 0.34, H * 0.28); hole.closePath(); }
      sh.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -D / 2);
      const mesh = add(geo, mat.kahn, Math.sin(a) * 21, 0.5, Math.cos(a) * 21, g, a);
      mesh.rotation.y = a;
    }
    // south plaza bridge across the lake
    add(box(8, 0.8, 22), mat.concrete, 0, 0, 38, g);
  }

  // Central Shaheed Minar: white frames in a half circle, the centre one bowing forward,
  // with the red sun behind
  {
    const g = new THREE.Group(); g.position.set(SITES.minar.x, 0, SITES.minar.z); lm.add(g);
    add(box(32, 0.8, 24), mat.sand, 0, 0, 0, g);
    add(box(22, 0.6, 10), mat.marble, 0, 0.8, -4, g);
    const frame = (h, w, bend) => {
      const f = new THREE.Group();
      const straight = bend ? h * 0.7 : h;
      [-w / 2, w / 2].forEach((x) => add(box(0.9, straight, 0.9), mat.white, x, 0, 0, f));
      for (let i = 1; i <= 4; i++) add(box(0.28, straight, 0.3), mat.white, -w / 2 + (w * i) / 5, 0, 0, f);
      if (bend) {
        const top = new THREE.Group(); top.position.y = straight; top.rotation.x = 0.55; f.add(top);
        const L = h * 0.36;
        [-w / 2, w / 2].forEach((x) => add(box(0.9, L, 0.9), mat.white, x, 0, 0, top));
        for (let i = 1; i <= 4; i++) add(box(0.28, L, 0.3), mat.white, -w / 2 + (w * i) / 5, 0, 0, top);
        add(box(w + 0.9, 0.9, 0.9), mat.white, 0, L, 0, top);
      } else add(box(w + 0.9, 0.9, 0.9), mat.white, 0, h, 0, f);
      return f;
    };
    const c = frame(19, 6.5, true); c.position.set(0, 1.4, -5); g.add(c);
    [[-1, 1], [1, 1], [-1, 2], [1, 2]].forEach(([s, n]) => {
      const f = frame(n === 1 ? 13 : 10, 3.4, false);
      f.position.set(s * (n === 1 ? 6.5 : 11), 1.4, -5 + n * 2.4); f.rotation.y = -s * (n === 1 ? 0.35 : 0.65); g.add(f);
    });
    const disc = add(new THREE.CircleGeometry(5.6, 48), mat.red, 0, 12.5, -7.5, g);
    disc.material.side = THREE.DoubleSide;
  }

  // Jatiyo Smriti Soudho, Savar: seven triangular walls, each taller and narrower
  {
    const g = new THREE.Group(); g.position.set(SITES.savar.x, 0, SITES.savar.z); lm.add(g);
    add(box(40, 1.2, 22), mat.brick, 0, 0, 0, g);
    for (let i = 0; i < 7; i++) {
      const h = 9 + i * 4.3, b = 34 - i * 4;
      const sh = new THREE.Shape(); sh.moveTo(-b / 2, 0); sh.lineTo(b / 2, 0); sh.lineTo(0, h); sh.closePath();
      // each wall is two leaves folded along the ridge
      [-1, 1].forEach((s) => {
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false });
        const m = add(geo, mat.concrete, 0, 1.2, 4 - i * 1.5, g);
        m.rotation.y = s * 0.18;
      });
    }
  }

  // Ahsan Manzil, the Pink Palace on the Buriganga
  {
    const g = new THREE.Group(); g.position.set(SITES.ahsan.x, 0, SITES.ahsan.z); lm.add(g);
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const x = c.getContext("2d"); x.fillStyle = "#d9909d"; x.fillRect(0, 0, 512, 128);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 16; i++) {
      const cx = 16 + i * 32, y0 = 14 + row * 60;
      x.fillStyle = "#f4ece6"; x.fillRect(cx - 12, y0 - 2, 24, 50);
      x.fillStyle = "#5a2f37"; x.beginPath(); x.moveTo(cx - 9, y0 + 46); x.lineTo(cx - 9, y0 + 14); x.arc(cx, y0 + 14, 9, Math.PI, 0); x.lineTo(cx + 9, y0 + 46); x.fill();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2.5, 1);
    const facade = M(0xffffff, { map: tex });
    add(box(44, 10, 9), [facade, facade, mat.pinkDark, mat.pinkDark, facade, facade], 0, 0, 0, g);
    add(box(46, 0.6, 10), mat.white, 0, 10, 0, g);
    add(box(12, 3, 11), mat.pink, 0, 10.6, 0, g);
    add(new THREE.CylinderGeometry(4, 4, 3.5, 16).translate(0, 1.75, 0), mat.pink, 0, 13.6, 0, g);
    add(new THREE.SphereGeometry(4.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.pinkDark, 0, 17, 0, g);
    add(new THREE.ConeGeometry(0.4, 3, 8).translate(0, 1.5, 0), mat.gold, 0, 21.2, 0, g);
    for (let i = 0; i < 6; i++) add(box(14 - i * 1.2, 0.8, 1.4), mat.white, 0, 0, 5.2 + i * 1.3 - 0.3, g).position.y = Math.max(0, 4.8 - i * 0.9);
  }

  // Lalbagh Fort: red-brick walls, the tomb of Pari Bibi, a three-domed mosque
  {
    const g = new THREE.Group(); g.position.set(SITES.lalbagh.x, 0, SITES.lalbagh.z); lm.add(g);
    const W = 54, D = 40;
    add(box(W, 3.2, 1.2), mat.brick, 0, 0, -D / 2, g); add(box(W, 3.2, 1.2), mat.brick, 0, 0, D / 2, g);
    add(box(1.2, 3.2, D), mat.brick, -W / 2, 0, 0, g); add(box(1.2, 3.2, D), mat.brick, W / 2, 0, 0, g);
    [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].forEach(([x, z]) => add(new THREE.CylinderGeometry(1.6, 1.8, 5, 8).translate(0, 2.5, 0), mat.brick, x, 0, z, g));
    add(box(8, 7, 3), mat.brick, 8, 0, D / 2, g);
    add(box(9, 6, 9), mat.sand, 0, 0, 0, g);
    add(new THREE.CylinderGeometry(3, 3, 1.6, 8).translate(0, 0.8, 0), mat.sand, 0, 6, 0, g);
    add(new THREE.SphereGeometry(3.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat.gold, 0, 7.6, 0, g);
    [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]].forEach(([x, z]) => {
      add(new THREE.CylinderGeometry(0.6, 0.6, 7.4, 8).translate(0, 3.7, 0), mat.sand, x, 0, z, g);
      add(new THREE.SphereGeometry(0.7, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat.sand, x, 7.4, z, g);
    });
    add(box(14, 5, 5.5), mat.brick, -17, 0, -12, g);
    [-4, 0, 4].forEach((dx) => add(new THREE.SphereGeometry(dx ? 1.6 : 2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.sand, -17 + dx, 5, -12, g));
    add(box(14, 6, 6), mat.brick, 16, 0, -8, g);
  }

  // Baitul Mukarram: the white cube of the national mosque
  {
    const g = new THREE.Group(); g.position.set(SITES.mukarram.x, 0, SITES.mukarram.z); lm.add(g);
    add(box(24, 1.6, 24), mat.marble, 0, 0, 0, g);
    add(box(13, 12, 13), mat.white, 0, 1.6, 0, g);
    add(box(13.2, 1, 13.2), mat.dark, 0, 10.6, 0, g);
    add(box(20, 4, 5), mat.white, 0, 1.6, 9.5, g);
    add(new THREE.CylinderGeometry(0.7, 0.9, 20, 8).translate(0, 10, 0), mat.white, 9, 1.6, -9, g);
  }

  // Star Mosque (Tara Masjid): five white domes
  {
    const g = new THREE.Group(); g.position.set(SITES.star.x, 0, SITES.star.z); lm.add(g);
    add(box(12, 4, 6), mat.white, 0, 0, 0, g);
    [-4, 0, 4].forEach((dx) => add(new THREE.SphereGeometry(dx ? 1.6 : 2.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.white, dx, 4, 0, g));
    [[-6, -3], [6, -3], [-6, 3], [6, 3]].forEach(([x, z]) => add(new THREE.CylinderGeometry(0.4, 0.4, 6, 8).translate(0, 3, 0), mat.white, x, 0, z, g));
  }

  // Shapla Chattar: the water-lily fountain of Motijheel
  {
    const g = new THREE.Group(); g.position.set(SITES.shapla.x, 0, SITES.shapla.z); lm.add(g);
    add(new THREE.CylinderGeometry(1, 1.4, 3, 12).translate(0, 1.5, 0), mat.white, 0, -0.9, 0, g);
    const petal = new THREE.SphereGeometry(1, 12, 8).scale(1.2, 0.35, 3.2).translate(0, 0, 2.4);
    for (let i = 0; i < 12; i++) {
      const p = add(petal, mat.white, 0, 2.6 + (i % 2) * 0.5, 0, g);
      p.rotation.set(-0.7 - (i % 2) * 0.35, (i / 12) * Math.PI * 2, 0, "YXZ");
    }
    add(new THREE.SphereGeometry(1.1, 12, 8), mat.gold, 0, 3.6, 0, g);
  }

  // Bangladesh Bank tower, Motijheel
  add(box(9, 38, 9), mat.white, 118, 0, 96);
  add(box(9.4, 1, 9.4), mat.dark, 118, 36, 96);

  // Hatirjheel: the swooping white bridges
  [[[52, -44], [44, -24]], [[118, -30], [104, -4]], [[122, 8], [104, 22]]].forEach(([a, b]) => {
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, 5, (a[1] + b[1]) / 2);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0], 0.3, a[1]), mid, new THREE.Vector3(b[0], 0.3, b[1]));
    add(new THREE.TubeGeometry(curve, 30, 0.6, 6), mat.white, 0, 0, 0);
    const deck = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0], 0.8, a[1]), new THREE.Vector3(mid.x, 1.6, mid.z), new THREE.Vector3(b[0], 0.8, b[1]));
    add(new THREE.TubeGeometry(deck, 20, 1.1, 4), mat.concrete, 0, 0, 0);
  });

  // Shahjalal airport terminal
  add(box(14, 4, 60), mat.white, 126, 0, -296);
  add(box(10, 1, 56), mat.glass, 126, 4, -296);
  add(new THREE.CylinderGeometry(0.8, 1.2, 12, 8).translate(0, 6, 0), mat.white, 136, 0, -270);
  add(box(3.4, 2.4, 3.4), mat.glass, 136, 12, -270);

  // an aeroplane on approach
  const plane = new THREE.Group();
  add(box(1.1, 1.1, 8), mat.white, 0, -0.55, 0, plane);
  add(box(9, 0.25, 1.8), mat.white, 0, 0, 0.5, plane);
  add(box(3.4, 0.2, 1), mat.white, 0, 0, -3.3, plane);
  add(box(0.2, 1.8, 1.2), mat.red, 0, 0.3, -3.4, plane);
  scene.add(plane);

  /* ---------- Metro Rail line 6: viaduct, stations, trains ---------- */
  const DECK_Y = 6;
  {
    const pts = metroCurve.getSpacedPoints(Math.floor(metroCurve.getLength() / 7));
    const pillars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.7, 1, 8).translate(0, 0.5, 0), mat.concrete, pts.length);
    pts.forEach((p, i) => { dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, DECK_Y, 1); dummy.updateMatrix(); pillars.setMatrixAt(i, dummy.matrix); });
    pillars.castShadow = true; scene.add(pillars);
    const segs = metroCurve.getSpacedPoints(Math.floor(metroCurve.getLength() / 2));
    const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat.concrete, segs.length - 1);
    for (let i = 0; i < segs.length - 1; i++) {
      const a = segs[i], b = segs[i + 1];
      dummy.position.set((a.x + b.x) / 2, DECK_Y + 0.4, (a.z + b.z) / 2);
      dummy.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), 0);
      dummy.scale.set(3.6, 0.8, a.distanceTo(b) + 0.15); dummy.updateMatrix(); deck.setMatrixAt(i, dummy.matrix);
    }
    deck.castShadow = deck.receiveShadow = true; scene.add(deck);
    [0.02, 0.2, 0.4, 0.55, 0.7, 0.86, 0.995].forEach((u) => {
      const p = metroCurve.getPointAt(u), t = metroCurve.getTangentAt(u);
      const s = add(box(6, 2.6, 16), mat.white, p.x, DECK_Y - 0.6, p.z, lm, Math.atan2(t.x, t.z));
      add(box(7, 0.5, 17), mat.glass, 0, 2.6, 0, s);
    });
  }
  const CARS = 6, TRAINS = 2;
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.7, 4.4).translate(0, 0.85, 0), M(0xf2f2ef, { roughness: 0.4, emissive: 0xffd9a0, emissiveIntensity: 0 }), CARS * TRAINS);
  const carStripe = new THREE.InstancedMesh(new THREE.BoxGeometry(1.86, 0.3, 4.44).translate(0, 0.55, 0), M(0xc8202a), CARS * TRAINS);
  carBody.castShadow = true; scene.add(carBody, carStripe);
  const metroLen = metroCurve.getLength();

  /* ---------- traffic: rickshaws, CNGs, buses ---------- */
  const lanes = [];
  ROADS.forEach((r) => { for (let i = 0; i < r.pts.length - 1; i++) lanes.push({ a: r.pts[i], b: r.pts[i + 1], main: true }); });
  for (let i = 0; i < 90; i++) {
    const g = pick(gridLines), a = R(-300, 260), len = R(40, 140), vert = rnd() < 0.5;
    const A = vert ? [g, a] : [a, g], B = vert ? [g, a + len] : [a + len, g];
    if (inCity(A[0], A[1]) && inCity(B[0], B[1])) lanes.push({ a: A, b: B, main: false });
  }
  const NV = MOBILE ? 260 : 520;
  const veh = [];
  const RICK = [0xe63946, 0xf4a261, 0x2a9d8f, 0xe9c46a, 0x8d5bd6, 0xff6f91, 0x3a86ff, 0x0f9d58];
  for (let i = 0; i < NV; i++) {
    const L = pick(lanes), k = rnd();
    const kind = L.main ? (k < 0.45 ? 0 : k < 0.75 ? 1 : 2) : k < 0.85 ? 0 : 1; // 0 rickshaw, 1 CNG, 2 bus
    veh.push({ L, t: rnd(), dir: rnd() < 0.5 ? 1 : -1, v: kind === 0 ? R(1.2, 2.2) : R(3, 6), kind, lane: R(0.6, 1.8) });
  }
  const vehMesh = new THREE.InstancedMesh(unitBox, M(0xffffff, { roughness: 0.6 }), NV);
  veh.forEach((v, i) => vehMesh.setColorAt(i, col(v.kind === 0 ? pick(RICK) : v.kind === 1 ? 0x1e9a52 : pick([0xd13b2e, 0x2f6fb0, 0xe0b23c, 0x4c9a52]))));
  vehMesh.castShadow = true; scene.add(vehMesh);
  const VSIZE = [[0.7, 1.1, 1.3], [0.9, 1.1, 1.5], [1.6, 1.9, 5.2]];
  function updateTraffic(dt) {
    veh.forEach((v, i) => {
      const [ax, az] = v.L.a, [bx, bz] = v.L.b;
      const len = Math.hypot(bx - ax, bz - az);
      v.t += (v.v * dt * v.dir) / len;
      if (v.t > 1) { v.t = 1; v.dir = -1; } else if (v.t < 0) { v.t = 0; v.dir = 1; }
      const nx = (bz - az) / len, nz = -(bx - ax) / len;
      const off = v.lane * v.dir;
      const s = VSIZE[v.kind];
      dummy.position.set(lerp(ax, bx, v.t) + nx * off, 0.05, lerp(az, bz, v.t) + nz * off);
      dummy.rotation.set(0, Math.atan2(bx - ax, bz - az) + (v.dir < 0 ? Math.PI : 0), 0);
      dummy.scale.set(s[0], s[1], s[2]); dummy.updateMatrix(); vehMesh.setMatrixAt(i, dummy.matrix);
    });
    vehMesh.instanceMatrix.needsUpdate = true;
  }

  /* ---------- the Buriganga: launches and wooden nouka ---------- */
  const RIVER = WATER[0].pts;
  const riverZ = (x) => { for (let i = 0; i < RIVER.length - 1; i++) { const [x0, z0] = RIVER[i], [x1, z1] = RIVER[i + 1]; if (x >= x0 && x <= x1) return lerp(z0, z1, (x - x0) / (x1 - x0)); } return 250; };
  const boats = [];
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const hull = pick([0xc0392b, 0x2e6da4, 0x1f8a5f, 0xd98e2b]);
    add(box(3.2, 1.3, 11), M(hull), 0, 0, 0, g);
    add(box(2.9, 1.4, 8.5), mat.white, 0, 1.3, -0.4, g);
    add(box(2.5, 1.2, 5.5), mat.white, 0, 2.7, -0.8, g);
    add(box(2.6, 0.2, 5.8), M(hull), 0, 3.9, -0.8, g);
    g.position.y = -0.7; scene.add(g);
    boats.push({ g, x: R(-320, 320), v: R(2, 4) * (rnd() < 0.5 ? 1 : -1), lane: R(-12, 12) });
  }
  const NN = 34;
  const nouka = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 4).scale(0.6, 0.35, 2.4), M(0x6b4a2f), NN);
  const noukaS = [];
  for (let i = 0; i < NN; i++) noukaS.push({ x: R(-340, 340), v: R(0.4, 1.4) * (rnd() < 0.5 ? 1 : -1), lane: R(-16, 16), r: rnd() * 6 });
  scene.add(nouka);
  function updateRiver(dt, time) {
    boats.forEach((b) => {
      b.x += b.v * dt; if (b.x > 360) b.x = -360; if (b.x < -360) b.x = 360;
      const z = riverZ(b.x) + b.lane, z2 = riverZ(b.x + 1) + b.lane;
      b.g.position.set(b.x, -0.6 + Math.sin(time * 1.3 + b.lane) * 0.08, z);
      b.g.rotation.y = Math.atan2(1, z2 - z) + (b.v < 0 ? Math.PI : 0);
    });
    noukaS.forEach((n, i) => {
      n.x += n.v * dt; if (n.x > 360) n.x = -360; if (n.x < -360) n.x = 360;
      dummy.position.set(n.x, -0.75, riverZ(n.x) + n.lane); dummy.rotation.set(0, Math.PI / 2 + Math.sin(time * 0.3 + n.r) * 0.3, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); nouka.setMatrixAt(i, dummy.matrix);
    });
    nouka.instanceMatrix.needsUpdate = true;
  }

  /* ---------- the promoted tower (sinks away in the ranking section) ---------- */
  const promo = new THREE.Group(); promo.position.set(SITES.promo.x, 0, SITES.promo.z); scene.add(promo);
  add(box(12, 50, 12), mat.glass, 0, 0, 0, promo);
  const crownMat = M(0x22060f, { emissive: 0xff2e7a, emissiveIntensity: 1.5 });
  add(box(12.8, 3, 12.8), crownMat, 0, 44, 0, promo);
  {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const x = c.getContext("2d"); x.fillStyle = "#ff2e7a"; x.fillRect(0, 0, 512, 128);
    x.fillStyle = "#fff"; x.font = "700 64px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("SPONSORED", 256, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    sign.position.set(0, 53, 0); promo.add(sign);
    const back = sign.clone(); back.rotation.y = Math.PI; promo.add(back);
  }

  /* ---------- finalist beacons ---------- */
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const beacons = FIN.map((f) => {
    const h = f.home;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 4.5, 90, 24, 1, true).translate(0, 45, 0), beamMat.clone());
    beam.position.set(h.x, h.h, h.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(h.w, h.d) * 0.75, Math.max(h.w, h.d) * 0.95, 48), ringMat.clone());
    ring.rotation.x = -Math.PI / 2; ring.position.set(h.x, 0.15, h.z);
    scene.add(beam, ring);
    return { beam, ring };
  });

  /* ---------- the founding building: 100 flats, 37 lights on ---------- */
  const FOUND = SITES.found;
  const fb = new THREE.Group(); fb.position.set(FOUND.x, 0, FOUND.z); scene.add(fb);
  const FW = 16, FHt = 32, FD = 10;
  add(box(FW, FHt, FD), M(0xefe4cb), 0, 0, 0, fb);
  add(box(FW + 0.8, 0.8, FD + 0.8), M(0xd8cdb4), 0, FHt, 0, fb);
  add(box(2, 1.6, 2), mat.dark, -4, FHt + 0.8, -1, fb);
  add(box(20, 0.4, 16), mat.sand, 0, 0, 2, fb);
  const litSet = new Set();
  { let s2 = 7; while (litSet.size < 37) { s2 = (s2 * 48271) % 2147483647; const n = (s2 % 100) + 1; if (n !== 38) litSet.add(n); } }
  const fc = document.createElement("canvas"); fc.width = 320; fc.height = 640;
  const fe = document.createElement("canvas"); fe.width = 320; fe.height = 640;
  const fTex = new THREE.CanvasTexture(fc), fEm = new THREE.CanvasTexture(fe);
  fTex.colorSpace = fEm.colorSpace = THREE.SRGBColorSpace;
  const winRect = (n) => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return [14 + c * 30, 640 - 76 - r * 56, 22, 36]; };
  function drawFacade() {
    const x = fc.getContext("2d"), e = fe.getContext("2d");
    x.fillStyle = "#efe4cb"; x.fillRect(0, 0, 320, 640);
    e.fillStyle = "#000"; e.fillRect(0, 0, 320, 640);
    for (let r = 0; r < 10; r++) { x.fillStyle = "#d8ccb2"; x.fillRect(0, 640 - 36 - r * 56, 320, 6); }
    x.fillStyle = "#3b3a38"; x.fillRect(130, 594, 60, 46);
    for (let n = 1; n <= 100; n++) {
      const [wx, wy, ww, wh] = winRect(n), on = litSet.has(n);
      x.fillStyle = on ? "#ffcf8a" : "#26303a"; x.fillRect(wx, wy, ww, wh);
      x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(wx + ww / 2 - 1, wy, 2, wh);
      if (on) { e.fillStyle = "#ffc27a"; e.fillRect(wx, wy, ww, wh); }
    }
    fTex.needsUpdate = fEm.needsUpdate = true;
  }
  drawFacade();
  const faceMat = new THREE.MeshStandardMaterial({ map: fTex, emissiveMap: fEm, emissive: 0xffffff, emissiveIntensity: 1, roughness: 0.8 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(FW, FHt), faceMat);
  face.position.set(0, FHt / 2, FD / 2 + 0.02); fb.add(face);
  const markMat = new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0, toneMapped: false });
  const [mx, my, mw, mh] = winRect(38);
  const mark = new THREE.Mesh(new THREE.PlaneGeometry((mw / 320) * FW * 1.5, (mh / 640) * FHt * 1.3), markMat);
  mark.position.set(((mx + mw / 2) / 320 - 0.5) * FW, (1 - (my + mh / 2) / 640) * FHt, FD / 2 + 0.05); fb.add(mark);
  let joined = claimed === 38;
  if (joined) { litSet.add(38); drawFacade(); }

  /* ---------- post: tilt-shift + glow ---------- */
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const post = new THREE.ShaderMaterial({
    uniforms: { tDiff: { value: rt.texture }, uRes: { value: new THREE.Vector2() }, uFocus: { value: 0.5 }, uBand: { value: 0.1 }, uAmt: { value: 6 }, uNight: U.uNight },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `
      uniform sampler2D tDiff; uniform vec2 uRes; uniform float uFocus, uBand, uAmt, uNight;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiff, vUv).rgb;
        float d = abs(vUv.y - uFocus);
        float r = smoothstep(uBand, uBand + .38, d) * uAmt;
        vec3 acc = c, glow = vec3(0.);
        for (int i = 0; i < 16; i++) {
          float fi = float(i) + .5, a = fi * 2.39996, rr = sqrt(fi / 16.);
          vec2 o = vec2(cos(a), sin(a)) * rr;
          acc += texture2D(tDiff, vUv + o * r / uRes).rgb;
          glow += max(texture2D(tDiff, vUv + o * (7. + r) * 1.8 / uRes).rgb - .75, 0.);
        }
        c = acc / 17. + glow / 16. * (.35 + uNight * .9);
        vec2 q = vUv - .5; c *= 1. - dot(q, q) * .6;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const postScene = new THREE.Scene();
  const tri = new THREE.BufferGeometry();
  tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const postMesh = new THREE.Mesh(tri, post); postMesh.frustumCulled = false; postScene.add(postMesh);
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(PR); renderer.setSize(w, h, false);
    rt.setSize(Math.floor(w * PR), Math.floor(h * PR));
    post.uniforms.uRes.value.set(w * PR, h * PR);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();

  /* ---------- labels ---------- */
  const tagsEl = $("#tags");
  const TAGS = [
    ...DISTRICTS.map((d) => ({ kind: "area", text: d.name, bn: d.bn, x: d.x, y: 4, z: d.z })),
    { kind: "lm", text: "Jatiya Sangsad Bhaban", bn: "জাতীয় সংসদ ভবন", x: SITES.sangsad.x, y: 32, z: SITES.sangsad.z },
    { kind: "lm", text: "Shaheed Minar", bn: "শহীদ মিনার", x: SITES.minar.x, y: 24, z: SITES.minar.z },
    { kind: "lm", text: "Smriti Soudho, Savar", bn: "জাতীয় স্মৃতিসৌধ", x: SITES.savar.x, y: 42, z: SITES.savar.z },
    { kind: "lm", text: "Ahsan Manzil", bn: "আহসান মঞ্জিল", x: SITES.ahsan.x, y: 24, z: SITES.ahsan.z },
    { kind: "lm", text: "Lalbagh Fort", bn: "লালবাগ কেল্লা", x: SITES.lalbagh.x, y: 12, z: SITES.lalbagh.z },
    { kind: "lm", text: "Baitul Mukarram", bn: "বায়তুল মোকাররম", x: SITES.mukarram.x, y: 16, z: SITES.mukarram.z },
    { kind: "lm", text: "Hatirjheel", bn: "হাতিরঝিল", x: 110, y: 6, z: -20 },
    { kind: "lm", text: "Buriganga", bn: "বুড়িগঙ্গা", x: -60, y: 2, z: 240 },
    { kind: "lm", text: "Metro Rail", bn: "মেট্রোরেল", x: -118, y: 10, z: -30 },
    { kind: "lm", text: "Shapla Chattar", bn: "শাপলা চত্বর", x: SITES.shapla.x, y: 8, z: SITES.shapla.z },
    { kind: "lm", text: "Shahjalal Airport", bn: "শাহজালাল বিমানবন্দর", x: SITES.airport.x, y: 8, z: SITES.airport.z },
  ];
  TAGS.forEach((t) => {
    const el = document.createElement("span");
    el.className = "tag tag--" + t.kind;
    el.innerHTML = `${t.text}<small lang="bn">${t.bn}</small>`;
    tagsEl.appendChild(el);
    t.el = el; t.v = new THREE.Vector3(t.x, t.y, t.z); t.op = -1;
  });

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const peek = $("#peek");
  const CLAUSES = ["fewer than 3 bedrooms", "no lift or generator", "over ৳1.5 crore", "more than 30 min from Motijheel", "no good school close by"];
  let peekTimer = 0;
  function pickAt(cx, cy) {
    ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(buildings, false)[0];
    return hit ? hit.instanceId : -1;
  }
  const areaWhy = {
    dhanmondi: "Leafy, near the lake, good schools", mirpur: "Close to Metro stations", uttara: "Planned sectors, Metro to Motijheel",
    gulshan: "Diplomatic zone, top of the budget", banani: "Busy, pricey, close to everything", bashundhara: "Newer blocks, wide roads",
    tejgaon: "Central, mixed commercial", mohammadpur: "Good value, lots of families", motijheel: "Mostly offices", olddhaka: "Historic lanes, tight plots",
    badda: "Good value, growing fast", jatrabari: "Affordable, busy junction",
  };
  canvas.addEventListener("click", (e) => {
    const id = pickAt(e.clientX, e.clientY);
    if (id < 0) { closePeek(); return; }
    const h = homes[id];
    U.uPick.value = id;
    const dropped = h.rank <= S.step - 0.5;
    const fi = h.fin ? h.fin - 1 : -1;
    const score = fi >= 0 ? [96, 93, 91][fi] : dropped ? Math.round(18 + h.seed * 30) : Math.round(52 + h.seed * 34);
    $("#peekScore").textContent = score;
    $("#peekTitle").textContent = `${h.floors}-storey block, ${h.dist.name}`;
    $("#peekWhy").textContent = dropped ? `Filtered out: ${CLAUSES[h.rank - 1]}.` : fi >= 0 ? "One of your three matches." : areaWhy[h.dist.id] + ".";
    $("#peekUnsure").textContent = dropped ? "" : `Still checking: ${pick(["gas connection", "parking", "hand-over date", "service charge", "which way it faces"])}.`;
    peek.hidden = false;
    clearTimeout(peekTimer); peekTimer = setTimeout(closePeek, 5200);
  });
  function closePeek() { peek.hidden = true; U.uPick.value = -1; }
  $(".peek__x").addEventListener("click", closePeek);
  let hoverT = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (MOBILE || performance.now() - hoverT < 90) return;
    hoverT = performance.now();
    canvas.style.cursor = pickAt(e.clientX, e.clientY) >= 0 ? "pointer" : "";
  });

  const claim = () => {
    if (joined) return;
    joined = true; litSet.add(38); drawFacade();
  };

  return {
    renderer, scene, camera, U, sun, hemi, THEME, water, waterMat, groundMat, farGround, post, postScene, postCam, rt,
    resize, homes, FIN, beacons, promo, crownMat, carBody, carStripe, metroCurve, metroLen, CARS, TRAINS, DECK_Y,
    updateTraffic, updateRiver, plane, TAGS, remaining, TOTAL, markMat, faceMat, FOUND, FHt, SUN_DAY, SUN_NIGHT,
    flood, claim, isJoined: () => joined, setPR: (v) => { PR = v; resize(); }, getPR: () => PR,
  };
}

/* =====================================================================
   Scroll story
   ===================================================================== */
const S = { hero: 1, step: 0, match: -1, lift: [0, 0, 0], glow: [0, 0, 0], sink: 0, rise: 0, fit: 0, found: 0, end: 0, areas: 0 };
let sec = {}, docH = 0, anchors = [];

const P = (x, y, z, r, el, az) => ({ x, y, z, r, el, az });
function measure() {
  const top = (id) => { const e = $(id); const b = e.getBoundingClientRect(); return { top: b.top + scrollY, h: b.height }; };
  sec = { brief: top("#brief"), matches: top("#matches"), fit: top("#fit"), founding: top("#founding"), faq: top("#faq"), final: top("#final") };
  docH = document.documentElement.scrollHeight;
  const vh = innerHeight;
  const B = sec.brief, Mt = sec.matches, Fi = sec.fit, Fo = sec.founding;
  const narrow = innerWidth < 760;
  const HERO = narrow ? P(-40, 0, -20, 640, 44, 14) : P(-50, 0, 10, 520, 34, 18);
  const fin = city ? city.FIN.map((f) => f.home) : [];
  const fp = (i, az, el) => { const h = fin[i]; return h ? P(h.x + (narrow ? 0 : -9), h.h * 0.55, h.z, narrow ? 95 : 72, el, az) : HERO; };
  const F = city ? city.FOUND : { x: 0, z: 0 };
  const FH = city ? city.FHt : 30;
  anchors = [
    [0, HERO],
    [B.top, narrow ? P(-50, 0, -40, 660, 52, 8) : P(-60, 0, -30, 560, 48, 8)],
    [B.top + B.h - vh, narrow ? P(-70, 0, -90, 680, 66, -4) : P(-80, 0, -80, 600, 62, -6)],
  ];
  const span = Mt.h - vh;
  [[34, 24], [-38, 22], [22, 26]].forEach(([az, el], i) => {
    anchors.push([Mt.top + span * (i / 3 + 0.06), fp(i, az, el)]);
    anchors.push([Mt.top + span * ((i + 1) / 3 - 0.08), fp(i, az + 8, el)]);
  });
  const fs = Fi.h - vh;
  anchors.push([Fi.top + fs * 0.05, P(city ? 70 : 0, 18, -2, narrow ? 260 : 200, 22, 34)]);
  anchors.push([Fi.top + fs * 0.4, P(55, 12, -4, narrow ? 290 : 220, 26, 30)]);
  anchors.push([Fi.top + fs * 0.85, narrow ? P(-70, 0, -110, 560, 44, 14) : P(-80, 0, -100, 470, 40, 16)]);
  anchors.push([Fo.top - vh * 0.25, P(F.x - (narrow ? 0 : 22), FH * 0.55, F.z, narrow ? 130 : 92, 10, -6)]);
  anchors.push([Fo.top + Fo.h - vh, P(F.x - (narrow ? 0 : 22), FH * 0.55, F.z, narrow ? 124 : 86, 9, 6)]);
  anchors.push([sec.faq.top + vh * 0.2, P(0, 0, -20, 620, 50, -20)]);
  anchors.push([docH - vh, P(-40, 0, -40, 560, 32, -48)]);
  anchors.sort((a, b) => a[0] - b[0]);
}

function poseAt(y) {
  if (y <= anchors[0][0]) return { ...anchors[0][1] };
  for (let i = 0; i < anchors.length - 1; i++) {
    const [ya, a] = anchors[i], [yb, b] = anchors[i + 1];
    if (y <= yb) {
      const t = ease(clamp((y - ya) / Math.max(1, yb - ya)));
      const far = Math.hypot(b.x - a.x, b.z - a.z);
      const o = {};
      for (const k in a) o[k] = lerp(a[k], b[k], t);
      o.r += Math.sin(Math.PI * t) * Math.min(far * 0.55, 260); // pull back when travelling across town
      o.el += Math.sin(Math.PI * t) * Math.min(far * 0.06, 18);
      return o;
    }
  }
  return { ...anchors[anchors.length - 1][1] };
}

function story(y) {
  const vh = innerHeight;
  const B = sec.brief, Mt = sec.matches, Fi = sec.fit, Fo = sec.founding;
  S.hero = 1 - clamp(y / (vh * 0.8));
  const bp = clamp((y - B.top) / (B.h - vh));
  let step = 0;
  if (y >= B.top) {
    const s = clamp((bp - 0.05) / 0.85) * 5;
    const k = Math.min(4, Math.floor(s)), f = s - k;
    step = s >= 5 ? 5 : k + sstep(0.15, 0.85, f);
  }
  const restoreA = Fi.top, restoreB = Fi.top + (Fi.h - vh) * 0.15;
  if (y > restoreA) step = 5 * (1 - sstep(restoreA, restoreB, y));
  S.step = step;
  S.areas = sstep(B.top - vh * 0.4, B.top, y) * (1 - sstep(B.top + (B.h - vh) * 0.8, B.top + B.h - vh, y));

  const mp = clamp((y - Mt.top) / (Mt.h - vh));
  const inM = y >= Mt.top - vh * 0.1 && y <= Mt.top + Mt.h - vh * 0.6;
  const mi = Math.min(2, Math.floor(mp * 3));
  S.match = inM && mp * 3 - mi > 0.08 && mp < 0.995 ? mi : -1;
  S.lift = [0, 1, 2].map((i) => (inM ? sstep(0.1, 0.35, mp * 3 - i) * (1 - sstep(0.9, 1.05, mp * 3 - i)) : 0));

  S.fit = clamp((y - Fi.top) / (Fi.h - vh));
  S.sink = sstep(0.15, 0.45, S.fit);
  S.rise = y > Fi.top ? sstep(0.5, 0.75, S.fit) * (1 - sstep(Fo.top - vh * 0.6, Fo.top - vh * 0.1, y)) : 0;
  const briefGlow = sstep(4.6, 5, step) * (y < Fi.top ? 1 : 0);
  S.glow = [0, 1, 2].map((i) => Math.max(briefGlow * (inM ? 0.4 : 1), inM ? S.lift[i] : 0, S.rise));
  S.found = sstep(Fo.top - vh * 0.9, Fo.top - vh * 0.1, y) * (1 - sstep(sec.faq.top - vh * 0.5, sec.faq.top + vh * 0.1, y));
  S.end = sstep(sec.faq.top, docH - vh, y);
}

/* DOM side of the story */
const clauses = $$(".clause");
const stepsLi = $$(".brief__steps li");
const cards = $$(".card");
const countEl = $("#count");
const rankEl = $("#rank");
const rows = $$(".rank__row", rankEl);
const leader = $("#leader");
let lastCount = -1, lastMatch = -2, lastFair = null;
function paintDOM() {
  clauses.forEach((c, i) => {
    c.classList.toggle("is-on", S.step > i + 0.5);
    c.classList.toggle("is-now", S.step > i + 0.5 && S.step < i + 1.5 && S.step < 4.99);
  });
  stepsLi.forEach((li, i) => li.style.setProperty("--f", clamp(S.step - i).toFixed(3)));
  const n = city ? city.remaining(Math.min(S.step, 5)) : Math.round(2400 * Math.pow(0.3, S.step) + 3);
  if (n !== lastCount) { countEl.textContent = n.toLocaleString("en-IN"); lastCount = n; }
  if (S.match !== lastMatch) {
    cards.forEach((c, i) => { c.classList.toggle("is-on", i === S.match); if (i === S.match) countUp($("b", c)); });
    lastMatch = S.match;
  }
  const fair = S.fit > 0.42;
  if (fair !== lastFair) {
    rows.forEach((r, i) => r.style.setProperty("--pos", fair ? (i === 0 ? 3 : i - 1) : i));
    rankEl.classList.toggle("is-fair", fair);
    lastFair = fair;
  }
}

/* =====================================================================
   Frame loop
   ===================================================================== */
const cur = { x: 0, y: 0, z: 0, r: 500, el: 30, az: 0 };
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener("pointermove", (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
let first = true, last = performance.now(), slow = 0, night = root.dataset.theme === "light" ? 0 : 1;
const tgt = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), carM = new THREE.Matrix4();
const FAR_DAY = new THREE.Color(0x8e9f63), FAR_NIGHT = new THREE.Color(0x2c3526);

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (lenis) lenis.raf(now);
  const y = scrollY;
  story(y);
  paintDOM();
  if (!city) return;
  const c = city, U = c.U;
  U.uTime.value += dt;
  const time = U.uTime.value;

  // theme: blend dusk ↔ day
  const wantNight = root.dataset.theme === "light" ? 0 : 1;
  night += (wantNight - night) * Math.min(1, dt * (REDUCED ? 60 : 2.2));
  U.uNight.value = night;
  const D = c.THEME.day, N = c.THEME.night;
  c.scene.background.copy(D.bg).lerp(N.bg, night);
  c.scene.fog.color.copy(c.scene.background);
  c.hemi.color.copy(D.hemiSky).lerp(N.hemiSky, night);
  c.hemi.groundColor.copy(D.hemiGround).lerp(N.hemiGround, night);
  c.hemi.intensity = lerp(D.hemiI, N.hemiI, night);
  c.sun.color.copy(D.sun).lerp(N.sun, night);
  c.sun.intensity = lerp(D.sunI, N.sunI, night);
  c.groundMat.color.copy(D.ground).lerp(N.ground, night);
  c.farGround.material.color.copy(FAR_DAY).lerp(FAR_NIGHT, night);
  c.waterMat.color.copy(D.water).lerp(N.water, night);
  c.faceMat.emissiveIntensity = lerp(0.25, 0.85, night);
  c.carBody.material.emissiveIntensity = night * 0.35;
  c.flood.forEach((m) => (m.emissiveIntensity = night * 0.32));

  // story → shaders
  U.uStep.value = S.step;
  U.uLift.value.set(...S.lift.map((l, i) => Math.max(l, S.rise * 0.6)));
  U.uGlow.value.set(...S.glow);
  U.uDim.value = 0.8 * S.found;
  c.beacons.forEach((b, i) => {
    const g = S.glow[i];
    b.beam.material.opacity = g * (0.08 + night * 0.1) * (1 - S.found) * (1 - 0.85 * (1 - sstep(60, 260, cur.r)));
    b.ring.material.opacity = g * 0.9;
    b.beam.position.y = c.FIN[i].home.h + U.uLift.value.getComponent(i) * 5;
  });
  c.promo.position.y = -S.sink * 58;
  c.promo.visible = S.sink < 0.999;
  c.crownMat.emissiveIntensity = 1.2 + Math.sin(time * 4) * 0.5;
  c.markMat.opacity = c.isJoined() ? 0 : (0.35 + 0.35 * Math.sin(time * 3)) * S.found;

  // moving things
  if (!REDUCED) { c.updateTraffic(dt); c.updateRiver(dt, time); }
  {
    for (let t = 0; t < c.TRAINS; t++) {
      const phase = ((time * 9) / c.metroLen + t * 0.5) % 2;
      const u0 = phase < 1 ? phase : 2 - phase;
      for (let i = 0; i < c.CARS; i++) {
        const u = clamp(u0 + (i * 4.6 / c.metroLen) * (phase < 1 ? -1 : 1), 0, 1);
        const p = c.metroCurve.getPointAt(u, tmp), tg = c.metroCurve.getTangentAt(u, tmp2);
        carM.makeRotationY(Math.atan2(tg.x, tg.z));
        carM.setPosition(p.x + (t ? 0.9 : -0.9) * tg.z, c.DECK_Y + 0.8, p.z - (t ? 0.9 : -0.9) * tg.x);
        c.carBody.setMatrixAt(t * c.CARS + i, carM); c.carStripe.setMatrixAt(t * c.CARS + i, carM);
      }
    }
    c.carBody.instanceMatrix.needsUpdate = c.carStripe.instanceMatrix.needsUpdate = true;
  }
  {
    const pt = (time * 0.035) % 1;
    c.plane.position.set(110 + 0, lerp(70, 2, sstep(0, 0.8, pt)), lerp(-60, -330, pt));
    c.plane.rotation.set(-0.12 * (1 - sstep(0.7, 0.8, pt)), Math.PI, 0);
    c.plane.visible = pt < 0.9;
  }

  // camera
  const want = poseAt(y);
  mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.5);
  mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.5);
  if (!REDUCED) {
    want.az += Math.sin(time * 0.05) * 7 * S.hero + Math.sin(time * 0.04) * 10 * S.end + (MOBILE ? 0 : mouse.x * 4);
    want.el += MOBILE ? 0 : -mouse.y * 2;
  }
  const k = first || REDUCED ? 1 : 1 - Math.exp(-dt * 3.2);
  for (const key of ["x", "y", "z", "r", "el", "az"]) cur[key] += (want[key] - cur[key]) * k;
  first = false;
  const e = cur.el * DEG, a = cur.az * DEG;
  tgt.set(cur.x, cur.y, cur.z);
  c.camera.position.set(cur.x + cur.r * Math.cos(e) * Math.sin(a), cur.y + cur.r * Math.sin(e), cur.z + cur.r * Math.cos(e) * Math.cos(a));
  c.camera.lookAt(tgt);
  const close = 1 - sstep(60, 400, cur.r);
  c.scene.fog.density = lerp(0.00105, 0.0024, close) * lerp(0.6, 1, night);

  // sun + shadow frustum follow the camera target
  const sd = tmp.copy(c.SUN_DAY).lerp(c.SUN_NIGHT, night).normalize();
  c.sun.position.copy(tgt).addScaledVector(sd, 700);
  c.sun.target.position.copy(tgt);
  const half = clamp(cur.r * 0.8, 70, 440);
  const sc = c.sun.shadow.camera;
  if (Math.abs(sc.right - half) > 1) { sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix(); }

  // labels
  const W = innerWidth, H = innerHeight;
  const lmOn = Math.max(S.hero, S.end) * (1 - S.areas);
  c.TAGS.forEach((t) => {
    let op = (t.el.classList.contains("tag--area") ? S.areas : lmOn) * (1 - S.found);
    tmp.copy(t.v).project(c.camera);
    const sx = (tmp.x + 1) / 2 * W, sy = (1 - tmp.y) / 2 * H;
    if (!MOBILE && S.hero > 0.5 && sx < W * 0.46) op = 0; // keep the headline clear
    if (tmp.z > 1 || sx < 40 || sx > W - 40 || sy < 80 || sy > H - 20) op = 0;
    if (op > 0.01) t.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
    const q = Math.round(op * 20) / 20;
    if (q !== t.op) { t.el.style.opacity = q; t.op = q; }
  });

  // leader line from the lifted flat to its card
  if (S.match >= 0 && !MOBILE) {
    const h = c.FIN[S.match].home;
    tmp.set(h.x, h.h + 5 * S.lift[S.match], h.z).project(c.camera);
    const card = cards[S.match].getBoundingClientRect();
    const ln = leader.querySelector("line"), cc = leader.querySelector("circle");
    const x1 = (tmp.x + 1) / 2 * W, y1 = (1 - tmp.y) / 2 * H;
    ln.setAttribute("x1", x1); ln.setAttribute("y1", y1); ln.setAttribute("x2", card.left); ln.setAttribute("y2", card.top + 40);
    cc.setAttribute("cx", x1); cc.setAttribute("cy", y1);
    leader.classList.add("is-on");
  } else leader.classList.remove("is-on");

  // tilt-shift focus follows the target
  tmp.copy(tgt).project(c.camera);
  c.post.uniforms.uFocus.value = clamp((tmp.y + 1) / 2, 0.2, 0.8);
  c.post.uniforms.uBand.value = lerp(0.08, 0.14, close);
  c.post.uniforms.uAmt.value = (MOBILE ? 5 : 7) * c.getPR() * lerp(1, 1.35, close) * (1 - 0.75 * S.found);

  c.renderer.setRenderTarget(c.rt);
  c.renderer.render(c.scene, c.camera);
  c.renderer.setRenderTarget(null);
  c.renderer.render(c.postScene, c.postCam);

  // adaptive quality
  if (dt > 0.03) slow += dt; else slow = Math.max(0, slow - dt * 0.5);
  if (slow > 1.5 && c.getPR() > 0.8) { c.setPR(Math.max(0.75, c.getPR() - 0.25)); slow = 0; }
}

function init() {
  measure();
  if (city) {
    addEventListener("resize", () => { measure(); city.resize(); });
    requestAnimationFrame(() => $(".stage").classList.add("is-ready"));
  } else addEventListener("resize", measure);
  requestAnimationFrame(frame);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => measure());
addEventListener("load", measure);
init();
