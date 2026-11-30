/* BashaScan — a procedurally generated tilt-shift miniature of Dhaka.
   One sentence narrows the whole city down to three glowing flats.
   startCity() boots the scene and returns a cleanup function (safe for React remounts). */
import * as THREE from "three";
import Lenis from "lenis";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { isJoined } from "@/lib/claim-store";
import { exploreAreas, flyover } from "@/lib/content";

export function startCity() {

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
const ac = new AbortController();
const on = (t, ev, fn, opt = {}) => t.addEventListener(ev, fn, { ...opt, signal: ac.signal });
let raf = 0;

/* =====================================================================
   Page UI owned by the engine (smooth scroll, nav, card count-up)
   ===================================================================== */
let lenis = null;
if (!REDUCED) lenis = new Lenis({ duration: 1.15, smoothWheel: true, autoRaf: false });

$$('a[href^="#"]').forEach((a) => on(a, "click", (e) => {
  const id = a.getAttribute("href");
  if (id === "#") return;
  const el = id === "#top" ? document.body : $(id);
  if (!el) return;
  e.preventDefault();
  if (a.dataset.tab) window.dispatchEvent(new Event("bs:agent-tab"));
  if (lenis) lenis.scrollTo(el, { duration: 2 });
  else el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
}));

const nav = $("#nav");
const onScrollUI = () => nav.classList.toggle("is-solid", scrollY > 40);
on(window, "scroll", onScrollUI, { passive: true }); onScrollUI();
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
// map dragging: an offset on top of the scroll story's camera (pan, turn, tilt, zoom); scrolling glides it back to zero
const NAV = { x: 0, z: 0, az: 0, el: 0, k: 1, y0: 0, dragged: false };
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
  renderer.shadowMap.type = THREE.PCFShadowMap;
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
  sun.shadow.radius = 2.5; // soft penumbra
  sun.shadow.blurSamples = 12;
  Object.assign(sun.shadow.camera, { near: 1, far: 1600 });
  scene.add(sun, sun.target);
  const SUN_DAY = new THREE.Vector3(-0.55, 0.62, 0.56).normalize();
  const SUN_NIGHT = new THREE.Vector3(0.5, 0.7, -0.3).normalize();

  const THEME = {
    day: { bg: col(0xe6dcc6), hemiSky: col(0xfff2dc), hemiGround: col(0x8a7a60), hemiI: 1.25, sun: col(0xffe2b8), sunI: 2.7, ground: col(0xffffff), water: col(0x4f8894) },
    night: { bg: col(0x15202b), hemiSky: col(0x7088c0), hemiGround: col(0x2a241c), hemiI: 0.95, sun: col(0xa9bcff), sunI: 0.7, ground: col(0xa9b0c2), water: col(0x1c4558) },
  };

  /* ---------- the map: one canvas mask drives ground, water, parks and plots ---------- */
  const WORLD = 1300, MS = 1280, GS = 2560, HW = WORLD / 2;
  const CITY_C = { x: -10, z: -10 }, CITY_R = 300;
  // the city reaches further north (Uttara) and east (Bashundhara, Badda, Aftabnagar) than south, where the Buriganga stops it
  const edgeAt = (a) => CITY_R + 95 * Math.max(0, Math.cos(a)) ** 1.5 + 210 * Math.max(0, -Math.sin(a)) ** 3 // north reaches Uttara
    + 18 * Math.sin(a * 3 + 1) + 12 * Math.sin(a * 7 + 2) + 8 * Math.sin(a * 13);
  const cityEdge = (x, z) => edgeAt(Math.atan2(z - CITY_C.z, x - CITY_C.x));
  const inCity = (x, z) => Math.hypot(x - CITY_C.x, z - CITY_C.z) < cityEdge(x, z);

  // Hatirjheel runs east from Karwan Bazar to Rampura; the Gulshan lake joins it from the north
  const HJ = [[22, 2], [45, -14], [75, -27], [105, -33], [135, -26], [160, -10], [184, 10], [202, 22]];
  const offsetLine = (pts, d) => pts.map((p, i) => { // shift a polyline sideways by d (averaged corner normals)
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / L) * d, p[1] + ((b[0] - a[0]) / L) * d];
  });
  const smoothPts = (p) => { // mirrors shapePath(): quadratic curves through polyline midpoints
    const out = [p[0]];
    let c = p[0];
    for (let i = 1; i < p.length - 1; i++) {
      const e = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
      for (let k = 1; k <= 10; k++) {
        const t = k / 10, u = 1 - t;
        out.push([u * u * c[0] + 2 * u * t * p[i][0] + t * t * e[0], u * u * c[1] + 2 * u * t * p[i][1] + t * t * e[1]]);
      }
      c = e;
    }
    out.push(p[p.length - 1]);
    return out;
  };
  const resample = (pts) => { // one point per world unit, with its heading
    const xs = [], zs = [], hs = [];
    let carry = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-6) continue;
      for (let d = carry; d < L; d += 1) { const t = d / L; xs.push(lerp(ax, bx, t)); zs.push(lerp(az, bz, t)); hs.push(Math.atan2(bx - ax, bz - az)); }
      carry = (Math.ceil(L - carry) + carry) - L;
    }
    return { xs, zs, hs, L: xs.length - 1 };
  };
  const WATER = [
    { t: "line", w: 42, pts: [[-680, 310], [-520, 300], [-330, 268], [-215, 245], [-100, 240], [0, 232], [100, 238], [200, 250], [300, 236], [420, 246], [680, 262]] }, // Buriganga
    { t: "line", w: 22, pts: [[-240, -680], [-250, -520], [-262, -300], [-270, -150], [-262, -20], [-255, 100], [-238, 200], [-215, 246]] }, // Turag
    { t: "line", w: 22, pts: [[430, -680], [418, -420], [400, -220], [385, 0], [392, 150], [380, 242]] }, // Balu
    { t: "line", w: 18, pts: HJ, hj: true }, // Hatirjheel
    { t: "line", w: 13, pts: [[118, -205], [135, -165], [124, -120], [140, -80], [122, -38]] }, // Gulshan–Banani lake, meeting Hatirjheel head-on (no tail for the lakeside road to run along)
    { t: "line", w: 12, pts: [[-152, 12], [-126, 0], [-106, 25], [-86, 14], [-70, 40]] }, // Dhanmondi lake
    { t: "rect", x: -60, z: -88, w: 102, d: 86 }, // Sangsad lake: the building stands in it; the South Plaza closes its south side
    { t: "line", w: 7, pts: [[-100, -146], [-80, -154], [-40, -154], [-20, -146]] }, // Crescent lake
    { t: "line", w: 10, pts: [[0, -500], [-10, -475], [-2, -445]] }, // Uttara lake
    { t: "rect", x: -318, z: -18, w: 6, d: 30 }, // Savar reflecting pool
    { t: "circle", x: 100, z: 126, r: 5.5 }, // Shapla Chattar pond
    { t: "line", w: 10, pts: [[200, 22], [230, 33], [270, 40], [320, 42], [360, 40], [395, 38]] }, // Rampura khal: Aftabnagar/Badda north, Banasree/Rampura south
  ];
  const PARKS = [
    { t: "rect", x: -60, z: -150, w: 104, d: 26 }, // Chandrima Udyan
    { t: "circle", x: 15, z: 50, r: 16 }, // Ramna Park
    { t: "circle", x: -15, z: 74, r: 16 }, // Suhrawardy Udyan
    { t: "circle", x: -175, z: -218, r: 30 }, // Botanical garden, Mirpur
    { t: "circle", x: -318, z: -52, r: 38 }, // Savar memorial grounds
    { t: "circle", x: 168, z: -128, r: 10 }, // Gulshan park
    { t: "circle", x: -40, z: 10, r: 9 },
    { t: "circle", x: 336, z: -180, r: 12 },
    { t: "circle", x: 60, z: 200, r: 7 },
  ];
  const METRO = [[-70, -462], [-40, -400], [-8, -345], [8, -295], [5, -250], [-30, -215], [-95, -190], [-150, -160], [-138, -120], [-124, -70], [-118, -30], [-75, -15], [-15, -12], [15, 12], [38, 40], [45, 72], [62, 96], [92, 108]];
  const AIRPORT = [[30, -640], [45, -440], [70, -340], [85, -280], [120, -245], [160, -232], [180, -225], [160, -190], [110, -170], [60, -135], [42, -110], [30, -50], [-15, -12]];
  const ROADS = [
    { w: 8, pts: new THREE.CatmullRomCurve3(METRO.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal").getSpacedPoints(320).map((p) => [p.x, p.z]) },
    // Airport Road: Uttara, past the airport's west side, out east to Khilkhet and Kuril, then south-west to Banani and Mohakhali
    { w: 8, pts: AIRPORT },
    { w: 6, pts: [[-150, -160], [-165, -60], [-142, 20], [-84, 68], [-22, 88], [40, 100]] }, // Mirpur Rd
    { w: 6, pts: [[176, -218], [190, -160], [197, -90], [200, -30], [200, 23], [206, 90], [204, 150], [170, 215]] }, // Pragati Sarani: Kuril, Notun Bazar, Badda, Merul Badda, Rampura Bridge
    { w: 6, pts: [[55, -150], [160, -118], [196, -112]] }, // Gulshan Ave → Badda
    { w: 7, pts: [[176, -218], [260, -232], [370, -238], [470, -242]] }, // 300 ft road: Kuril to Purbachal
    { w: 6, pts: [[92, 108], [63, 154], [0, 174], [-50, 196], [-88, 215], [-150, 214], [-200, 213]] }, // to Old Dhaka: behind Ahsan Manzil, between Lalbagh and the river, never in it
    { w: 6, pts: [[-15, -12], [60, 25], [120, 58], [240, 68], [350, 68]] }, // Hatirjheel → Rampura → Aftabnagar
    { w: 6, pts: [[-165, -60], [-220, -40], [-262, -30], [-330, -40]] }, // Savar road
    { w: 6, pts: [[40, -120], [12, -126], [-2, -135]] }, // Bijoy Sarani: Airport Road at Tejgaon to the Sangsad's north-east corner
    { w: 5, pts: [[92, 108], [200, 140], [290, 150]] },
    { w: 5, pts: offsetLine(HJ, 13.5).slice(0, -1) }, // Hatirjheel loop road, south bank (stops short of the founding tower)
    { w: 5, pts: offsetLine(HJ, -13.5) }, // and north bank
    { w: 6, pts: [[200, 2], [250, 3], [300, 0], [350, -2], [388, -4]] }, // Jahurul Islam Avenue: through the Aftabnagar gate, East West on its north side
  ];

  // Dhaka Elevated Expressway: rides above Airport Road from Uttara, its ramps landing beside the road at either end
  const EXPRESS = (() => {
    const e = resample(smoothPts(AIRPORT.slice(0, -1))); // Kawla to Tejgaon, over Airport Road
    e.ys = []; e.off = [];
    for (let k = 0; k <= e.L; k++) {
      const u = Math.min(k, e.L - k), o = 9 * (1 - sstep(30, 55, u)); // aside first, then down, so a low deck never sits over traffic
      e.ys.push(10 * sstep(5, 65, u)); e.off.push(o);
      e.xs[k] += Math.cos(e.hs[k]) * o; e.zs[k] -= Math.sin(e.hs[k]) * o;
    }
    return e;
  })();
  const ULOOP = [[238, 58], [229, 46], [214, 38], [200, 34], [188, 28], [176, 21]];
  const RAMPURA_LOOP = (() => {
    const e = resample(smoothPts(ULOOP));
    e.ys = e.xs.map((_, k) => 6.5 * sstep(0, 20, k) * sstep(e.L, e.L - 20, k)); // highest where it crosses Pragati Sarani
    return e;
  })();
  const rampRuns = [[], []];
  EXPRESS.off.forEach((o, k) => { if (o > 0.5 && k % 3 === 0) rampRuns[k < EXPRESS.L / 2 ? 0 : 1].push([EXPRESS.xs[k], EXPRESS.zs[k]]); });

  // landmark sites (buildings keep out)
  const SITES = {
    sangsad: { x: -60, z: -80 }, minar: { x: -52, z: 104 }, savar: { x: -318, z: -58 },
    ahsan: { x: 10, z: 197 }, lalbagh: { x: -122, z: 186 }, mukarram: { x: 42, z: 118 },
    star: { x: 58, z: 170 }, shapla: { x: 100, z: 126 }, promo: { x: 88, z: 4 }, found: { x: 182, z: 44 },
    airport: { x: 125, z: -360 },
    kamalapur: { x: 160, z: 84 }, curzon: { x: -10, z: 130 }, sadarghat: { x: 70, z: 207 },
    nsu: { x: 285, z: -195 }, brac: { x: 171, z: -62 }, ewu: { x: 240, z: -18 }, amphi: { x: 130, z: 10 },
    btv: { x: 232, z: 98 }, vihara: { x: 220, z: -48 }, bbStadium: { x: 130, z: 150 }, mirpurStadium: { x: -200, z: -128 },
    bcity: { x: -38, z: 34 }, jfp: { x: 215, z: -195 }, kuril: { x: 176, z: -218 }, gate: { x: 213, z: 2.4 }, rampuraBridge: { x: 200, z: 23 },
    bangabhaban: { x: 88, z: 152 }, gonobhaban: { x: -30, z: -182 }, novo: { x: 20, z: -142 }, mpHostels: { x: 2, z: -85 },
  };
  const KEEP = [
    { t: "rect", x: -60, z: -80, w: 64, d: 64 },
    { t: "rect", x: -52, z: 102, w: 34, d: 26 },
    { t: "rect", x: 10, z: 198, w: 54, d: 26 },
    { t: "rect", x: -122, z: 186, w: 58, d: 44 },
    { t: "rect", x: 42, z: 118, w: 26, d: 26 },
    { t: "rect", x: 58, z: 170, w: 18, d: 14 },
    { t: "circle", x: 100, z: 126, r: 12 },
    { t: "circle", x: 88, z: 4, r: 12 },
    { t: "rect", x: 182, z: 44, w: 28, d: 26 },
    { t: "rect", x: 125, z: -360, w: 50, d: 150 }, // Shahjalal airport
    { t: "rect", x: 160, z: 84, w: 46, d: 26 },
    { t: "rect", x: -10, z: 130, w: 36, d: 22 },
    { t: "rect", x: 70, z: 207, w: 44, d: 12 },
    { t: "rect", x: 285, z: -195, w: 60, d: 48 }, // North South University
    { t: "rect", x: 171, z: -62, w: 46, d: 34 }, // BRAC University, west side of Pragati Sarani
    { t: "rect", x: 240, z: -18, w: 44, d: 30 }, // East West University
    { t: "circle", x: 130, z: 10, r: 14 }, // Hatirjheel amphitheatre
    { t: "rect", x: 118, z: 96, w: 12, d: 12 }, // Bangladesh Bank tower
    { t: "rect", x: -60, z: -37, w: 64, d: 14 }, // Sangsad South Plaza
    { t: "rect", x: 2, z: -85, w: 14, d: 62 }, // MP hostels, red brick, east of the lake
    { t: "rect", x: 88, z: 152, w: 24, d: 20 }, // Bangabhaban
    { t: "rect", x: -30, z: -182, w: 26, d: 20 }, // Gonobhaban
    { t: "circle", x: 20, z: -142, r: 9 }, // Bangabandhu Novotheatre, Bijoy Sarani
    { t: "rect", x: 232, z: 98, w: 24, d: 20 }, // BTV Bhaban
    { t: "rect", x: 220, z: -48, w: 22, d: 22 }, // Buddhist monastery, Merul Badda: east side, next to East West
    { t: "rect", x: 130, z: 150, w: 40, d: 30 }, // Bangabandhu National Stadium
    { t: "rect", x: -200, z: -128, w: 46, d: 38 }, // Sher-e-Bangla Cricket Stadium
    { t: "rect", x: -38, z: 34, w: 26, d: 22 }, // Bashundhara City
    { t: "rect", x: 215, z: -195, w: 40, d: 28 }, // Jamuna Future Park
  ];
  // cleared of buildings and trees, but roads may pass (under the Kuril loops, the gate, the expressway ramps)
  const CLEAR = [
    { t: "circle", x: 176, z: -218, r: 17 },
    { t: "circle", x: 213, z: -4.1, r: 2.6 }, { t: "circle", x: 213, z: 8.9, r: 2.6 },
    ...rampRuns.filter((r) => r.length > 1).map((pts) => ({ t: "line", w: 12, pts })),
    { t: "line", w: 8, pts: ULOOP },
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
  mk.fillStyle = "#000"; mk.fillRect(-HW, -HW, WORLD, WORLD);
  const paint = (ctx, list, color, grow) => { ctx.fillStyle = ctx.strokeStyle = color; list.forEach((s) => shapePath(ctx, s, grow)); };
  paint(mk, WATER, "#f00", 2);
  paint(mk, PARKS, "#0f0", 1);
  paint(mk, ROADS.map((r) => ({ t: "line", ...r })), "#00f", 2);
  paint(mk, KEEP, "#fff", 0);
  paint(mk, CLEAR, "#fff", 0);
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
  for (let g = -540 - ST * 3; g <= HW + ST; g += ST) gridLines.push(g);

  // ground picture
  const groundC = document.createElement("canvas"); groundC.width = groundC.height = GS;
  const gc = worldCtx(groundC, GS);
  gc.fillStyle = "#93a468"; gc.fillRect(-HW, -HW, WORLD, WORLD);
  // paddy-field patchwork outside the city
  const FIELD = ["#9aab6c", "#a7b371", "#8c9f60", "#b5b877", "#c2b77c", "#86995c"];
  for (let i = 0; i < 2400; i++) {
    const x = R(-HW, HW), z = R(-HW, HW);
    gc.fillStyle = pick(FIELD);
    gc.save(); gc.translate(x, z); gc.rotate(R(-0.2, 0.2)); gc.fillRect(0, 0, R(10, 34), R(8, 26)); gc.restore();
  }
  // city: streets first, blocks on top
  gc.beginPath();
  for (let a = 0; a <= 360; a += 2) {
    const r = a * DEG, e = edgeAt(r) + 14;
    gc.lineTo(CITY_C.x + Math.cos(r) * e, CITY_C.z + Math.sin(r) * e);
  }
  gc.fillStyle = "#585b5f"; gc.fill(); // side streets: asphalt
  gc.save(); gc.clip();
  for (const gx of gridLines) for (const gz of gridLines) {
    if (!inCity(gx + ST / 2, gz + ST / 2)) continue;
    gc.fillStyle = rnd() < 0.5 ? "#cdbfa6" : "#c7b99f";
    gc.fillRect(gx + SW / 2, gz + SW / 2, ST - SW, ST - SW);
  }
  gc.restore();
  gc.strokeStyle = "#aeaca6"; ROADS.forEach((r) => shapePath(gc, { t: "line", ...r, w: r.w + 2.2 })); // concrete footpaths
  gc.strokeStyle = "#47494e"; ROADS.forEach((r) => shapePath(gc, { t: "line", ...r })); // asphalt
  gc.setLineDash([2, 3]); gc.strokeStyle = "rgba(255,255,255,.7)";
  ROADS.forEach((r) => shapePath(gc, { t: "line", ...r, w: 0.35 }));
  gc.setLineDash([]);
  // runway
  { const A = SITES.airport; // runway east, taxiway between, terminal on the west beside Airport Road
    gc.fillStyle = "#8fa265"; gc.fillRect(A.x - 25, A.z - 75, 50, 150); // airfield grass, no city streets
    gc.fillStyle = "#86847e"; gc.fillRect(A.x - 24, A.z - 34, 30, 68); // apron round the terminal
    gc.fillStyle = "#55524e"; gc.fillRect(A.x + 8, A.z - 75, 12, 150);
    gc.fillStyle = "#6a665f"; gc.fillRect(A.x - 4, A.z - 40, 12, 80);
    gc.fillStyle = "rgba(255,255,255,.6)"; for (let z = A.z - 70; z < A.z + 70; z += 8) gc.fillRect(A.x + 13.6, z, 0.8, 4); }
  // parks, lawns, plazas
  gc.fillStyle = "#6f9152"; PARKS.forEach((s) => shapePath(gc, s));
  gc.fillStyle = "#7fa05c"; shapePath(gc, { t: "rect", x: -60, z: -80, w: 64, d: 64 });
  gc.fillStyle = "#d9d2c4"; [
    { t: "rect", x: -52, z: 102, w: 34, d: 26 }, { t: "rect", x: 42, z: 118, w: 26, d: 26 }, { t: "rect", x: 182, z: 44, w: 28, d: 26 },
    { t: "circle", x: 100, z: 126, r: 12 }, { t: "circle", x: 88, z: 4, r: 12 },
    { t: "rect", x: 160, z: 84, w: 46, d: 26 }, { t: "rect", x: 70, z: 207, w: 44, d: 12 },
  ].forEach((s) => shapePath(gc, s));
  gc.fillStyle = "#7c9b5a"; shapePath(gc, { t: "rect", x: -10, z: 130, w: 36, d: 22 }); // Curzon Hall lawns
  gc.fillStyle = "#4a4743"; for (let k = -2; k <= 2; k++) gc.fillRect(140, 84 + k * 3.2 - 0.6, 42, 1.2); // Kamalapur platforms' tracks
  gc.fillStyle = "#7c9b5a"; shapePath(gc, { t: "rect", x: 10, z: 205, w: 30, d: 10 }); shapePath(gc, { t: "rect", x: -122, z: 186, w: 54, d: 40 });
  // riverbanks, then cut the water out (it shows the water plane underneath)
  gc.fillStyle = gc.strokeStyle = "#8b8069"; WATER.forEach((s) => shapePath(gc, s, 2.2));
  // the city lakes have stone embankments and a lakeside walk, not mud banks
  const LAKES = WATER.slice(3, 9).filter((s) => s.t === "line");
  gc.fillStyle = gc.strokeStyle = "#c2bdb1"; LAKES.forEach((s) => shapePath(gc, s, 2.2));
  gc.fillStyle = gc.strokeStyle = "#8e8c87"; LAKES.forEach((s) => shapePath(gc, s, 0.7));
  gc.globalCompositeOperation = "destination-out";
  gc.fillStyle = gc.strokeStyle = "#000"; WATER.forEach((s) => shapePath(gc, s));
  gc.globalCompositeOperation = "source-over";
  { // bridges: main roads keep their deck where they cross water, so traffic never hovers over a river
    const bc = document.createElement("canvas"); bc.width = bc.height = GS;
    const bx = worldCtx(bc, GS);
    bx.strokeStyle = "#47494e"; ROADS.forEach((r) => shapePath(bx, { t: "line", ...r, w: r.w + 1.2 }));
    bx.globalCompositeOperation = "destination-in";
    bx.fillStyle = bx.strokeStyle = "#000"; WATER.forEach((s) => shapePath(bx, s, 2.2));
    gc.save(); gc.setTransform(1, 0, 0, 1, 0, 0); gc.drawImage(bc, 0, 0); gc.restore();
  }
  gc.fillStyle = "#a9533e"; shapePath(gc, { t: "rect", x: -60, z: -37, w: 64, d: 14 }); // Sangsad South Plaza, red brick

  const groundTex = new THREE.CanvasTexture(groundC);
  groundTex.colorSpace = THREE.SRGBColorSpace;
  groundTex.anisotropy = 8;
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, alphaTest: 0.5, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0 }); // emissiveMap: the street-light pools, below
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, WORLD), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  const farGround = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0x8e9f63, roughness: 1 }));
  farGround.rotation.x = -Math.PI / 2; farGround.position.y = -1.3; // below the water plane, or it hides every river and lake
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
        float flow = sin(vW.x * .35 + vW.z * .12 - uTime * 1.8 + sin(vW.z * .21 + uTime * .3) * 2.) * sin(vW.z * .6 + vW.x * .08 + uTime * .4);
        float spark = smoothstep(.86, 1., rip) * (.6 + .4 * flow);
        totalEmissiveRadiance += spark * mix(vec3(.25, .22, .18), vec3(1., .78, .5), uNight) * mix(.3, .4, uNight);
        // after dark: the city's lights shimmer on the moving water
        totalEmissiveRadiance += (.6 + .4 * flow) * vec3(.02, .045, .06) * uNight;
        diffuseColor.rgb *= .9 + .18 * flow; // broad bands of current drifting downstream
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
    { id: "uttara", name: "Uttara", bn: "উত্তরা", x: 15, z: -480, r: 75, fl: [6, 12], price: 1.1, pal: "mid" },
    { id: "mirpur", name: "Mirpur", bn: "মিরপুর", x: -150, z: -150, r: 70, fl: [5, 10], price: 0.8, pal: "mid" },
    { id: "banani", name: "Banani", bn: "বনানী", x: 80, z: -170, r: 40, fl: [8, 16], price: 2.3, pal: "posh" },
    { id: "gulshan", name: "Gulshan", bn: "গুলশান", x: 170, z: -110, r: 55, fl: [9, 20], price: 3, pal: "posh" },
    { id: "bashundhara", name: "Bashundhara", bn: "বসুন্ধরা", x: 268, z: -172, r: 60, fl: [7, 14], price: 1.4, pal: "mid" },
    { id: "tejgaon", name: "Tejgaon", bn: "তেজগাঁও", x: 40, z: -80, r: 40, fl: [5, 12], price: 1.2, pal: "mid" },
    { id: "mohammadpur", name: "Mohammadpur", bn: "মোহাম্মদপুর", x: -195, z: -15, r: 55, fl: [5, 9], price: 0.9, pal: "mid" },
    { id: "dhanmondi", name: "Dhanmondi", bn: "ধানমন্ডি", x: -110, z: 30, r: 55, fl: [6, 10], price: 1.6, pal: "mid" },
    { id: "motijheel", name: "Motijheel", bn: "মতিঝিল", x: 100, z: 108, r: 42, fl: [12, 28], price: 2, pal: "cbd" },
    { id: "olddhaka", name: "Old Dhaka", bn: "পুরান ঢাকা", x: -40, z: 180, r: 85, fl: [3, 6], price: 0.7, pal: "old" },
    { id: "badda", name: "Badda", bn: "বাড্ডা", x: 222, z: -95, r: 50, fl: [5, 10], price: 0.9, pal: "mid" },
    { id: "jatrabari", name: "Jatrabari", bn: "যাত্রাবাড়ী", x: 185, z: 170, r: 60, fl: [4, 8], price: 0.7, pal: "mid" },
    { id: "mohakhali", name: "Mohakhali", bn: "মহাখালী", x: 72, z: -122, r: 28, fl: [7, 15], price: 1.5, pal: "cbd" },
    { id: "rampura", name: "Rampura", bn: "রামপুরা", x: 240, z: 62, r: 42, fl: [5, 10], price: 0.9, pal: "mid" },
    { id: "aftabnagar", name: "Aftabnagar", bn: "আফতাবনগর", x: 300, z: -12, r: 55, fl: [5, 10], price: 1, pal: "mid" },
    { id: "khilgaon", name: "Khilgaon", bn: "খিলগাঁও", x: 270, z: 130, r: 45, fl: [4, 9], price: 0.8, pal: "mid" },
    { id: "diabari", name: "Diabari", bn: "দিয়াবাড়ি", x: -75, z: -450, r: 55, fl: [6, 12], price: 1, pal: "mid" },
    { id: "banasree", name: "Banasree", bn: "বনশ্রী", x: 322, z: 98, r: 45, fl: [5, 10], price: 0.9, pal: "mid" },
    { id: "purbachal", name: "Purbachal Rd", bn: "পূর্বাচল", x: 375, z: -205, r: 45, fl: [6, 12], price: 1.2, pal: "mid" },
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
  const mosques = []; // neighbourhood mosques: a white hall, a dome, one minaret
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
      if (!edge && dist.pal !== "cbd" && w > 4 && rnd() < 0.014) { mosques.push({ x, z, w, d: dd, rot: R(-0.03, 0.03), green: rnd() < 0.5 }); continue; }
      let [f0, f1] = dist.fl;
      if (edge) { f0 = 2; f1 = 6; }
      let floors = Math.round(f0 + (f1 - f0) * Math.pow(rnd(), dist.pal === "cbd" ? 0.8 : 1.5));
      if (dist.pal === "cbd" && rnd() < 0.35) floors = Math.round(R(6, 10));
      // facade styles: 0 balconied, 1 glass ribbons, 2 vertical fins, 3 framed windows
      const style = edge ? 0 : dist.pal === "posh" || dist.pal === "cbd" ? pick([1, 2, 2, 3]) : dist.pal === "old" ? pick([0, 3, 3]) : pick([0, 0, 3, 2]);
      homes.push({ x, z, w, d: dd, rot: 0, floors, h: floors * FH + 0.6, color: pick(PAL[edge ? "mid" : dist.pal]), dist, edge, rank: 5, fin: 0, seed: rnd(), style });
    }
  }

  // the three finalists
  const FIN = [
    { x: -94, z: 44, floors: 9, color: 0xf0e2c2, id: "dhanmondi" },
    { x: -142, z: -146, floors: 10, color: 0xbad3b4, id: "mirpur" },
    { x: 5, z: -462, floors: 13, color: 0xd48a66, id: "uttara" },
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
    attribute vec3 aSize; attribute vec4 aInfo; attribute float aStyle;
    uniform float uStep, uTime, uPick; uniform vec3 uLift, uGlow;
    float finSel(vec3 v, float f) { return f < .5 ? 0. : f < 1.5 ? v.x : f < 2.5 ? v.y : v.z; }`;
  const vMove = () => `
    // buildings never change shape: a ruled-out one only greys and goes dark
    float drop = smoothstep(0., 1., clamp(uStep - aInfo.x + 1., 0., 1.));
    float sq = 1.;`;

  // mode: "body" (a building, pickable) · "bay" (a building's front bay) · "attach" (rooftop clutter, no windows)
  function cityMaterial(mode) {
    const attach = mode === "attach";
    const m = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>
          ${VCOMMON}
          varying vec3 vFac; varying vec3 vON; varying vec2 vLoc; varying float vDrop, vSeed, vGlow, vPick, vStyle, vTop;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          ${vMove()}
          vFac = vec3(position.x * aSize.x, position.y * aSize.y * sq, position.z * aSize.z);
          vON = normal; vDrop = drop; vSeed = aInfo.y; vGlow = finSel(uGlow, aInfo.z);
          vLoc = position.xz; vStyle = aStyle; vTop = aSize.y;
          vPick = ${mode === "body" ? "float(abs(float(gl_InstanceID) - uPick) < .5)" : "0."};`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform float uNight, uTime, uDim, uStep;
          varying vec3 vFac; varying vec3 vON; varying vec2 vLoc; varying float vDrop, vSeed, vGlow, vPick, vStyle, vTop;
          float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          {
            float side = step(abs(vON.y), .5);
            float roof = step(.5, vON.y);
            ${attach ? "float win = 0., slab = 0.; float hsh = 0.; diffuseColor.rgb *= 1. - roof * .16;" : `
            // window grid centred on each facade, so every face is symmetric
            float u = abs(vON.x) > .5 ? vFac.z : vFac.x;
            vec2 cell = vec2(u / 1.3 + .5, vFac.y / ${FH.toFixed(3)});
            vec2 id = floor(cell); vec2 f = fract(cell);
            float crown = side * step(vTop - .6, vFac.y);          // parapet band along the top
            float upper = side * step(.9, id.y) * (1. - crown);    // the residential floors
            float ground = side * (1. - step(.9, id.y));           // ground floor: open car parking on pillars
            float win, rail = 0., fin = 0., frame = 0., slab = 0.;
            if (vStyle < .5) {        // balconied: punched windows over a pale balcony rail
              win = step(.22, f.x) * step(f.x, .78) * step(.34, f.y) * step(f.y, .82);
              rail = step(.16, f.x) * step(f.x, .84) * step(.1, f.y) * step(f.y, .28);
              slab = step(f.y, .09);
            } else if (vStyle < 1.5) { // glass ribbons between white floor slabs
              win = step(.05, f.x) * step(.3, f.y) * step(f.y, .9);
              slab = step(f.y, .16);
            } else if (vStyle < 2.5) { // vertical fins between tall windows
              win = step(.27, f.x) * step(f.x, .73) * step(.22, f.y) * step(f.y, .9);
              fin = step(f.x, .12) + step(.88, f.x);
            } else {                   // framed windows with white surrounds
              win = step(.28, f.x) * step(f.x, .72) * step(.34, f.y) * step(f.y, .8);
              frame = step(.2, f.x) * step(f.x, .8) * step(.26, f.y) * step(f.y, .88) - win;
              slab = step(f.y, .07);
            }
            win *= upper; rail *= upper; frame *= upper; slab *= upper; fin *= side * (1. - crown);
            float hsh = h21(id + vec2(vSeed * 91.7, vON.x * 3.1 + vON.z * 7.3));
            vec3 base = diffuseColor.rgb, white = vec3(.93, .91, .87);
            diffuseColor.rgb = mix(diffuseColor.rgb, base * .72, fin);
            diffuseColor.rgb = mix(diffuseColor.rgb, white, max(rail * .85, max(frame * .9, slab * (vStyle > .5 && vStyle < 1.5 ? .9 : 0.))));
            diffuseColor.rgb = mix(diffuseColor.rgb, min(base * 1.15 + .04, vec3(1.)), crown);
            float pil = step(f.x, .14) + step(.86, f.x);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.13, .13, .14), base * .9, pil), ground);
            float rimRoof = roof * step(.44, max(abs(vLoc.x), abs(vLoc.y)));
            diffuseColor.rgb = mix(diffuseColor.rgb, min(base * 1.12 + .05, vec3(1.)), rimRoof);
            slab *= step(vStyle, .5) + step(2.5, vStyle);`}
            vec3 glass = mix(vec3(.2, .25, .3), vec3(.05, .07, .09), uNight);
            diffuseColor.rgb = mix(diffuseColor.rgb, glass, win * .85);
            diffuseColor.rgb *= (1. - slab * .22) * (1. - roof * .16 * ${attach ? "0." : "(1. - rimRoof)"});
            // by day, still-in-the-running flats light up window by window as the brief narrows;
            // after dark most of the city is lit, windows switching on one by one through dusk, and a ruled-out block only dims
            float keep = 1. - vDrop, prog = smoothstep(.5, 5., uStep) * keep;
            float dayLit = step(mix(.6, .12, prog), hsh) * keep * prog * .8;
            float nightLit = step(1. - .68 * uNight, hsh) * mix(.6, 1., keep) * (1. + .4 * prog);
            float lit = max(dayLit, nightLit);
            vec3 lamp = mix(vec3(1., .7, .36), vec3(.86, .93, 1.), step(.82, hsh)); // incandescent or tube light
            totalEmissiveRadiance += win * lit * lamp * (1. + .7 * fract(hsh * 13.1));
            diffuseColor.rgb *= mix(.7, 1., smoothstep(0., 2.2, vFac.y + ${attach ? "9." : "0."}));
            float g = dot(diffuseColor.rgb, vec3(.299, .587, .114));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g) * vec3(.62, .65, .7), vDrop * .6) * (1. - vDrop * .18);
            diffuseColor.rgb *= 1. - uDim * .5;
            totalEmissiveRadiance *= 1. - uDim * .65 * (1. - uNight * .6);
            float rim = max(vGlow, vPick);
            totalEmissiveRadiance += rim * vec3(1., .58, .16) * (.25 + win * .9 + .1 * sin(uTime * 3.));
          }`);
    };
    return m;
  }
  const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const dummy = new THREE.Object3D();
  function instanced(list, place, mode) {
    const geo = unitBox.clone();
    const n = list.length;
    const aSize = new Float32Array(n * 3), aInfo = new Float32Array(n * 4), aStyle = new Float32Array(n);
    const mesh = new THREE.InstancedMesh(geo, cityMaterial(mode), n);
    list.forEach((it, i) => {
      const p = place(it);
      dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, col(p.color).offsetHSL(0, (p.seed - 0.5) * 0.04, (p.seed - 0.5) * 0.07)); // weathering: no two facades alike
      aSize.set([p.sx, p.sy, p.sz], i * 3);
      aInfo.set([p.rank, p.seed, p.fin, p.H || 0], i * 4);
      aStyle[i] = p.style || 0;
    });
    geo.setAttribute("aStyle", new THREE.InstancedBufferAttribute(aStyle, 1));
    geo.setAttribute("aSize", new THREE.InstancedBufferAttribute(aSize, 3));
    geo.setAttribute("aInfo", new THREE.InstancedBufferAttribute(aInfo, 4));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  }
  const buildings = instanced(homes, (h) => ({ x: h.x, y: 0, z: h.z, rot: h.rot, sx: h.w, sy: h.h, sz: h.d, color: h.color, rank: h.rank, seed: h.seed, fin: h.fin, style: h.style }), "body");

  // a central front-and-back bay (stair core and balconies) rising just above the roof: the classic Dhaka block
  const bays = homes.filter((h) => !h.edge && h.dist.pal !== "old" && h.w > 4.4 && h.d > 4 && h.floors >= 5 && rnd() < 0.55);
  bays.forEach((h) => (h.bay = true));
  instanced(bays, (h) => ({ x: h.x, y: 0, z: h.z, rot: 0, sx: h.w * 0.32, sy: h.h + 1, sz: h.d + 0.8, color: h.seed < 0.5 ? 0xf1ede5 : h.color, rank: h.rank, seed: h.seed, fin: h.fin, style: h.style === 1 ? 1 : 0 }), "bay");

  // rooftop clutter: water tanks, stair heads, a few rooftop gardens
  const roofs = [];
  for (const h of homes) {
    if (h.floors < 3) continue;
    const c = Math.cos(h.rot), s = Math.sin(h.rot);
    const add = (ox, oz, sx, sy, sz, color) => roofs.push({ x: h.x + ox * c + oz * s, z: h.z - ox * s + oz * c, rot: h.rot, sx, sy, sz, color, H: h.h, rank: h.rank, seed: h.seed, fin: h.fin });
    const tank = pick([0x2b2d30, 0x3a4a5c, 0xc9c4ba, 0x2b2d30]);
    if (h.bay) { add(-h.w * 0.33, -h.d * 0.22, 1.2, 1.1, 1.2, tank); add(h.w * 0.33, -h.d * 0.22, 1.2, 1.1, 1.2, tank); } // a matched pair either side of the bay
    else {
      if (rnd() < 0.8) add(R(-0.25, 0.25) * h.w, R(-0.25, 0.25) * h.d, 1.3, 1.1, 1.3, tank);
      if (rnd() < 0.6) add(h.w * 0.28, -h.d * 0.25, h.w * 0.3, 1.5, h.d * 0.32, h.color);
    }
    if (rnd() < 0.15) add(h.bay ? h.w * 0.33 : -h.w * 0.2, h.d * 0.2, h.w * 0.28, 0.5, h.d * 0.3, 0x5f8a45);
  }
  instanced(roofs, (r) => ({ x: r.x, y: r.H, z: r.z, rot: r.rot, sx: r.sx, sy: r.sy, sz: r.sz, color: r.color, rank: r.rank, seed: r.seed, fin: r.fin, H: r.H }), "attach");

  /* ---------- trees ---------- */
  const onStreet = (v) => { const m = (((v - gridLines[0]) % ST) + ST) % ST; return m < SW / 2 + 1 || m > ST - SW / 2 - 1; };
  const treePts = [];
  for (let i = 0; i < 42000 && treePts.length < (MOBILE ? 1900 : 3300); i++) {
    const x = R(-560, 560), z = R(-560, 560);
    if (isPark(x, z)) treePts.push({ x, z, s: R(1.6, 3.2), palm: false });
    else if (!inCity(x, z) && isFree(x, z) && rnd() < 0.06) treePts.push({ x, z, s: R(1.8, 3.4), palm: rnd() < 0.35 });
    else if (inCity(x, z) && isFree(x, z) && !onStreet(x) && !onStreet(z) && rnd() < 0.012) treePts.push({ x, z, s: R(1.2, 2), palm: rnd() < 0.3 });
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
  const mat = {
    kahn: M(0xbcb7ad), // board-marked grey concrete; the white marble inlay is drawn in the shader
    kahnCyl: M(0xbcb7ad),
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
    buddha: M(0xd9a43c, { metalness: 0.6, roughness: 0.32 }),
  };
  // surface detail in world space, so a brick is the same size on every wall: brick coursing, weathered concrete
  const detail = (m, kind) => {
    m.customProgramCacheKey = () => "detail-" + kind;
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vWP, vWN;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            mat4 wm = modelMatrix * instanceMatrix;
          #else
            mat4 wm = modelMatrix;
          #endif
          vWP = (wm * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(wm) * objectNormal);`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vWP, vWN;
          float dh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float dn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            return mix(mix(dh(i), dh(i + vec2(1, 0)), f.x), mix(dh(i + vec2(0, 1)), dh(i + 1.), f.x), f.y); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          {
            vec3 an = abs(vWN);
            vec2 q = an.y > .5 ? vWP.xz : an.x > .5 ? vWP.zy : vWP.xy;
            ${kind === "brick" || kind === "brickwin" ? `
            vec2 b = vec2(q.x / .62, q.y / .26); b.x += .5 * mod(floor(b.y), 2.);
            vec2 bi = floor(b), bf = fract(b);
            float mortar = clamp(step(bf.x, .07) + step(bf.y, .13), 0., 1.);
            diffuseColor.rgb *= ${kind === "brickwin" ? "mix(.96 + .06 * dh(bi), 1.1, mortar)" /* East West's walls read smooth and even */ : "mix(.8 + .32 * dh(bi), 1.6, mortar) * (.92 + .1 * dn(q * .4))"};` : `
            float stain = dn(q * .32) * .6 + dn(q * 1.7) * .4;
            float streak = dn(vec2(q.x * 2.2, vWP.y * .15)); // rain streaks run down the walls
            diffuseColor.rgb *= .86 + .16 * stain - .05 * streak * (1. - an.y) + .03 * dh(floor(q * 9.));`}
            ${kind === "kahn" ? `
            // Kahn's white marble inlay: a band at every pour line (about 1.5 m), a thin upright every few metres
            float inlay = (1. - an.y) * max(step(fract(vWP.y / 1.55), .07), step(fract(q.x / 3.1), .035));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .94, .91), inlay * .9);` : ""}
          }`);
      if (kind === "kahn") sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance *= mix(1.6, .3, clamp(vWP.y / 28., 0., 1.)); // floodlit from the ground up`);
      if (kind === "eggcrate") { // BRAC: a deep concrete egg-crate of small square openings, lit through by night
        sh.uniforms.uNight = U.uNight;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <map_fragment>", `#include <map_fragment>
          vec3 cn = abs(vWN);
          vec2 cw = vec2((cn.x > .5 ? vWP.z : vWP.x) / .95, vWP.y / .95), cf = fract(cw);
          float cWin = (1. - step(.5, cn.y)) * step(.2, cf.x) * step(cf.x, .8) * step(.18, cf.y) * step(cf.y, .84);
          float cLit = cWin * step(.45, dh(floor(cw * .34) + 7.));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(.3, .52, cf.y), cWin);`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance += cLit * vec3(1., .9, .72) * uNight * .9;`);
      }
      if (kind === "louver") {
        sh.uniforms.uNight = U.uNight;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <map_fragment>", `#include <map_fragment>
          vec3 cn = abs(vWN);
          vec2 cw = vec2((cn.x > .5 ? vWP.z : vWP.x) / 3., vWP.y / 2.), cf = fract(cw);
          float cWin = (1. - step(.5, cn.y)) * step(.22, cf.y) * step(cf.y, .86) * step(.05, cf.x) * step(cf.x, .95);
          float slat = step(.5, fract(vWP.y * 2.4)) * cWin;
          float cLit = cWin * (1. - slat) * step(.3, dh(floor(cw) + 3.));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .19, .22), cWin * .9);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .86, .83), slat * .95);`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance += cLit * vec3(1., .9, .75) * uNight * 1.4;`);
      }
      if (kind === "campus" || kind === "brickwin") { // a window per bay and floor, in world space; most of them lit after dark
        sh.uniforms.uNight = U.uNight;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uNight;")
          .replace("#include <map_fragment>", `#include <map_fragment>
          vec3 cn = abs(vWN);
          vec2 cw = vec2((cn.x > .5 ? vWP.z : vWP.x) / 1.7, vWP.y / 2.6), cf = fract(cw);
          float cWin = (1. - step(.5, cn.y)) * step(1.6, vWP.y) * step(.22, cf.x) * step(cf.x, .78) * step(.3, cf.y) * step(cf.y, .82);
          float cLit = cWin * step(.35, dh(floor(cw) + floor(vWP.xz * .02) * 17.));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .21, .25), cWin * .85);`)
          .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          totalEmissiveRadiance += cLit * vec3(1., .82, .58) * uNight * 1.3;`);
      }
    };
    return m;
  };
  [mat.concrete, mat.sand].forEach((m) => detail(m, "concrete"));
  [mat.kahn, mat.kahnCyl].forEach((m) => detail(m, "kahn"));
  mat.campus = detail(M(0xe8dfcf), "campus");
  mat.ewuBrick = detail(M(0xc25d3c), "brickwin"); // East West's orange-red brick // East West's exposed red brick with deep-set windows
  mat.terracotta = detail(M(0xa65a3f), "campus"); // NSU's red-brown cladding
  mat.cream = M(0xece2cc);
  mat.bracFrame = M(0xcfcfcb, { roughness: 0.85 });
  mat.louver = detail(M(0xb9bbb9), "louver");
  mat.eggcrate = detail(M(0xcdc8bd), "eggcrate");
  mat.pond = M(0x3d6b68, { roughness: 0.15, metalness: 0.2 });
  mat.lobby = M(0x486b84, { metalness: 0.55, roughness: 0.22, emissive: 0xffd9a0, emissiveIntensity: 0 }); // glazed halls glow warm at night
  detail(mat.brick, "brick");
  const flood = [mat.buddha, mat.marble, mat.white, mat.concrete, mat.sand, mat.pink, mat.pinkDark, mat.brick];
  flood.forEach((m) => { m.emissive = m.color.clone().multiplyScalar(m.map ? 0.7 : 1); m.emissiveMap = m.map || null; m.emissiveIntensity = 0; });
  const sangsadLit = [mat.kahn, mat.kahnCyl];
  sangsadLit.forEach((m) => { m.emissive = col(0xffc98a); m.emissiveMap = m.map || null; m.emissiveIntensity = 0; });
  const lm = new THREE.Group(); scene.add(lm);
  const add = (geo, m, x, y, z, parent = lm, ry = 0) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.y = ry;
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);

  const beamWash = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0x222222, toneMapped: false });
  const sangsadFans = [];
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0x3a3c40, toneMapped: false }); // street-lamp and floodlight heads: dark by day, lit by night
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x551111, toneMapped: false }); // the BTV mast's warning light
  const hjLights = M(0xffffff, { emissive: 0xff66cc, emissiveIntensity: 0 }); // Hatirjheel's coloured bridge lights
  // Jatiya Sangsad Bhaban (Louis Kahn), from photos: grey concrete with white marble inlay, standing straight out of
  // its lake. A tall octagonal assembly hall with a crown ring; an inner ring of walls cut with huge circles; an outer
  // ring of blocks cut with sharp twin triangles, circles and half-circles; a cluster of cylinders at the south entrance
  // and the prayer hall with a cylinder at each corner; a bridge to the red-brick South Plaza. (+z is south.)
  {
    const g = new THREE.Group(); g.position.set(SITES.sangsad.x, -1.4, SITES.sangsad.z); lm.add(g); // walls rise straight out of the water
    const K = mat.kahn, KC = mat.kahnCyl;
    // the assembly hall and its crown
    add(new THREE.CylinderGeometry(11, 11, 30, 8).translate(0, 15, 0), KC, 0, 0.5, 0, g, Math.PI / 8);
    add(new THREE.CylinderGeometry(11.6, 11.6, 3.2, 8, 1, true).translate(0, 1.6, 0), K, 0, 30.5, 0, g, Math.PI / 8);
    add(new THREE.CylinderGeometry(6, 7.5, 2.4, 8).translate(0, 1.2, 0), mat.concrete, 0, 30.5, 0, g, Math.PI / 8);
    add(new THREE.CylinderGeometry(3.2, 3.2, 2.2, 8, 1, true).translate(0, 1.1, 0), K, 0, 32.9, 0, g, Math.PI / 8);
    // a wall with openings, extruded: shape in the wall's plane, holes cut through
    const wall = (W, H, D, holes) => {
      const sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.closePath();
      holes.forEach((h) => sh.holes.push(h));
      return new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 32 }).translate(0, 0, -D / 2);
    };
    const circle = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
    const half = (x, y, r) => { const p = new THREE.Path(); p.moveTo(x + r, y); p.absarc(x, y, r, 0, Math.PI, false); p.closePath(); return p; };
    const tri = (x, y, w, h) => { const p = new THREE.Path(); p.moveTo(x - w / 2, y); p.lineTo(x, y + h); p.lineTo(x + w / 2, y); p.closePath(); return p; };
    // inner ring: thin walls with huge circles, between the hall and the outer blocks
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + Math.PI / 8;
      add(wall(7.5, 24, 1.2, [circle(0, 17.5, 2.9)]), K, Math.sin(a) * 15.5, 0.5, Math.cos(a) * 15.5, g, a);
    }
    // outer ring
    const R = 25;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, x = Math.sin(a) * R, z = Math.cos(a) * R;
      if (k === 0) { // south entrance: tall cylinders either side of a narrow slot
        [-4.6, 4.6].forEach((dx) => add(new THREE.CylinderGeometry(3.6, 3.6, 25, 28).translate(0, 12.5, 0), KC, dx, 0.5, z, g));
        add(box(2.2, 22, 3), K, 0, 0.5, z - 1.5, g);
      } else if (k === 7) { // the prayer hall: a square block with a cylinder at each corner
        const q = new THREE.Group(); q.position.set(x, 0.5, z); q.rotation.y = a; g.add(q);
        add(box(11, 18, 11), K, 0, 0, 0, q);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(new THREE.CylinderGeometry(2.7, 2.7, 20, 24).translate(0, 10, 0), KC, sx * 5.5, 0, sz * 5.5, q));
      } else {
        const tall = k % 2 === 0, W = 15, H = tall ? 24 : 21;
        const holes = k === 4 ? [circle(0, 15, 3.6), half(0, 4.5, 4.2)] // north: a great circle over a half-circle
          : tall ? [circle(0, 13, 4)] // east and west: one great circle
          : [tri(-3.6, 6, 5.2, 11), tri(3.6, 6, 5.2, 11)]; // diagonals: the sharp twin triangles
        add(wall(W, H, 9, holes), K, x, 0.5, z, g, a);
      }
    }
    // bridge to the South Plaza
    add(box(7, 1.2, 18), mat.concrete, 0, 1.1, 37, g);
    // the South Plaza: a broad red-brick platform with Kahn's lamp posts
    const plaza = M(0xa9533e, { roughness: 0.9 });
    flood.push(plaza);
    add(box(64, 2.2, 14), plaza, 0, 1.4, 43, g);
    add(box(20, 0.6, 14.5), plaza, 0, 3.6, 43, g);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const lx = -25 + i * 10, lz = 39 + j * 8;
      add(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 6).translate(0, 1.1, 0), mat.white, lx, 3.6, lz, g);
      add(box(1.6, 0.18, 0.18), mat.white, lx, 5.7, lz, g);
    }
    // night floodlights: a lamp at the foot of every block throwing a fan of light up its face
    const fade = document.createElement("canvas"); fade.width = 4; fade.height = 64;
    const fx = fade.getContext("2d"), gr = fx.createLinearGradient(0, 64, 0, 0);
    gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#000"); // alphaMap reads the green channel
    fx.fillStyle = gr; fx.fillRect(0, 0, 4, 64);
    const fadeTex = new THREE.CanvasTexture(fade);
    const fanGeo = new THREE.CylinderGeometry(6.5, 1.2, 24, 20, 1, true, -Math.PI / 2, Math.PI).translate(0, 12, 0);
    const lampGeo = box(2.4, 0.5, 1);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + Math.PI / 8, rr = 22;
      const fan = new THREE.Mesh(fanGeo, beamWash.clone());
      fan.material.alphaMap = fadeTex;
      fan.position.set(Math.sin(a) * rr, 0.5, Math.cos(a) * rr); fan.rotation.y = a + Math.PI; g.add(fan); sangsadFans.push(fan);
      add(lampGeo, lampMat, Math.sin(a) * (rr + 0.8), 0.5, Math.cos(a) * (rr + 0.8), g, a);
    }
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

  // Star Mosque (Tara Masjid): white walls and domes covered in a mosaic of small blue stars
  const starTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d"); x.fillStyle = "#f4f2ec"; x.fillRect(0, 0, 128, 128);
    const star = (cx, cy, r, col) => {
      x.fillStyle = col; x.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      x.fill();
    };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) star(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 9, j % 2 ? "#2f5fa8" : "#1d3f7a");
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
    return t;
  })();
  const starMat = M(0xffffff, { map: starTex, roughness: 0.5 });
  {
    const g = new THREE.Group(); g.position.set(SITES.star.x, 0, SITES.star.z); lm.add(g);
    add(box(12, 4, 6), starMat, 0, 0, 0, g);
    [-4, 0, 4].forEach((dx) => add(new THREE.SphereGeometry(dx ? 1.6 : 2.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), starMat, dx, 4, 0, g));
    [[-6, -3], [6, -3], [-6, 3], [6, 3]].forEach(([x, z]) => add(new THREE.CylinderGeometry(0.4, 0.4, 6, 8).translate(0, 3, 0), starMat, x, 0, z, g));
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

  // Kamalapur railway station: a field of concrete umbrella shells on single columns
  {
    const g = new THREE.Group(); g.position.set(SITES.kamalapur.x, 0, SITES.kamalapur.z); lm.add(g);
    add(box(44, 0.6, 22), mat.concrete, 0, 0, 0, g);
    const shell = new THREE.ConeGeometry(4.65, 1.6, 4, 1).rotateX(Math.PI).rotateY(Math.PI / 4).translate(0, 0.8, 0);
    const col6 = new THREE.CylinderGeometry(0.45, 0.6, 6, 8).translate(0, 3, 0);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      const x = -16.5 + i * 6.6, z = -6.6 + j * 6.6;
      add(col6, mat.concrete, x, 0.6, z, g);
      add(shell, mat.white, x, 6.4, z, g);
    }
  }

  // Curzon Hall, Dhaka University: red brick, white-trimmed Mughal arches, domed kiosks
  {
    const g = new THREE.Group(); g.position.set(SITES.curzon.x, 0, SITES.curzon.z); lm.add(g);
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const x = c.getContext("2d"); x.fillStyle = "#a3462e"; x.fillRect(0, 0, 512, 128);
    x.fillStyle = "#efe6d6"; x.fillRect(0, 0, 512, 8); x.fillRect(0, 62, 512, 5);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 14; i++) {
      const cx = 18 + i * 36.6, y0 = 16 + row * 60;
      x.fillStyle = "#efe6d6"; x.beginPath(); x.moveTo(cx - 12, y0 + 40); x.lineTo(cx - 12, y0 + 16); x.quadraticCurveTo(cx - 12, y0 + 2, cx, y0); x.quadraticCurveTo(cx + 12, y0 + 2, cx + 12, y0 + 16); x.lineTo(cx + 12, y0 + 40); x.fill();
      x.fillStyle = "#3c1e18"; x.beginPath(); x.moveTo(cx - 8, y0 + 40); x.lineTo(cx - 8, y0 + 17); x.quadraticCurveTo(cx - 8, y0 + 7, cx, y0 + 5); x.quadraticCurveTo(cx + 8, y0 + 7, cx + 8, y0 + 17); x.lineTo(cx + 8, y0 + 40); x.fill();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(2, 1);
    const facade = M(0xffffff, { map: tex });
    add(box(30, 8, 9), [facade, facade, mat.brick, mat.brick, facade, facade], 0, 0, 0, g);
    add(box(31, 0.6, 10), mat.white, 0, 8, 0, g);
    add(box(9, 11, 12), [mat.brick, mat.brick, mat.brick, mat.brick, facade, facade], 0, 0, 0, g);
    add(box(9.8, 0.6, 12.8), mat.white, 0, 11, 0, g);
    const kiosk = (kx, ky, kz, r) => {
      add(new THREE.CylinderGeometry(r, r, r * 1.4, 8).translate(0, r * 0.7, 0), mat.white, kx, ky, kz, g);
      add(new THREE.SphereGeometry(r * 1.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat.brick, kx, ky + r * 1.4, kz, g);
      add(new THREE.ConeGeometry(r * 0.18, r * 0.9, 6).translate(0, r * 0.45, 0), mat.gold, kx, ky + r * 2.4, kz, g);
    };
    kiosk(0, 11.6, 0, 2.6);
    [[-14, -3.6], [14, -3.6], [-14, 3.6], [14, 3.6]].forEach(([kx, kz]) => kiosk(kx, 8.6, kz, 1.1));
    [[-4, -5.4], [4, -5.4], [-4, 5.4], [4, 5.4]].forEach(([kx, kz]) => kiosk(kx, 11.6, kz, 0.9));
  }

  // Sadarghat launch terminal on the Buriganga: a long white shed and floating pontoons
  {
    const g = new THREE.Group(); g.position.set(SITES.sadarghat.x, 0, SITES.sadarghat.z); lm.add(g);
    add(box(40, 4, 8), mat.white, 0, 0, 0, g);
    add(box(41, 0.8, 9), M(0x2f7d5a), 0, 4, 0, g);
    [-13, 0, 13].forEach((px) => {
      add(box(8, 0.7, 6), mat.dark, px, -0.75, 14, g);
      add(box(1.6, 0.3, 9), mat.concrete, px, 0.2, 8.5, g);
    });
  }

  // North South University, Bashundhara: terracotta-clad blocks banded in cream, ringing a plaza with the round library at its centre
  {
    const g = new THREE.Group(); g.position.set(SITES.nsu.x, 0, SITES.nsu.z); lm.add(g);
    add(box(58, 0.6, 46), mat.sand, 0, 0, 0, g);
    add(box(30, 0.15, 20), mat.lawn, 0, 0.6, 0, g);
    const block = (w, d, x, z, h) => {
      add(box(w, h, d), mat.terracotta, x, 0.6, z, g);
      for (let f = 2; f * 2.6 < h; f += 2) add(box(w + 0.3, 0.45, d + 0.3), mat.cream, x, 0.6 + f * 2.6 - 0.2, z, g); // cream band every second floor
      add(box(w + 0.7, 1, d + 0.7), mat.cream, x, 0.6 + h, z, g); // cream cornice
    };
    block(54, 9, 0, -18, 18); // the long north block
    block(9, 26, -24, 0, 16); block(9, 26, 24, 0, 16);
    block(19, 9, -15.5, 18, 15); block(19, 9, 15.5, 18, 15);
    // the gateway between the south blocks: cream piers and a deep lintel
    [-5, 5].forEach((px) => add(box(1.6, 13, 2.4), mat.cream, px, 0.6, 19, g));
    add(box(12, 2.2, 3), mat.cream, 0, 13.6, 19, g);
    // library: a cream drum with a glass band, the heart of the plaza
    add(new THREE.CylinderGeometry(6.2, 6.2, 4, 32).translate(0, 2, 0), mat.lobby, 0, 0.6, 0, g);
    add(new THREE.CylinderGeometry(6.4, 6.4, 7, 32).translate(0, 3.5, 0), mat.cream, 0, 4.6, 0, g);
    add(new THREE.CylinderGeometry(6.8, 6.8, 0.8, 32).translate(0, 0.4, 0), mat.terracotta, 0, 11.6, 0, g);
  }

  // BRAC University, Merul Badda (WOHA), from photos: a ring of tall pale-concrete towers wrapped in a deep egg-crate of
  // small square openings, raised on columns with round spiral stair cores; between the towers, open gaps hung with
  // green walls and glazed floors banded with louvres; a courtyard inside; over everything a huge flat steel canopy of
  // solar panels on slender columns and diagonal braces, overhanging all round. Local -z faces Pragati Sarani (east).
  {
    const g = new THREE.Group(); g.position.set(SITES.brac.x, 0, SITES.brac.z); g.rotation.y = -Math.PI / 2; lm.add(g);
    const W = 32, D = 42, TOP = 30, LIFT = 5;
    const steel = M(0x3a4149, { metalness: 0.5, roughness: 0.45 }), leaf = M(0x47723a, { roughness: 1 });
    add(box(W + 2, 0.3, D + 2), mat.lawn, 0, 0, 0, g); // the campus park underneath
    add(box(10, 0.2, 6), mat.pond, -6, 0.3, 6, g);
    const tower = (x, z, w, d) => {
      add(box(w, TOP - LIFT, d), mat.eggcrate, x, LIFT, z, g);
      add(box(w + 0.4, 0.6, d + 0.4), mat.bracFrame, x, TOP, z, g);
      add(new THREE.CylinderGeometry(1.5, 1.5, LIFT, 16).translate(0, LIFT / 2, 0), mat.bracFrame, x, 0, z, g); // spiral stair core
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(box(0.6, LIFT, 0.6), mat.bracFrame, x + sx * (w / 2 - 0.5), 0, z + sz * (d / 2 - 0.5), g));
    };
    const fronts = [-12.5, -4.2, 4.2, 12.5];
    fronts.forEach((x) => { tower(x, -D / 2 + 3.5, 5.6, 7); tower(x, D / 2 - 3.5, 5.6, 7); }); // front and back rows
    [-1, 1].forEach((sd) => { // long side wings: glazed, louvred floors with green walls on the outside
      add(box(6, TOP - LIFT - 2, D - 14), mat.louver, sd * (W / 2 - 3), LIFT, 0, g);
      for (let i = 0; i < 4; i++) add(box(0.4, TOP - LIFT - 6 - (i % 2) * 5, 2.4), leaf, sd * (W / 2 + 0.25), LIFT + 2 + (i % 2) * 5, -11 + i * 7.3, g); // hanging green in vertical strips
    });
    for (let i = 0; i < 3; i++) { // between the front towers: glazed floors in bands, hanging green at the edges, terraces with trees
      const x = (fronts[i] + fronts[i + 1]) / 2;
      [[LIFT, 6], [LIFT + 11, 5]].forEach(([y, h]) => add(box(2.8, h, 6), mat.louver, x, y, -D / 2 + 3.5, g));
      add(box(2.6, 0.5, 6), mat.lawn, x, LIFT + 16.5, -D / 2 + 3.5, g);
      add(new THREE.SphereGeometry(1.2, 10, 8), leaf, x, LIFT + 18, -D / 2 + 3.5, g);
      [-1, 1].forEach((sd) => add(box(0.3, 12, 1.2), leaf, x + sd * 1.3, TOP - 13, -D / 2 + 0.4, g));
    }
    // the solar canopy: two great overhanging trays with a slot down the middle, on columns and diagonal braces
    const pc = document.createElement("canvas"); pc.width = 128; pc.height = 128;
    const px = pc.getContext("2d"); px.fillStyle = "#6f8198"; px.fillRect(0, 0, 128, 128); // panels catch the sky
    px.strokeStyle = "#b4c0cf"; px.lineWidth = 2; for (let i = 0; i <= 128; i += 16) { px.beginPath(); px.moveTo(i, 0); px.lineTo(i, 128); px.stroke(); px.beginPath(); px.moveTo(0, i); px.lineTo(128, i); px.stroke(); }
    const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(4, 6);
    const panels = M(0xffffff, { map: pt, metalness: 0.1, roughness: 0.35 });
    const CY = TOP + 5, CW = (W + 10) / 2 - 2;
    [-1, 1].forEach((sd) => {
      add(box(CW, 0.5, D + 10), [steel, steel, panels, steel, steel, steel], sd * (CW / 2 + 2), CY, 0, g);
      add(box(CW, 0.9, 0.3), steel, sd * (CW / 2 + 2), CY - 0.8, -(D + 10) / 2, g); // fascia
      add(box(CW, 0.9, 0.3), steel, sd * (CW / 2 + 2), CY - 0.8, (D + 10) / 2, g);
    });
    for (const x of [-12.5, 12.5]) for (const z of [-D / 2 + 3.5, 0, D / 2 - 3.5]) {
      add(new THREE.CylinderGeometry(0.25, 0.25, CY - TOP, 6).translate(0, (CY - TOP) / 2, 0), steel, x, TOP, z, g);
      [-1, 1].forEach((sd) => { const b = add(new THREE.CylinderGeometry(0.12, 0.12, 6.4, 5).translate(0, 3.2, 0), steel, x, TOP, z, g); b.rotation.z = sd * 0.75; });
    }
  }

  // East West University, Aftabnagar (from photos): a cluster of interlocking orange-red brick towers, 6-9 storeys,
  // a grid of small square windows, grey hipped roofs with skylight lanterns, one battlemented corner tower;
  // at the street a brick boundary wall with greenery, a gate pavilion under a grey hipped canopy and the name on a cream band.
  // Local -z is the street front (the group turns to face Jahurul Islam Avenue).
  {
    const g = new THREE.Group(); g.position.set(SITES.ewu.x, 0, SITES.ewu.z); g.rotation.y = Math.PI; lm.add(g);
    const brick = mat.ewuBrick, roofGrey = M(0x9c9fa1, { roughness: 0.7 }), green = M(0x4e7a3a, { roughness: 1 });
    add(box(42, 0.4, 30), mat.concrete, 0, 0, 0, g);
    const hip = (w, d, h, x, y, z) => add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d).translate(0, h / 2, 0), roofGrey, x, y, z, g);
    const tower = (w, d, h, x, z, roof) => {
      add(box(w, h, d), brick, x, 0.4, z, g);
      add(box(w + 0.3, 0.6, d + 0.3), brick, x, 0.4 + h, z, g); // parapet
      if (roof === "hip") { hip(w * 0.62, d * 0.62, 2.4, x, 0.4 + h, z); add(box(w * 0.22, 0.8, d * 0.22), roofGrey, x, 2.6 + h, z, g); } // skylight lantern
      if (roof === "box") add(box(w * 0.35, 2.2, d * 0.35), brick, x + w * 0.2, 0.4 + h, z + d * 0.15, g); // stair head
    };
    tower(12, 10, 22, -11, 3, "hip"); // tall west tower
    tower(11, 11, 20, 2, 6, "hip"); // centre tower
    tower(10, 10, 24, 14, 1, "box"); // tallest east tower
    tower(16, 8, 18, -2, 12, "hip"); // rear block
    tower(9, 6, 11, 2, -4, null); // the lower block stepping down at the front
    { // battlemented corner tower
      add(box(5.5, 16, 5.5), brick, 15, 0.4, -10, g);
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
        add(box(0.8, 1, 0.5), brick, 15 - 2.4 + i * 1.6, 16.4, -10 + sd * 2.5, g);
        add(box(0.5, 1, 0.8), brick, 15 + sd * 2.5, 16.4, -10 - 2.4 + i * 1.6, g);
      }
    }
    add(box(12, 5.2, 6), brick, -12, 0.4, -9.5, g); // low two-storey building by the gate
    // the street front: brick boundary wall with planting, the gate pavilion, the name
    [[-12.5, 15], [9.5, 11]].forEach(([x, w]) => { add(box(w, 1.8, 0.6), brick, x, 0.4, -14.6, g); add(box(w, 0.9, 1), green, x, 2.2, -14.3, g); });
    [-3, 3].forEach((px) => add(box(0.9, 3.4, 0.9), brick, px, 0.4, -14.6, g)); // gate piers
    add(box(5.2, 1.6, 0.25), M(0x6f7478), 0, 0.4, -14.6, g); // the grey gate
    add(box(7, 0.4, 4), mat.concrete, 0, 3.8, -13.4, g); // canopy deck
    hip(8.6, 5.6, 1.8, 0, 4.2, -13.4); // grey hipped canopy roof
    const c = document.createElement("canvas"); c.width = 512; c.height = 64;
    const x = c.getContext("2d"); x.fillStyle = "#ece4d2"; x.fillRect(0, 0, 512, 64);
    x.fillStyle = "#1d3b6e"; x.font = "700 30px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("EAST WEST UNIVERSITY", 256, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = M(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 });
    flood.push(sign);
    add(new THREE.PlaneGeometry(9, 1.1).rotateY(Math.PI), sign, 0, 2.5, -15.45, g); // name band under the canopy, above the gate
  }

  // Hatirjheel amphitheatre: stepped seats curving down to a stage at the water's edge
  {
    const g = new THREE.Group(); g.position.set(SITES.amphi.x, 0, SITES.amphi.z); g.rotation.y = Math.PI; lm.add(g);
    for (let i = 0; i < 5; i++) {
      const r0 = 5 + i * 2, sh = new THREE.Shape();
      sh.absarc(0, 0, r0 + 2, 0, Math.PI, false); sh.absarc(0, 0, r0, Math.PI, 0, true);
      add(new THREE.ExtrudeGeometry(sh, { depth: 0.55 * (i + 1), bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2), mat.concrete, 0, 0, 0, g);
    }
    const stage = new THREE.Shape(); stage.absarc(0, 0, 4.6, Math.PI, 0, true); stage.lineTo(4.6, 3); stage.lineTo(-4.6, 3);
    add(new THREE.ExtrudeGeometry(stage, { depth: 0.4, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.4, 0), mat.white, 0, 0, 0, g);
  }

  // ----- Sher-e-Bangla Nagar and Motijheel: the state's houses -----
  { // the MP hostels: Kahn's red-brick blocks beside the lake, each pierced with a great round opening
    const hostel = M(0xa24b35, { roughness: 0.9 });
    flood.push(hostel);
    [-110, -85, -60].forEach((z) => {
      const sh = new THREE.Shape(); sh.moveTo(-5, 0); sh.lineTo(5, 0); sh.lineTo(5, 9); sh.lineTo(-5, 9); sh.closePath();
      const c = new THREE.Path(); c.absarc(0, 4.6, 2.6, 0, Math.PI * 2, true); sh.holes.push(c);
      add(new THREE.ExtrudeGeometry(sh, { depth: 9, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -4.5), hostel, SITES.mpHostels.x, 0, z + 85 + SITES.mpHostels.z, lm, Math.PI / 2);
    });
  }
  { // Bangabhaban, Dilkusha: the white presidential palace with a central dome, set in walled lawns
    const g = new THREE.Group(); g.position.set(SITES.bangabhaban.x, 0, SITES.bangabhaban.z); lm.add(g);
    add(box(24, 0.3, 20), mat.lawn, 0, 0, 0, g);
    [[-12, 0, 0.3, 20], [12, 0, 0.3, 20], [0, -10, 24, 0.3], [0, 10, 24, 0.3]].forEach(([x, z, w, d]) => add(box(w, 1.3, d), mat.white, x, 0, z, g)); // boundary wall
    add(box(18, 4.6, 7), mat.white, 0, 0.3, -2, g);
    [-7.5, 7.5].forEach((x) => add(box(4, 4.6, 10), mat.white, x, 0.3, -0.5, g)); // wings
    add(box(6, 4.2, 3.4), mat.marble, 0, 0.3, 2.8, g); // portico
    for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.22, 0.22, 4, 8).translate(0, 2, 0), mat.white, -2.4 + i * 1.2, 0.3, 4.4, g);
    add(new THREE.CylinderGeometry(2.3, 2.3, 1.6, 20).translate(0, 0.8, 0), mat.white, 0, 4.9, -2, g); // drum
    add(new THREE.SphereGeometry(2.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat.marble, 0, 6.5, -2, g); // dome
    add(new THREE.CylinderGeometry(0.6, 0.8, 0.3, 12), mat.pond, 0, 0.35, 7, g); // fountain
  }
  { // Gonobhaban: the white official residence, two long storeys under deep flat roofs, a lawn and a pond in its walls
    const g = new THREE.Group(); g.position.set(SITES.gonobhaban.x, 0, SITES.gonobhaban.z); lm.add(g);
    add(box(26, 0.3, 20), mat.lawn, 0, 0, 0, g);
    [[-13, 0, 0.3, 20], [13, 0, 0.3, 20], [0, -10, 26, 0.3], [0, 10, 26, 0.3]].forEach(([x, z, w, d]) => add(box(w, 1.4, d), mat.white, x, 0, z, g));
    add(box(16, 3, 7), mat.white, -2, 0.3, -3, g);
    add(box(18.5, 0.4, 9.5), mat.white, -2, 3.3, -3, g); // deep roof overhang
    add(box(12, 2.6, 6), mat.white, -2, 3.7, -3, g);
    add(box(14, 0.4, 8.5), mat.white, -2, 6.3, -3, g);
    add(box(16.2, 2.2, 7.2), mat.lobby, -2, 0.6, -3, g); // ground-floor glazing behind the slab edge
    add(box(8, 0.2, 5), mat.pond, 6, 0.3, 5, g);
  }
  { // Bangabandhu Novotheatre on Bijoy Sarani: the white planetarium dome
    const g = new THREE.Group(); g.position.set(SITES.novo.x, 0, SITES.novo.z); lm.add(g);
    add(new THREE.CylinderGeometry(8, 8.5, 2.4, 40).translate(0, 1.2, 0), mat.white, 0, 0, 0, g);
    add(new THREE.CylinderGeometry(8.6, 8.6, 1.6, 40, 1, true).translate(0, 0.8, 0), mat.lobby, 0, 0.4, 0, g);
    add(new THREE.SphereGeometry(6.6, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat.marble, 0, 2.4, 0, g);
  }

  // ----- Rampura, Aftabnagar, Badda -----
  { // Rampura Bridge: Pragati Sarani's concrete span over the khal, parapets either side
    const g = new THREE.Group(); g.position.set(SITES.rampuraBridge.x, 0, SITES.rampuraBridge.z); g.rotation.y = 0.04; lm.add(g);
    [-1, 1].forEach((sd) => { add(box(0.45, 1.1, 30), mat.concrete, sd * 3.9, 0, 0, g); add(box(0.6, 0.25, 30.2), mat.white, sd * 3.9, 1.1, 0, g); });
    add(box(8.6, 1.2, 30), mat.concrete, 0, -1.25, 0, g); // deck edge, seen from the water
  }
  { // the Aftabnagar gate: two brick pylons and an arch carrying the name over the road
    const g = new THREE.Group(); g.position.set(SITES.gate.x, 0, SITES.gate.z); g.rotation.y = Math.PI / 2; lm.add(g);
    [-6.5, 6.5].forEach((px) => { add(box(2.6, 14, 2.6), mat.white, px, 0, 0, g); add(box(3.2, 1, 3.2), mat.white, px, 14, 0, g); });
    add(new THREE.TorusGeometry(6.5, 0.45, 8, 32, Math.PI), mat.white, 0, 7.5, 0, g);
    const c = document.createElement("canvas"); c.width = 512; c.height = 96;
    const x = c.getContext("2d"); x.fillStyle = "#f4f2ec"; x.fillRect(0, 0, 512, 96);
    x.fillStyle = "#1f5e3a"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "700 40px sans-serif"; x.fillText("AFTABNAGAR", 256, 34); x.font = "600 28px sans-serif"; x.fillText("আফতাবনগর", 256, 74);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = M(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 });
    flood.push(sign);
    add(box(15.6, 2.8, 1.4), [mat.white, mat.white, mat.white, mat.white, sign, sign], 0, 11.2, 0, g);
  }
  { // BTV Bhaban, Rampura: the white broadcast centre and its red-and-white mast
    const g = new THREE.Group(); g.position.set(SITES.btv.x, 0, SITES.btv.z); lm.add(g);
    add(box(22, 0.5, 18), mat.sand, 0, 0, 0, g);
    add(box(16, 9, 9), mat.campus, -2, 0.5, 2, g);
    add(box(16.4, 1.4, 9.4), mat.lobby, -2, 4, 2, g);
    add(box(7, 5, 6), mat.white, -4, 0.5, -5, g);
    const c = document.createElement("canvas"); c.width = 4; c.height = 64;
    const x = c.getContext("2d"); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#f2f2f2" : "#d42a2a"; x.fillRect(0, i * 8, 4, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.CylinderGeometry(0.18, 0.75, 46, 6).translate(0, 23, 0), M(0xffffff, { map: t }), 7, 0.5, -4, g);
    add(new THREE.SphereGeometry(0.55, 10, 8), beaconMat, 7, 47, -4, g).castShadow = false;
  }
  { // the Buddhist monastery at Merul Badda: a great golden seated Buddha on a lotus, a white vihara with tiered roofs
    const g = new THREE.Group(); g.position.set(SITES.vihara.x, 0, SITES.vihara.z); g.rotation.y = -Math.PI / 2; lm.add(g); // faces Pragati Sarani, to its west
    add(box(20, 0.5, 20), mat.marble, 0, 0, 0, g);
    add(box(14, 5, 8), mat.white, 0, 0.5, -6, g);
    [[11, 2.6, 5.5], [8, 2.2, 7.8], [5, 2, 9.7]].forEach(([r, h, y]) => add(new THREE.ConeGeometry(r * 0.72, h, 4, 1).rotateY(Math.PI / 4).scale(1.4, 1, 0.9).translate(0, h / 2, 0), mat.brick, 0, y - 1.3, -6, g));
    add(new THREE.ConeGeometry(0.35, 3, 8).translate(0, 1.5, 0), mat.gold, 0, 10.6, -6, g);
    const B = new THREE.Group(); B.position.set(0, 0.5, 3); g.add(B);
    add(new THREE.CylinderGeometry(3.4, 3.8, 1.8, 24).translate(0, 0.9, 0), mat.marble, 0, 0, 0, B);
    add(new THREE.CylinderGeometry(3.7, 2.4, 1.2, 16).translate(0, 0.6, 0), mat.buddha, 0, 1.8, 0, B); // lotus
    add(new THREE.SphereGeometry(1, 20, 12).scale(3.1, 1.15, 2.1), mat.buddha, 0, 3.8, 0, B); // crossed legs
    add(new THREE.SphereGeometry(1, 20, 14).scale(1.85, 2.7, 1.35), mat.buddha, 0, 6.2, -0.2, B); // body in its robe
    add(new THREE.SphereGeometry(1, 14, 8).scale(1.25, 0.42, 0.85), mat.buddha, 0, 4.7, 1.1, B); // hands in the lap
    add(new THREE.CylinderGeometry(0.5, 0.6, 0.7, 12), mat.buddha, 0, 9, -0.2, B);
    add(new THREE.SphereGeometry(1.05, 20, 14), mat.buddha, 0, 10.2, -0.15, B); // head
    add(new THREE.SphereGeometry(0.45, 12, 8), mat.buddha, 0, 11.3, -0.2, B); // ushnisha
  }

  // ----- stadiums: an oval bowl of stands, a green, four floodlight towers that light up after dark -----
  const pitchMat = M(0x5f9a45, { roughness: 1, emissive: 0x5f9a45, emissiveIntensity: 0 });
  flood.push(pitchMat); // lit green under the floodlights after dark
  const stadium = (x, z, rx, rz, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; lm.add(g);
    const ring = (ro, ri, h, m, y = 0) => {
      const sh = new THREE.Shape(); sh.absellipse(0, 0, rx - ro, rz - ro, 0, Math.PI * 2, false);
      const hole = new THREE.Path(); hole.absellipse(0, 0, rx - ri, rz - ri, 0, Math.PI * 2, true); sh.holes.push(hole);
      return add(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2), m, 0, y, 0, g);
    };
    ring(0, 5, 6.5, mat.concrete); // upper stands
    ring(5, 8, 3.2, mat.concrete); // lower tier
    ring(-0.4, 4, 0.5, mat.white, 6.5); // roof rim
    const pitch = new THREE.Shape(); pitch.absellipse(0, 0, rx - 8, rz - 8, 0, Math.PI * 2, false);
    add(new THREE.ExtrudeGeometry(pitch, { depth: 0.2, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2), pitchMat, 0, 0, 0, g);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
      const px = sx * (rx + 1) * 0.74, pz = sz * (rz + 1) * 0.74;
      add(box(0.8, 22, 0.8), mat.concrete, px, 0, pz, g);
      const head = add(box(4.4, 2.6, 0.5), lampHeadMat, px, 22, pz, g);
      head.rotation.y = Math.atan2(-px, -pz); head.castShadow = false; // faces the pitch
    });
  };
  stadium(SITES.bbStadium.x, SITES.bbStadium.z, 18, 13, 0); // Bangabandhu National Stadium, beside Shapla Chattar
  stadium(SITES.mirpurStadium.x, SITES.mirpurStadium.z, 20, 16, 0.3); // Sher-e-Bangla National Cricket Stadium, Mirpur

  // ----- malls -----
  { // Bashundhara City, Panthapath: a broad glazed podium and its tall office tower
    const g = new THREE.Group(); g.position.set(SITES.bcity.x, 0, SITES.bcity.z); lm.add(g);
    add(box(24, 9, 18), mat.campus, 0, 0, 0, g);
    add(box(24.2, 3.2, 18.2), mat.lobby, 0, 2.5, 0, g);
    add(box(11, 34, 11), mat.glass, 4, 9, -2, g);
    add(box(11.6, 1.2, 11.6), mat.white, 4, 43, -2, g);
  }
  { // Jamuna Future Park, Kuril: a vast low mall behind a long curved glass front
    const g = new THREE.Group(); g.position.set(SITES.jfp.x, 0, SITES.jfp.z); lm.add(g);
    add(box(34, 12, 24), mat.campus, 3, 0, 0, g);
    add(new THREE.CylinderGeometry(28, 28, 12, 40, 1, true, -Math.PI / 2 - 0.5, 1).translate(0, 6, 0), mat.lobby, 12, 0, 0, g); // the curved front, facing Pragati Sarani
    add(new THREE.CylinderGeometry(5, 5, 3, 24).translate(0, 1.5, 0), mat.white, 3, 12, 0, g);
    add(new THREE.SphereGeometry(5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat.lobby, 3, 15, 0, g);
  }

  // ----- Kuril flyover: looping ramps stacked over the junction of Bishwa Road and Pragati Sarani -----
  {
    const g = new THREE.Group(); g.position.set(SITES.kuril.x, 0, SITES.kuril.z); lm.add(g);
    [[11, 5, 0], [8, 8.5, 1.2]].forEach(([r, y, a]) => {
      add(new THREE.TorusGeometry(r, 1.6, 6, 48, Math.PI * 1.6).rotateX(Math.PI / 2).scale(1, 0.3, 1).rotateY(a), mat.white, 0, y, 0, g);
      for (let k = 0; k < 10; k++) { // columns, but never on a road
        const t = a + (k / 10) * Math.PI * 1.6, cx = Math.cos(t) * r, cz = Math.sin(t) * r, m = maskAt(SITES.kuril.x + cx, SITES.kuril.z + cz);
        if (m[2] > 128 && m[0] < 128) continue;
        add(new THREE.CylinderGeometry(0.5, 0.6, y, 8).translate(0, y / 2, 0), mat.concrete, cx, 0, cz, g);
      }
    });
  }

  // ----- elevated roads: deck with parapets, piers wherever the deck is high enough and the ground is free -----
  const elevated = (E, W, pierOk) => {
    const segs = [];
    for (let k = 0; k + 2 <= E.L; k += 2) if (E.ys[k] > 0.3 || E.ys[k + 2] > 0.3) segs.push(k);
    const deck = new THREE.InstancedMesh(mergeGeometries([
      new THREE.BoxGeometry(W, 0.9, 1).translate(0, -0.45, 0).toNonIndexed(),
      new THREE.BoxGeometry(0.3, 0.8, 1).translate(W / 2 - 0.15, 0.4, 0).toNonIndexed(),
      new THREE.BoxGeometry(0.3, 0.8, 1).translate(-W / 2 + 0.15, 0.4, 0).toNonIndexed(),
    ]), mat.concrete, segs.length);
    dummy.rotation.order = "YXZ";
    segs.forEach((k, i) => {
      const j = k + 2, L = Math.hypot(E.xs[j] - E.xs[k], E.zs[j] - E.zs[k]);
      dummy.position.set((E.xs[k] + E.xs[j]) / 2, (E.ys[k] + E.ys[j]) / 2, (E.zs[k] + E.zs[j]) / 2);
      dummy.rotation.set(-Math.atan2(E.ys[j] - E.ys[k], L), Math.atan2(E.xs[j] - E.xs[k], E.zs[j] - E.zs[k]), 0);
      dummy.scale.set(1, 1, L + 0.12); dummy.updateMatrix(); deck.setMatrixAt(i, dummy.matrix);
    });
    dummy.rotation.order = "XYZ"; dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
    deck.castShadow = deck.receiveShadow = true; scene.add(deck);
    const piers = [];
    for (let k = 6; k < E.L - 6; k += W > 6 ? 16 : 9) if (E.ys[k] > 2.5 && pierOk(k)) piers.push(k);
    const pier = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.75, 1, 10).translate(0, 0.5, 0), mat.concrete, piers.length);
    const cap = new THREE.InstancedMesh(new THREE.BoxGeometry(W * 0.66, 0.9, 1.6), mat.concrete, piers.length);
    piers.forEach((k, i) => {
      dummy.position.set(E.xs[k], 0, E.zs[k]); dummy.rotation.set(0, E.hs[k], 0); dummy.scale.set(1, E.ys[k] - 1.3, 1); dummy.updateMatrix(); pier.setMatrixAt(i, dummy.matrix);
      dummy.position.y = E.ys[k] - 1.35; dummy.scale.set(1, 1, 1); dummy.updateMatrix(); cap.setMatrixAt(i, dummy.matrix);
    });
    pier.castShadow = cap.castShadow = true; scene.add(pier, cap);
  };
  elevated(EXPRESS, 9, (k) => EXPRESS.off[k] < 0.4 || EXPRESS.off[k] > 8.6); // piers in Airport Road's median, or beside it on the ramps
  elevated(RAMPURA_LOOP, 5.5, (k) => { const m = maskAt(RAMPURA_LOOP.xs[k], RAMPURA_LOOP.zs[k]); return !(m[2] > 128 && m[0] < 128); }); // never on a road

  // the national flag over the Sangsad plaza (waves in the frame loop)
  const flagGeo = new THREE.PlaneGeometry(6, 3.6, 16, 6).translate(3, 0, 0);
  const flagBase = flagGeo.attributes.position.array.slice();
  {
    const c = document.createElement("canvas"); c.width = 200; c.height = 120;
    const x = c.getContext("2d"); x.fillStyle = "#006a4e"; x.fillRect(0, 0, 200, 120);
    x.fillStyle = "#f42a41"; x.beginPath(); x.arc(90, 60, 40, 0, Math.PI * 2); x.fill(); // disc sits toward the hoist
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const fg = new THREE.Group(); fg.position.set(SITES.sangsad.x + 6, 2.2, SITES.sangsad.z + 40); lm.add(fg); // on the South Plaza
    add(new THREE.CylinderGeometry(0.18, 0.24, 18, 6).translate(0, 9, 0), mat.white, 0, 1, 0, fg);
    add(flagGeo, M(0xffffff, { map: t, side: THREE.DoubleSide, roughness: 0.9 }), 0, 17, 0, fg).castShadow = false;
  }
  function waveFlag(time) {
    const p = flagGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const u = flagBase[i] / 6; // 0 at the pole, 1 at the fly end
      p[i + 2] = Math.sin(flagBase[i] * 1.1 - time * 4) * 0.45 * u;
      p[i + 1] = flagBase[i + 1] - u * u * 0.3;
    }
    flagGeo.attributes.position.needsUpdate = true;
    flagGeo.computeVertexNormals();
  }

  // neighbourhood mosques: a white prayer hall, a dome, one tall minaret
  {
    const n = mosques.length;
    const hall = new THREE.InstancedMesh(unitBox, M(0xf2efe8), n);
    const dome = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff, { roughness: 0.5 }), n);
    const minaret = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.75, 1, 10).translate(0, 0.5, 0), M(0xf2efe8), n);
    // onion cap sitting on a small balcony ring, so it reads as part of the minaret rather than a loose shape
    const cap = new THREE.InstancedMesh(mergeGeometries([
      new THREE.CylinderGeometry(0.95, 0.95, 0.3, 12).toNonIndexed().translate(0, 0.15, 0),
      new THREE.SphereGeometry(0.72, 12, 8).toNonIndexed().scale(1, 1.25, 1).translate(0, 1.05, 0),
    ].map((g) => (g.deleteAttribute("uv"), g))), M(0xffffff), n);
    mosques.forEach((m, i) => {
      const r = Math.min(m.w, m.d) * 0.34, H = 4, mh = 8.5;
      const c = Math.cos(m.rot), s = Math.sin(m.rot), ox = m.w * 0.38, oz = -m.d * 0.38;
      dummy.rotation.set(0, m.rot, 0);
      dummy.position.set(m.x, 0, m.z); dummy.scale.set(m.w * 0.9, H, m.d * 0.9); dummy.updateMatrix(); hall.setMatrixAt(i, dummy.matrix);
      dummy.position.set(m.x, H, m.z); dummy.scale.set(r, r * 1.15, r); dummy.updateMatrix(); dome.setMatrixAt(i, dummy.matrix);
      const mx = m.x + ox * c + oz * s, mz = m.z - ox * s + oz * c;
      dummy.position.set(mx, 0, mz); dummy.scale.set(1, mh, 1); dummy.updateMatrix(); minaret.setMatrixAt(i, dummy.matrix);
      dummy.position.set(mx, mh, mz); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); cap.setMatrixAt(i, dummy.matrix);
      const dc = col(m.green ? 0x3f8f6a : 0xf4f2ec);
      dome.setColorAt(i, dc); cap.setColorAt(i, dc);
    });
    [hall, dome, minaret, cap].forEach((im) => { im.castShadow = im.receiveShadow = true; scene.add(im); });
  }

  // Hatirjheel: sculpted white arch bridges across the lake, a U-loop ramp at either end, lights that change colour at night
  {
    const seg = (i) => { const [ax, az] = HJ[i], [bx, bz] = HJ[i + 1]; return { x: (ax + bx) / 2, z: (az + bz) / 2, a: Math.atan2(bx - ax, bz - az) }; };
    const archBridge = ({ x, z, a }) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a + Math.PI / 2; lm.add(g); // local z runs across the lake
      const L = 22, rise = 1.1; // spans the water and walkways, landing short of the loop roads
      const deckShape = new THREE.Shape(); // a gently humped deck, its underside arched
      for (let i = 0; i <= 20; i++) { const u = i / 20 - 0.5; deckShape[i ? "lineTo" : "moveTo"](u * L, 0.7 + rise * (1 - 4 * u * u)); }
      for (let i = 20; i >= 0; i--) { const u = i / 20 - 0.5; deckShape.lineTo(u * L, 0.1 + rise * 1.3 * (1 - 4 * u * u) - 0.4); }
      add(new THREE.ExtrudeGeometry(deckShape, { depth: 5, bevelEnabled: false }).translate(0, 0, -2.5).rotateY(Math.PI / 2), mat.white, 0, 0, 0, g);
      [-1, 1].forEach((sd) => { // a leaning white arch over each edge of the deck, lit from underneath at night
        const pts = [];
        for (let i = 0; i <= 24; i++) { const u = i / 24 - 0.5; pts.push(new THREE.Vector3(sd * (2.7 + 1.4 * (1 - 4 * u * u)), 1.8 + 7.5 * (1 - 4 * u * u), u * L * 0.86)); }
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.32, 8), mat.white, 0, 0, 0, g);
        const strip = [];
        for (let i = 0; i <= 20; i++) { const u = i / 20 - 0.5; strip.push(new THREE.Vector3(sd * 2.55, 0.15 + rise * 1.3 * (1 - 4 * u * u) - 0.4, u * L)); }
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strip), 30, 0.14, 5), hjLights, 0, 0, 0, g).castShadow = false;
      });
    };
    [seg(1), seg(4), seg(2)].forEach(archBridge);
    const uLoop = (x, z, a) => { // a horseshoe ramp lifted on columns over the lake's end
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; lm.add(g);
      const ring = new THREE.TorusGeometry(8, 1.4, 6, 32, Math.PI).rotateX(Math.PI / 2).scale(1, 0.35, 1);
      add(ring, mat.white, 0, 3.6, 0, g);
      add(new THREE.TorusGeometry(8.9, 0.12, 4, 32, Math.PI).rotateX(Math.PI / 2), hjLights, 0, 3.4, 0, g).castShadow = false;
      for (let k = 0; k <= 4; k++) { const t = (k / 4) * Math.PI; add(new THREE.CylinderGeometry(0.5, 0.6, 3.4, 8).translate(0, 1.7, 0), mat.concrete, Math.cos(t) * 8, 0, Math.sin(t) * 8, g); }
    };
    uLoop(HJ[0][0] + 8, HJ[0][1] - 4, Math.atan2(HJ[1][0] - HJ[0][0], HJ[1][1] - HJ[0][1]) + Math.PI / 2);
  }

  // Shahjalal airport terminal
  { // terminal: glass front under a row of shallow curved roof vaults
    const vault = new THREE.CylinderGeometry(8.4, 8.4, 19.6, 28, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.32, 1);
    const A = SITES.airport, tx = A.x - 14;
    add(box(16, 4, 60), mat.white, tx, 0, A.z);
    add(box(0.25, 3.2, 58), mat.glass, tx - 8.1, 0.4, A.z); // glass front facing Airport Road
    [-20, 0, 20].forEach((dz) => add(vault, mat.white, tx, 4, A.z + dz));
    [-14, 14].forEach((dz) => add(box(9, 1.6, 2), mat.concrete, tx + 12, 2.4, A.z + dz)); // boarding bridges out to the apron
    add(new THREE.CylinderGeometry(0.8, 1.2, 12, 8).translate(0, 6, 0), mat.white, A.x - 2, 0, A.z + 50); // control tower
    add(box(3.4, 2.4, 3.4), mat.glass, A.x - 2, 12, A.z + 50);
  }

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
      // an open elevated station: concourse under the deck, side platforms, a canopy well above the trains
      const s = new THREE.Group(); s.position.set(p.x, 0, p.z); s.rotation.y = Math.atan2(t.x, t.z); lm.add(s);
      const top = DECK_Y + 0.8; // rail level
      add(box(10, 2.2, 14), mat.concrete, 0, 2.9, 0, s); // concourse, clear of traffic below
      add(box(10.4, 0.3, 14.4), mat.white, 0, 5.1, 0, s);
      [-1, 1].forEach((side) => {
        [-5.5, 5.5].forEach((z) => add(new THREE.CylinderGeometry(0.4, 0.45, 2.9, 8).translate(0, 1.45, 0), mat.concrete, side * 4.7, 0, z, s)); // outside the lanes
        add(box(1.6, 0.45, 15), mat.concrete, side * 2.6, top - 0.45, 0, s); // platform
        add(box(0.12, 1.1, 15), mat.glass, side * 1.9, top, 0, s); // platform screen doors
        [-6.5, 0, 6.5].forEach((z) => add(new THREE.CylinderGeometry(0.18, 0.18, 3.8, 6).translate(0, 1.9, 0), mat.white, side * 3.25, top, z, s));
      });
      add(box(8.4, 0.35, 16), mat.white, 0, top + 3.8, 0, s); // canopy
      add(box(3.2, 0.12, 15), mat.glass, 0, top + 4.15, 0, s); // skylight
    });
  }
  const CARS = 6, TRAINS = 2;
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.7, 4.4).translate(0, 0.85, 0), M(0xf2f2ef, { roughness: 0.4, emissive: 0xffd9a0, emissiveIntensity: 0 }), CARS * TRAINS);
  const carStripe = new THREE.InstancedMesh(mergeGeometries([ // a red band with a green one above it, like Dhaka's MRT Line 6 trains
    new THREE.BoxGeometry(1.86, 0.3, 4.44).translate(0, 0.55, 0).toNonIndexed(),
    new THREE.BoxGeometry(1.86, 0.16, 4.44).translate(0, 0.82, 0).toNonIndexed(),
  ].map((g, i) => { g.deleteAttribute("uv"); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0).map((_, k) => (i ? [0.02, 0.42, 0.26] : [0.78, 0.13, 0.16])[k % 3]), 3)); return g; })),
  M(0xffffff, { vertexColors: true }), CARS * TRAINS);
  carBody.castShadow = true; scene.add(carBody, carStripe);
  const metroLen = metroCurve.getLength();

  /* ---------- traffic: rickshaws, CNGs, buses ---------- */
  // Vehicles ride fixed lanes along the same smoothed curves the roads are painted with.
  // One speed per lane and even spacing means nothing ever overtakes through anything else.
  const onLand = (x, z) => { const m = maskAt(x, z); return m[0] < 128 && m[1] < 128; }; // not water, park or a landmark plot
  const paths = ROADS.map((r) => ({ ...resample(smoothPts(r.pts)), w: r.w, main: true }));
  // ponytail: footprint test against KEEP only; a landmark outside KEEP isn't covered
  const inShape = (s, x, z) => s.t === "rect" ? Math.abs(x - s.x) < s.w / 2 && Math.abs(z - s.z) < s.d / 2 : Math.hypot(x - s.x, z - s.z) < s.r;
  paths.forEach((p, ri) => {
    for (let k = 0; k <= p.L; k += 2) for (const side of [-1, 1]) {
      const o = side * (p.w / 2 - 0.2), x = p.xs[k] + Math.cos(p.hs[k]) * o, z = p.zs[k] - Math.sin(p.hs[k]) * o;
      const hit = KEEP.find((s) => inShape(s, x, z));
      if (hit) { console.warn(`city: road ${ri} runs through the landmark plot at ${hit.x},${hit.z}`); return; }
    }
  });
  for (let i = 0; i < 140; i++) {
    const g = pick(gridLines), a = R(-300, 260), len = R(40, 140), vert = rnd() < 0.5;
    const pts = vert ? [[g, a], [g, a + len]] : [[a, g], [a + len, g]];
    const path = { ...resample(pts), w: SW, main: false };
    if (path.L > 20 && path.xs.every((x, k) => k % 2 || (inCity(x, path.zs[k]) && onLand(x, path.zs[k])))) paths.push(path);
  }
  // bridges: wherever a main road crosses water it gets a deck edge and railings, never a road lying at water level
  {
    const lines = WATER.filter((w) => w.t === "line").map((w) => ({ q: smoothPts(w.pts), r: w.w / 2 }));
    const wet = (x, z) => {
      for (const w of WATER) {
        if (w.t === "rect" && Math.abs(x - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2) return true;
        if (w.t === "circle" && Math.hypot(x - w.x, z - w.z) < w.r) return true;
      }
      for (const { q, r } of lines) for (let i = 0; i < q.length - 1; i++) {
        const [ax, az] = q[i], [bx, bz] = q[i + 1], dx = bx - ax, dz = bz - az;
        const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), px = ax + dx * t - x, pz = az + dz * t - z;
        if (px * px + pz * pz < r * r) return true;
      }
      return false;
    };
    const spans = []; // [path, sample]
    paths.filter((p) => p.main).forEach((p) => {
      const isWet = p.xs.map((x, k) => wet(x, p.zs[k]));
      isWet.forEach((w, k) => { if (isWet.slice(Math.max(0, k - 3), k + 4).some(Boolean)) spans.push([p, k]); }); // runs on a few units onto each bank
    });
    const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.9, 1.05), mat.concrete, spans.length * 2);
    const girder = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.1, 1.05), mat.concrete, spans.length);
    spans.forEach(([p, k], i) => {
      const h = p.hs[Math.min(k, p.hs.length - 1)], cx = Math.cos(h), sx = Math.sin(h), o = p.w / 2 + 0.3;
      dummy.rotation.set(0, h, 0); dummy.scale.set(1, 1, 1);
      [-1, 1].forEach((sd, n) => { dummy.position.set(p.xs[k] + cx * o * sd, 0.45, p.zs[k] - sx * o * sd); dummy.updateMatrix(); rail.setMatrixAt(i * 2 + n, dummy.matrix); });
      dummy.position.set(p.xs[k], -0.55, p.zs[k]); dummy.scale.set(p.w + 0.9, 1, 1); dummy.updateMatrix(); girder.setMatrixAt(i, dummy.matrix);
    });
    dummy.scale.set(1, 1, 1);
    rail.castShadow = girder.castShadow = true; scene.add(rail, girder);
  }

  // street lights: a pole every ~13 units, alternating sides, on every main road (bridges too)
  const lampPts = [];
  paths.forEach((p) => {
    const sp = p.w >= 7 ? 12 : 14;
    for (let k = 4, n = 0; k < p.L - 4; k += sp, n++) {
      const side = n % 2 ? 1 : -1, h = p.hs[k], cx = Math.cos(h), sx = Math.sin(h);
      const o = side * (p.w / 2 + 0.9), x = p.xs[k] + cx * o, z = p.zs[k] - sx * o;
      if (Math.abs(x) > HW - 4 || Math.abs(z) > HW - 4) continue;
      const m = maskAt(x, z);
      if (m[0] > 200 && m[1] > 200) continue; // landmark plot
      lampPts.push({ x, z, dx: -cx * side, dz: sx * side }); // (dx, dz): towards the road centre
    }
  });
  {
    const pole = mergeGeometries([
      new THREE.CylinderGeometry(0.09, 0.13, 5, 6).translate(0, 2.5, 0).toNonIndexed(),
      new THREE.BoxGeometry(1.9, 0.09, 0.09).translate(0.9, 4.95, 0).toNonIndexed(),
    ].map((g) => (g.deleteAttribute("uv"), g)));
    const poles = new THREE.InstancedMesh(pole, M(0x8a8d91, { roughness: 0.5, metalness: 0.4 }), lampPts.length);
    const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.16, 0.36), lampHeadMat, lampPts.length);
    lampPts.forEach((l, i) => {
      dummy.position.set(l.x, 0, l.z); dummy.rotation.set(0, Math.atan2(-l.dz, l.dx), 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);
      dummy.position.set(l.x + l.dx * 1.75, 4.86, l.z + l.dz * 1.75); dummy.updateMatrix(); heads.setMatrixAt(i, dummy.matrix);
    });
    poles.castShadow = true; scene.add(poles, heads);
  }
  { // the pool of light under each lamp (and a dimmer one at every side-street crossing), switched on at dusk
    const G = 2048, glowC = document.createElement("canvas"); glowC.width = glowC.height = G;
    const lc = worldCtx(glowC, G);
    lc.fillStyle = "#000"; lc.fillRect(-HW, -HW, WORLD, WORLD);
    const pool = (x, z, r, a) => {
      const gr = lc.createRadialGradient(x, z, 0, x, z, r);
      gr.addColorStop(0, `rgba(255,236,206,${a})`); gr.addColorStop(0.45, `rgba(255,226,186,${a * 0.45})`); gr.addColorStop(1, "rgba(255,220,180,0)");
      lc.fillStyle = gr; lc.fillRect(x - r, z - r, r * 2, r * 2);
    };
    lampPts.forEach((l) => pool(l.x + l.dx * 1.75, l.z + l.dz * 1.75, 7, 1));
    for (const gx of gridLines) for (const gz of gridLines) if (inCity(gx, gz) && onLand(gx, gz)) pool(gx, gz, 3.4, 0.45);
    const glowTex = new THREE.CanvasTexture(glowC); glowTex.colorSpace = THREE.SRGBColorSpace;
    groundMat.emissiveMap = glowTex;
  }

  paths.push({ ...EXPRESS, w: 9, main: true, express: true }); // after the street lights: it carries none at ground level
  paths.push({ ...RAMPURA_LOOP, w: 5.5, main: true, loop: true });

  const dens = MOBILE ? 1.7 : 1;
  const veh = [];
  const lane = (path, dir, off, gap, v, kindOf) => {
    for (let s = R(0, gap); s < path.L; s += gap * dens * R(0.85, 1.15)) veh.push({ path, s, dir, off, v, kind: kindOf() });
  };
  paths.forEach((p) => [1, -1].forEach((dir) => {
    if (p.express) { // buses and cars only up on the expressway, quicker than the streets below
      lane(p, dir, 1.3, 18, 6, () => 2); lane(p, dir, 3.3, 24, 6.8, () => 2);
    } else if (p.loop) {
      lane(p, dir, 1.3, 13, 3.6, () => (rnd() < 0.6 ? 1 : 2));
    } else if (p.main) {
      lane(p, dir, p.w / 2 - 0.7, 12, 1.7, () => 0); // kerb lane: cycle rickshaws
      lane(p, dir, Math.max(0.9, p.w / 2 - 2.1), 17, 4.6, () => (rnd() < 0.62 ? 1 : 2)); // inner lane: CNGs and buses
    } else lane(p, dir, 1, 15, 1.5, () => (rnd() < 0.88 ? 0 : 1));
  }));
  const RICK = [0xe63946, 0xf4a261, 0x2a9d8f, 0xe9c46a, 0x8d5bd6, 0xff6f91, 0x3a86ff, 0x0f9d58];
  // each vehicle is one merged geometry; vertex colours keep wheels, hoods, cages and glass dark
  // while the instance colour paints the body
  const part = (geo, x, y, z, shade = 1) => {
    const g = geo.toNonIndexed().translate(x, y, z);
    g.deleteAttribute("uv");
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(shade), 3));
    return g;
  };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const wheel = (r, w = 0.1) => new THREE.CylinderGeometry(r, r, w, 10).rotateZ(Math.PI / 2);
  const hood = (r, len) => new THREE.CylinderGeometry(r, r, len, 10, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
  const VGEO = [
    mergeGeometries([ // cycle rickshaw: rider pedalling in front, painted seat and back plate, black hood, three wheels
      part(wheel(0.26), 0, 0.26, 0.85, 0.08), part(wheel(0.3), -0.42, 0.3, -0.35, 0.08), part(wheel(0.3), 0.42, 0.3, -0.35, 0.08),
      part(B(0.06, 0.06, 1.2), 0, 0.42, 0.25, 0.15),
      part(B(0.24, 0.32, 0.2), 0, 0.82, 0.62, 0.9), part(B(0.16, 0.16, 0.16), 0, 1.06, 0.66, 0.55), part(B(0.1, 0.42, 0.1), 0, 0.5, 0.7, 0.2),
      part(B(0.8, 0.12, 0.6), 0, 0.62, -0.3), part(B(0.8, 0.42, 0.08), 0, 0.82, -0.62), part(B(0.86, 0.24, 0.5), 0, 0.42, -0.32, 0.7),
      part(hood(0.44, 0.84), 0, 0.72, -0.42, 0.1),
    ]),
    mergeGeometries([ // CNG auto-rickshaw: green tub, caged cab, black canvas roof, three wheels
      part(wheel(0.24, 0.14), 0, 0.24, 0.72, 0.08), part(wheel(0.26, 0.14), -0.46, 0.26, -0.45, 0.08), part(wheel(0.26, 0.14), 0.46, 0.26, -0.45, 0.08),
      part(B(0.94, 0.5, 1.2), 0, 0.5, -0.15), part(B(0.62, 0.42, 0.5), 0, 0.46, 0.62),
      part(B(0.92, 0.5, 1.4), 0, 1.0, -0.08, 0.3), part(B(1.0, 0.1, 1.55), 0, 1.3, -0.08, 0.1),
      part(B(0.7, 0.36, 0.06), 0, 0.98, 0.64, 0.25),
    ]),
    mergeGeometries([ // city bus: painted body, window band, windscreen, pale roof, four wheels
      ...[[-0.78, 1.8], [0.78, 1.8], [-0.78, -1.8], [0.78, -1.8]].map(([x, z]) => part(wheel(0.36, 0.2), x, 0.36, z, 0.08)),
      part(B(1.7, 1.45, 5.4), 0, 0.98, 0), part(B(1.74, 0.46, 4.6), 0, 1.38, -0.3, 0.22),
      part(B(1.5, 0.6, 0.04), 0, 1.3, 2.71, 0.2), part(B(1.6, 0.1, 5.2), 0, 1.75, 0, 0.9),
    ]),
  ];
  const vMat = M(0xffffff, { roughness: 0.6, vertexColors: true });
  const vehMeshes = VGEO.map((g, kind) => {
    const list = veh.filter((v) => v.kind === kind);
    const im = new THREE.InstancedMesh(g, vMat, list.length);
    list.forEach((v, i) => { v.mi = i; im.setColorAt(i, col(kind === 0 ? pick(RICK) : kind === 1 ? 0x1e9a52 : pick([0xd13b2e, 0x2f6fb0, 0xe0b23c, 0x4c9a52]))); });
    im.castShadow = true; im.frustumCulled = false; scene.add(im);
    return im;
  });
  function updateTraffic(dt) {
    for (const v of veh) {
      const p = v.path;
      v.s = (v.s + v.v * dt * v.dir + p.L) % p.L;
      const i = Math.floor(v.s), f = v.s - i, j = Math.min(i + 1, p.L);
      const h = p.hs[Math.min(i, p.hs.length - 1)] + (v.dir < 0 ? Math.PI : 0);
      const x = lerp(p.xs[i], p.xs[j], f), z = lerp(p.zs[i], p.zs[j], f);
      const sc = Math.min(1, v.s / 3, (p.L - v.s) / 3); // shrink away at the very ends of a street
      dummy.position.set(x + Math.cos(h) * v.off, (p.ys ? lerp(p.ys[i], p.ys[j], f) : 0) + 0.02, z - Math.sin(h) * v.off);
      dummy.rotation.set(0, h, 0); dummy.scale.setScalar(Math.max(sc, 0.001)); dummy.updateMatrix();
      vehMeshes[v.kind].setMatrixAt(v.mi, dummy.matrix);
    }
    vehMeshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }
  updateTraffic(0);

  /* ---------- the Buriganga: launches and wooden nouka ---------- */
  const RIVER = WATER[0].pts;
  const riverZ = (x) => { for (let i = 0; i < RIVER.length - 1; i++) { const [x0, z0] = RIVER[i], [x1, z1] = RIVER[i + 1]; if (x >= x0 && x <= x1) return lerp(z0, z1, (x - x0) / (x1 - x0)); } return 250; };
  const launch = () => { // a three-deck river launch
    const g = new THREE.Group();
    const hull = pick([0xc0392b, 0x2e6da4, 0x1f8a5f, 0xd98e2b]);
    add(box(3.2, 1.3, 11), M(hull), 0, 0, 0, g);
    add(box(2.9, 1.4, 8.5), mat.white, 0, 1.3, -0.4, g);
    add(box(2.5, 1.2, 5.5), mat.white, 0, 2.7, -0.8, g);
    add(box(2.6, 0.2, 5.8), M(hull), 0, 3.9, -0.8, g);
    g.position.y = -0.7; scene.add(g);
    return g;
  };
  const boats = [];
  for (let i = 0; i < 12; i++) boats.push({ g: launch(), x: R(-320, 320), v: R(2, 4) * (rnd() < 0.5 ? 1 : -1), lane: R(-4, 14) }); // keep clear of the moored launches
  [-13, 0, 13].forEach((px) => { // moored nose-in at the Sadarghat pontoons
    const g = launch(); g.position.set(SITES.sadarghat.x + px, -0.7, SITES.sadarghat.z + 23); g.rotation.y = Math.PI;
  });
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
    updateTaxis(dt);
    noukaS.forEach((n, i) => {
      n.x += n.v * dt; if (n.x > 360) n.x = -360; if (n.x < -360) n.x = 360;
      dummy.position.set(n.x, -0.75, riverZ(n.x) + n.lane); dummy.rotation.set(0, Math.PI / 2 + Math.sin(time * 0.3 + n.r) * 0.3, 0); dummy.scale.set(1, 1, 1);
      dummy.updateMatrix(); nouka.setMatrixAt(i, dummy.matrix);
    });
    nouka.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Hatirjheel water taxis ---------- */
  const hjPath = resample(smoothPts(HJ));
  const taxis = [0, 1, 2, 3, 4].map((i) => {
    const g = new THREE.Group();
    add(box(1.7, 0.6, 5), M(0xf2f2ee), 0, 0, 0, g);
    add(box(1.5, 0.9, 3), M(0x1f7a8c), 0, 0.6, -0.3, g);
    add(box(1.6, 0.12, 3.2), M(0xf2f2ee), 0, 1.5, -0.3, g);
    g.position.y = -0.75; scene.add(g);
    return { g, s: (i / 5) * hjPath.L, v: (i % 2 ? -1 : 1) * R(3, 4.5), lane: i % 2 ? 3 : -3 };
  });
  function updateTaxis(dt) {
    for (const t of taxis) {
      t.s += t.v * dt;
      if (t.s < 2 || t.s > hjPath.L - 2) { t.v *= -1; t.lane *= -1; t.s = clamp(t.s, 2, hjPath.L - 2); } // turn round at the ends
      const i = Math.floor(t.s), h = hjPath.hs[i];
      t.g.position.set(hjPath.xs[i] + Math.cos(h) * t.lane, -0.75, hjPath.zs[i] - Math.sin(h) * t.lane);
      t.g.rotation.y = h + (t.v < 0 ? Math.PI : 0);
    }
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
  let joined = isJoined();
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

  const size = { w: 1, h: 1 };
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    size.w = w; size.h = h;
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
    // landmarks in priority order: when labels collide, the earlier one wins
    { kind: "lm", text: "Jatiya Sangsad Bhaban", bn: "জাতীয় সংসদ ভবন", x: SITES.sangsad.x, y: 28, z: SITES.sangsad.z },
    { kind: "lm", text: "Shaheed Minar", bn: "শহীদ মিনার", x: SITES.minar.x, y: 11, z: SITES.minar.z - 5 },
    { kind: "lm", text: "Ahsan Manzil", bn: "আহসান মঞ্জিল", x: SITES.ahsan.x, y: 21, z: SITES.ahsan.z },
    { kind: "lm", text: "Metro Rail", bn: "মেট্রোরেল", x: -118, y: 8, z: -30 },
    { kind: "lm", text: "Hatirjheel", bn: "হাতিরঝিল", x: 118, y: 5, z: -30 },
    { kind: "lm", text: "Curzon Hall", bn: "কার্জন হল", x: SITES.curzon.x, y: 17, z: SITES.curzon.z },
    { kind: "lm", text: "Lalbagh Fort", bn: "লালবাগ কেল্লা", x: SITES.lalbagh.x, y: 9, z: SITES.lalbagh.z },
    { kind: "lm", text: "Kamalapur Station", bn: "কমলাপুর রেলস্টেশন", x: SITES.kamalapur.x, y: 9, z: SITES.kamalapur.z },
    { kind: "lm", text: "Sadarghat", bn: "সদরঘাট", x: SITES.sadarghat.x, y: 6, z: SITES.sadarghat.z },
    { kind: "lm", text: "Baitul Mukarram", bn: "বায়তুল মোকাররম", x: SITES.mukarram.x, y: 14, z: SITES.mukarram.z },
    { kind: "lm", text: "Shahjalal Airport", bn: "শাহজালাল বিমানবন্দর", x: SITES.airport.x - 14, y: 6, z: SITES.airport.z },
    { kind: "lm", text: "Shapla Chattar", bn: "শাপলা চত্বর", x: SITES.shapla.x, y: 5, z: SITES.shapla.z },
    { kind: "lm", text: "Star Mosque", bn: "তারা মসজিদ", x: SITES.star.x, y: 7, z: SITES.star.z },
    { kind: "lm", text: "Bangabandhu National Stadium", bn: "বঙ্গবন্ধু জাতীয় স্টেডিয়াম", x: SITES.bbStadium.x, y: 9, z: SITES.bbStadium.z },
    { kind: "lm", text: "Sher-e-Bangla Cricket Stadium", bn: "শেরেবাংলা জাতীয় ক্রিকেট স্টেডিয়াম", x: SITES.mirpurStadium.x, y: 9, z: SITES.mirpurStadium.z },
    { kind: "lm", text: "Buddhist Monastery, Merul Badda", bn: "আন্তর্জাতিক বৌদ্ধ বিহার", x: SITES.vihara.x, y: 13, z: SITES.vihara.z },
    { kind: "lm", text: "Aftabnagar Gate", bn: "আফতাবনগর গেট", x: SITES.gate.x, y: 15, z: SITES.gate.z },
    { kind: "lm", text: "Rampura Bridge", bn: "রামপুরা ব্রিজ", x: SITES.rampuraBridge.x, y: 2, z: SITES.rampuraBridge.z },
    { kind: "lm", text: "BTV Bhaban", bn: "বিটিভি ভবন", x: SITES.btv.x, y: 12, z: SITES.btv.z },
    { kind: "lm", text: "Bashundhara City", bn: "বসুন্ধরা সিটি", x: SITES.bcity.x + 4, y: 45, z: SITES.bcity.z - 2 },
    { kind: "lm", text: "Jamuna Future Park", bn: "যমুনা ফিউচার পার্ক", x: SITES.jfp.x, y: 18, z: SITES.jfp.z },
    { kind: "lm", text: "Kuril Flyover", bn: "কুড়িল ফ্লাইওভার", x: SITES.kuril.x, y: 11, z: SITES.kuril.z },
    { kind: "lm", text: "Elevated Expressway", bn: "এক্সপ্রেসওয়ে", x: 72, y: 11, z: -330 },
    { kind: "lm", text: "Dhanmondi Lake", bn: "ধানমন্ডি লেক", x: -106, y: 1, z: 25 },
    { kind: "lm", text: "Bangabhaban", bn: "বঙ্গভবন", x: SITES.bangabhaban.x, y: 9.5, z: SITES.bangabhaban.z - 2 },
    { kind: "lm", text: "Gonobhaban", bn: "গণভবন", x: SITES.gonobhaban.x, y: 7, z: SITES.gonobhaban.z },
    { kind: "lm", text: "Bijoy Sarani", bn: "বিজয় সরণি", x: 14, y: 1, z: -126 },
    { kind: "lm", text: "Novotheatre", bn: "নভোথিয়েটার", x: SITES.novo.x, y: 9.5, z: SITES.novo.z },
    { kind: "lm", text: "South Plaza", bn: "দক্ষিণ প্লাজা", x: SITES.sangsad.x, y: 3, z: SITES.sangsad.z + 43 },
    { kind: "lm", text: "Buriganga", bn: "বুড়িগঙ্গা", x: -60, y: 1, z: 240 },
    { kind: "lm", text: "Smriti Soudho, Savar", bn: "জাতীয় স্মৃতিসৌধ", x: SITES.savar.x, y: 38, z: SITES.savar.z },
    { kind: "lm", text: "North South University", bn: "নর্থ সাউথ বিশ্ববিদ্যালয়", x: SITES.nsu.x, y: 19, z: SITES.nsu.z },
    { kind: "lm", text: "BRAC University", bn: "ব্র্যাক বিশ্ববিদ্যালয়", x: SITES.brac.x, y: 37, z: SITES.brac.z },
    { kind: "lm", text: "East West University", bn: "ইস্ট ওয়েস্ট বিশ্ববিদ্যালয়", x: SITES.ewu.x, y: 20, z: SITES.ewu.z },
    { kind: "lm", text: "Hatirjheel Amphitheatre", bn: "হাতিরঝিল অ্যাম্ফিথিয়েটার", x: SITES.amphi.x, y: 4, z: SITES.amphi.z },
    { kind: "lm", text: "Bangladesh Bank", bn: "বাংলাদেশ ব্যাংক", x: 118, y: 39, z: 96 },
  ];
  TAGS.forEach((t) => {
    const el = document.createElement("span");
    el.className = "tag tag--" + t.kind;
    el.innerHTML = `${t.text}<small lang="bn">${t.bn}</small>`;
    tagsEl.appendChild(el);
    t.el = el; t.v = new THREE.Vector3(t.x, t.y, t.z); t.op = -1; t.w = 0; t.h = 0;
  });
  const measureTags = () => TAGS.forEach((t) => { t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; });
  measureTags();
  document.fonts?.ready.then(measureTags);

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const peek = $("#peek");
  const CLAUSES = ["fewer than 3 bedrooms", "no lift or generator", "over ৳1.5 crore", "more than 30 min from Motijheel", "no good school close by"];
  let peekTimer = 0;
  function pickAt(cx, cy) {
    ndc.set((cx / size.w) * 2 - 1, -(cy / size.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(buildings, false)[0];
    return hit ? hit.instanceId : -1;
  }
  const areaWhy = {
    dhanmondi: "Leafy, near the lake, good schools", mirpur: "Close to Metro stations", uttara: "Planned sectors, Metro to Motijheel",
    gulshan: "Diplomatic zone, top of the budget", banani: "Busy, pricey, close to everything", bashundhara: "Newer blocks, wide roads",
    tejgaon: "Central, mixed commercial", mohammadpur: "Good value, lots of families", motijheel: "Mostly offices", olddhaka: "Historic lanes, tight plots",
    badda: "Good value, growing fast", jatrabari: "Affordable, busy junction",
    mohakhali: "Offices, hospitals, the flyover", rampura: "Busy, central, near Hatirjheel", aftabnagar: "Newer blocks near East West University",
    khilgaon: "Family streets, good value", banasree: "Planned blocks, quiet streets past the khal", diabari: "Open, green, by the Metro depot", purbachal: "Wide roads toward Purbachal",
  };
  on(canvas, "click", (e) => {
    if (NAV.dragged) { NAV.dragged = false; return; } // the end of a drag, not a tap on a building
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
  on($(".peek__x"), "click", closePeek);
  let hoverT = 0;
  on(canvas, "pointermove", (e) => {
    if (MOBILE || performance.now() - hoverT < 90) return;
    hoverT = performance.now();
    if (!NAV.dragged) canvas.style.cursor = pickAt(e.clientX, e.clientY) >= 0 ? "pointer" : "grab";
  });

  const claim = () => {
    if (joined) return;
    joined = true; litSet.add(38); drawFacade();
  };

  return {
    renderer, scene, camera, U, sun, hemi, THEME, water, waterMat, groundMat, farGround, post, postScene, postCam, rt,
    SITES, resize, size, homes, FIN, beacons, promo, crownMat, carBody, carStripe, metroCurve, metroLen, CARS, TRAINS, DECK_Y,
    updateTraffic, updateRiver, waveFlag, plane, TAGS, measureTags, remaining, TOTAL, markMat, faceMat, FOUND, FHt, SUN_DAY, SUN_NIGHT,
    flood, sangsadLit, sangsadFans, lobby: mat.lobby, lampHeadMat, hjLights, beaconMat, lampMat, glowMat: groundMat, claim, isJoined: () => joined, setPR: (v) => { PR = v; resize(); }, getPR: () => PR,
  };
}

/* =====================================================================
   Scroll story
   ===================================================================== */
const S = { stop: -1, tour: 0, hero: 1, step: 0, match: -1, lift: [0, 0, 0], glow: [0, 0, 0], sink: 0, rise: 0, fit: 0, found: 0, end: 0, areas: 0 };
let sec = {}, docH = 0, anchors = [];

// oy shifts the framing: the target sits oy × screen-height above centre, clear of the text panels on phones
// ox does the same sideways (desktop: keeps the subject clear of the cards on the right)
const P = (x, y, z, r, el, az, oy = 0, ox = 0) => ({ x, y, z, r, el, az, oy, ox });
function measure() {
  const top = (id) => { const e = $(id); const b = e.getBoundingClientRect(); return { top: b.top + scrollY, h: b.height }; };
  sec = { brief: top("#brief"), matches: top("#matches"), fit: top("#fit"), founding: top("#founding"), tourx: top("#tour"), faq: top("#faq"), final: top("#final") };
  docH = document.documentElement.scrollHeight;
  const vh = innerHeight;
  const B = sec.brief, Mt = sec.matches, Fi = sec.fit, Fo = sec.founding;
  const narrow = innerWidth < 760;
  const HERO = narrow ? P(-40, 0, 0, 470, 42, 14, 0.24) : P(-50, 0, 10, 520, 34, 18);
  const fin = city ? city.FIN.map((f) => f.home) : [];
  // the tour: each matched flat is framed with a famous neighbour behind it
  const LM = city ? city.SITES : {};
  const TOUR = [LM.minar, { x: -60, z: -80 }, LM.airport]; // Shaheed Minar + Curzon Hall · Metro + Sangsad · Shahjalal
  const fp = (i, turn) => {
    const h = fin[i], m = TOUR[i];
    if (!h || !m) return HERO;
    const dx = m.x - h.x, dz = m.z - h.z;
    const az = Math.atan2(-dx, -dz) / DEG + turn; // camera on the far side of the flat, looking past it to the landmark
    const tx = h.x + dx * 0.12, tz = h.z + dz * 0.12; // aim a little past the flat so both share the frame
    return P(tx, h.h * 0.5, tz, narrow ? 112 : 96, narrow ? 30 : 25, az, narrow ? -0.11 : 0, narrow ? 0 : 0.1);
  };
  const F = city ? city.FOUND : { x: 0, z: 0 };
  const FH = city ? city.FHt : 30;
  anchors = [
    [0, HERO],
    [B.top, narrow ? P(-50, 0, -40, 600, 52, 8, 0.2) : P(-60, 0, -30, 560, 48, 8)],
    [B.top + B.h - vh, narrow ? P(-70, 0, -90, 620, 64, -4, 0.2) : P(-80, 0, -80, 600, 62, -6)],
  ];
  const span = Mt.h - vh;
  // first a front view of the landmark, held while the camera circles slowly, then the flat beside it
  const SHOT = [
    { x: -52, y: 9, z: 100, r: 58, az: -18 }, // Shaheed Minar, from the plaza in front
    { x: -60, y: 12, z: -80, r: 120, az: 20 }, // Jatiya Sangsad Bhaban across its lake
    { x: 111, y: 5, z: -360, r: 86, az: -100 }, // Shahjalal terminal from Airport Road, runway behind, planes on approach
  ];
  const lp = (i, turn) => { const m = SHOT[i]; return P(m.x, m.y, m.z, narrow ? m.r * 1.25 : m.r, narrow ? 16 : 13, m.az + turn, narrow ? -0.1 : -0.05, narrow ? 0 : -0.06); };
  [0, 1, 2].forEach((i) => {
    const t0 = i / 3;
    anchors.push([Mt.top + span * (t0 + 0.03), lp(i, -8)]);
    anchors.push([Mt.top + span * (t0 + 0.15), lp(i, 8)]); // stay with the landmark
    anchors.push([Mt.top + span * (t0 + 0.21), fp(i, narrow ? -7 : 26)]);
    anchors.push([Mt.top + span * (t0 + 1 / 3 - 0.05), fp(i, narrow ? 7 : 40)]); // slow orbit while the card is read
  });
  const fs = Fi.h - vh;
  const fy = narrow ? 0.24 : 0;
  anchors.push([Fi.top + fs * 0.05, P(city ? 70 : 0, 18, -2, narrow ? 240 : 200, 22, 34, fy)]);
  anchors.push([Fi.top + fs * 0.4, P(55, 12, -4, narrow ? 270 : 220, 26, 30, fy)]);
  anchors.push([Fi.top + fs * 0.85, narrow ? P(-70, 0, -110, 540, 44, 14, fy) : P(-80, 0, -100, 470, 40, 16)]);
  anchors.push([Fo.top - vh * 0.25, P(F.x - (narrow ? 0 : 22), FH * 0.55, F.z, narrow ? 130 : 92, 10, -6, narrow ? 0.12 : 0)]);
  anchors.push([Fo.top + Fo.h - vh, P(F.x - (narrow ? 0 : 22), FH * 0.55, F.z, narrow ? 124 : 86, 9, 6, narrow ? 0.12 : 0)]);
  // fly-over: each newer area held with a slow turn while its caption is read, then on to the next
  const T = sec.tourx, ts = T.h - vh, nStops = flyover.length;
  flyover.forEach((f, i) => {
    const a = exploreAreas.find((x) => x.id === f.id);
    const at = (turn) => P(a.x, 0, a.z, narrow ? a.r * 1.25 : a.r, a.el + 2, a.az + turn, narrow ? 0.16 : 0, narrow ? 0 : -0.12);
    anchors.push([T.top + ts * (i / nStops + 0.05), at(-10)]);
    anchors.push([T.top + ts * ((i + 1) / nStops - 0.07), at(12)]);
  });
  anchors.push([sec.faq.top + vh * 0.2, P(0, 0, -20, 620, 50, -20)]);
  anchors.push([docH - vh, P(-40, 0, -40, 560, 32, -48)]);
  anchors.sort((a, b) => a[0] - b[0]);
}

function poseAt(y) {
  if (y <= anchors[0][0]) return { ...anchors[0][1] };
  for (let i = 0; i < anchors.length - 1; i++) {
    const [ya, a] = anchors[i], [yb, b] = anchors[i + 1];
    if (y <= yb) {
      // half-eased: keeps moving under a steady scroll instead of stalling at every anchor
      const l = clamp((y - ya) / Math.max(1, yb - ya)), t = lerp(l, ease(l), 0.5);
      const far = Math.hypot(b.x - a.x, b.z - a.z);
      const o = {};
      for (const k in a) o[k] = lerp(a[k], b[k], t);
      o.r += Math.sin(Math.PI * t) * Math.min(far * 0.35, 170); // gentle pull back when travelling across town
      o.el += Math.sin(Math.PI * t) * Math.min(far * 0.04, 12);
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
  S.tour = S.match >= 0 ? 1 : 0;
  S.lift = [0, 1, 2].map((i) => (inM ? sstep(0.1, 0.35, mp * 3 - i) * (1 - sstep(0.9, 1.05, mp * 3 - i)) : 0));

  S.fit = clamp((y - Fi.top) / (Fi.h - vh));
  S.sink = sstep(0.15, 0.45, S.fit);
  S.rise = y > Fi.top ? sstep(0.5, 0.75, S.fit) * (1 - sstep(Fo.top - vh * 0.6, Fo.top - vh * 0.1, y)) : 0;
  const briefGlow = sstep(4.6, 5, step) * (y < Fi.top ? 1 : 0);
  S.glow = [0, 1, 2].map((i) => Math.max(briefGlow * (inM ? 0.4 : 1), inM ? S.lift[i] : 0, S.rise));
  S.found = sstep(Fo.top - vh * 0.9, Fo.top - vh * 0.1, y) * (1 - sstep(sec.tourx.top - vh * 0.6, sec.tourx.top, y));
  const T = sec.tourx, tp = clamp((y - T.top) / (T.h - vh));
  S.stop = y >= T.top - vh * 0.2 && y <= T.top + T.h - vh * 0.6 ? Math.min(flyover.length - 1, Math.floor(tp * flyover.length)) : -1;
  if (S.stop >= 0) S.tour = 1;
  S.end = sstep(sec.faq.top, docH - vh, y);
}

/* DOM side of the story */
const clauses = $$(".clause");
const stepsLi = $$(".brief__steps li");
const cards = $$(".card");
const stops = $$(".stop");
let lastStop = -2;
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
  if (S.stop !== lastStop) { stops.forEach((el, i) => el.classList.toggle("is-on", i === S.stop)); lastStop = S.stop; }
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
const cur = { x: 0, y: 0, z: 0, r: 500, el: 30, az: 0, oy: 0, ox: 0 };
const POSE_KEYS = Object.keys(cur);
// text panels that labels must never sit on
const keepOut = $$(".hero__inner, .hero__hint, .explore, .brief__card, .matches__head, .cards, .fit__card, .tourx__card, .founding__head, .founding__grid, .final, .nav");
const placed = [];
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
on(window, "pointermove", (e) => { mouse.tx = e.clientX / innerWidth - 0.5; mouse.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
let first = true, last = performance.now(), slow = 0, night = root.dataset.theme === "light" ? 0 : 1;
const LR = new THREE.Vector3(), LU = new THREE.Vector3(), CEN = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const tgt = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), carM = new THREE.Matrix4();
const FAR_DAY = new THREE.Color(0x8e9f63), FAR_NIGHT = new THREE.Color(0x2c3526);
const THEME_SECS = 4.5; // length of the sunrise / sunset
const DUSK = { bg: new THREE.Color(0xd9825a), sky: new THREE.Color(0xffa070), sun: new THREE.Color(0xff7a35), water: new THREE.Color(0x6a4a50) };

/* "Explore Dhaka": a chip flies the camera to an area and circles it; scrolling or Esc hands it back to the story */
const FLY_SECS = 2.6;
const EX = { area: null, to: null, y0: 0, spin: 0, fly: null }; // fly: { from, t } blends any camera hand-over
const exBar = $(".explore");
const exBtns = exBar ? $$("[data-area]", exBar) : [];
function setExplore(id) {
  const a = exploreAreas.find((x) => x.id === id) || null;
  EX.fly = { from: { ...cur }, t: 0 };
  NAV.x = NAV.z = NAV.az = NAV.el = 0; NAV.k = 1;
  EX.area = a; EX.y0 = scrollY; EX.spin = 0;
  if (a) {
    const to = { x: a.x, y: 0, z: a.z, r: a.r, el: a.el, az: a.az, oy: 0, ox: 0 };
    to.az += Math.round((cur.az - to.az) / 360) * 360; // turn the short way round
    EX.to = to;
  }
  root.classList.toggle("is-exploring", !!a);
  exBtns.forEach((b) => b.setAttribute("aria-pressed", String(!!a && b.dataset.area === id)));
}
if (exBar) {
  let cd = null, chipDragged = false;
  on(exBar, "pointerdown", (e) => { if (e.pointerType === "mouse") { cd = { x: e.clientX, s: exBar.scrollLeft }; chipDragged = false; } });
  on(window, "pointermove", (e) => {
    if (!cd) return;
    const dx = e.clientX - cd.x;
    if (Math.abs(dx) > 5) { chipDragged = true; exBar.classList.add("is-dragging"); }
    if (chipDragged) exBar.scrollLeft = cd.s - dx;
  });
  on(window, "pointerup", () => { cd = null; exBar.classList.remove("is-dragging"); });
  on(exBar, "click", (e) => { if (chipDragged) { e.stopPropagation(); e.preventDefault(); chipDragged = false; } }, { capture: true });
  on(exBar, "click", (e) => {
    const b = e.target.closest("[data-area]");
    if (b) setExplore(EX.area && EX.area.id === b.dataset.area ? null : b.dataset.area);
  });
  on(window, "keydown", (e) => { if (e.key === "Escape" && EX.area) setExplore(null); });
}
// drag: pan the ground under the cursor (left button / two fingers), turn and tilt (right button or Shift / two-finger twist), pinch to zoom
const panBy = (dx, dy) => {
  const a = cur.az * DEG, e = Math.max(12, cur.el) * DEG;
  const k = (2 * cur.r * Math.tan((city.camera.fov * DEG) / 2)) / innerHeight; // world units per pixel at the target
  NAV.x += (-Math.cos(a) * dx - Math.sin(a) * dy / Math.sin(e)) * k;
  NAV.z += (Math.sin(a) * dx - Math.cos(a) * dy / Math.sin(e)) * k;
  NAV.y0 = scrollY;
};
const turnBy = (dx, dy) => { NAV.az -= dx * 0.3; NAV.el = clamp(NAV.el + dy * 0.2, -25, 40); NAV.y0 = scrollY; };
if (city) {
  let d = null;
  on(canvas, "pointerdown", (e) => {
    if (e.pointerType !== "mouse") return; // touch: one finger keeps scrolling the page, two fingers move the map
    d = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, turn: e.button === 2 || e.shiftKey };
    NAV.dragged = false;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* not capturable (e.g. a synthetic pointer); the drag still works over the canvas */ }
  });
  on(canvas, "pointermove", (e) => {
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
    if (!NAV.dragged && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return;
    NAV.dragged = true; canvas.style.cursor = "grabbing";
    if (d.turn) turnBy(dx, dy); else panBy(dx, dy);
  });
  const end = () => { if (d) { d = null; canvas.style.cursor = "grab"; setTimeout(() => (NAV.dragged = false), 0); } };
  on(canvas, "pointerup", end); on(canvas, "pointercancel", end);
  on(canvas, "contextmenu", (e) => e.preventDefault());
  on(canvas, "wheel", (e) => { if (e.ctrlKey) { e.preventDefault(); NAV.k = clamp(NAV.k * Math.exp(e.deltaY * 0.01), 0.35, 2.5); NAV.y0 = scrollY; } }, { passive: false }); // trackpad pinch
  let t2 = null;
  const two = (e) => { const [a, b] = e.touches; return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), a: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) }; };
  on(canvas, "touchstart", (e) => { if (e.touches.length === 2) t2 = two(e); }, { passive: true });
  on(canvas, "touchmove", (e) => {
    if (e.touches.length !== 2 || !t2) return;
    e.preventDefault(); // two fingers move the map, not the page
    const n = two(e);
    panBy(n.x - t2.x, n.y - t2.y);
    let da = n.a - t2.a; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    NAV.az -= da / DEG; NAV.k = clamp(NAV.k * (t2.d / Math.max(1, n.d)), 0.35, 2.5);
    t2 = n;
  }, { passive: false });
  on(canvas, "touchend", (e) => { if (e.touches.length < 2) t2 = null; });
  canvas.style.cursor = "grab";
}
function applyNav(w, dt) {
  if (Math.abs(scrollY - NAV.y0) > 40) { // scrolling hands the camera back to the story, gliding
    const f = Math.exp(-dt * 2.5);
    NAV.x *= f; NAV.z *= f; NAV.az *= f; NAV.el *= f; NAV.k = 1 + (NAV.k - 1) * f;
  }
  w.x = clamp(w.x + NAV.x, -600, 600); w.z = clamp(w.z + NAV.z, -600, 600);
  w.az += NAV.az; w.el = clamp(w.el + NAV.el, 8, 82); w.r *= NAV.k;
  return w;
}

function cameraWant(y, dt) {
  if (EX.area && Math.abs(scrollY - EX.y0) > 30) setExplore(null);
  const target = EX.area ? { ...EX.to } : poseAt(y);
  if (EX.area) { EX.spin += dt * 4 * (EX.fly ? EX.fly.t : 1); target.az += EX.spin; } // slow circle once arrived
  if (!EX.fly) return target;
  EX.fly.t = REDUCED ? 1 : Math.min(1, EX.fly.t + dt / FLY_SECS);
  const f = ease(EX.fly.t), a = EX.fly.from, far = Math.hypot(target.x - a.x, target.z - a.z);
  const o = {};
  for (const k of POSE_KEYS) o[k] = lerp(a[k], target[k], f);
  o.r += Math.sin(Math.PI * f) * Math.min(far * 0.5, 320); // rise up for the trip across town
  o.el += Math.sin(Math.PI * f) * Math.min(far * 0.05, 14);
  if (EX.fly.t >= 1) EX.fly = null;
  return o;
}

function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (lenis) lenis.raf(now);
  const y = scrollY;
  story(y);
  paintDOM();
  if (!city) return;
  const c = city, U = c.U;
  U.uTime.value += dt;
  const time = U.uTime.value;

  // theme: the switch plays a sunset (or sunrise): the sun sinks low and the sky passes through orange and pink
  const wantNight = root.dataset.theme === "light" ? 0 : 1;
  const tStep = REDUCED ? 1 : dt / THEME_SECS;
  night += clamp(wantNight - night, -tStep, tStep);
  const n = ease(night), dusk = Math.sin(Math.PI * night);
  U.uNight.value = n;
  const D = c.THEME.day, N = c.THEME.night;
  c.scene.background.copy(D.bg).lerp(N.bg, n).lerp(DUSK.bg, dusk * 0.8);
  c.scene.fog.color.copy(c.scene.background);
  c.hemi.color.copy(D.hemiSky).lerp(N.hemiSky, n).lerp(DUSK.sky, dusk * 0.6);
  c.hemi.groundColor.copy(D.hemiGround).lerp(N.hemiGround, n);
  c.hemi.intensity = lerp(D.hemiI, N.hemiI, n);
  c.sun.color.copy(D.sun).lerp(N.sun, n).lerp(DUSK.sun, dusk * 0.9);
  c.sun.intensity = lerp(D.sunI, N.sunI, n) * (1 - 0.2 * dusk);
  c.groundMat.color.copy(D.ground).lerp(N.ground, n);
  c.farGround.material.color.copy(FAR_DAY).lerp(FAR_NIGHT, n);
  c.waterMat.color.copy(D.water).lerp(N.water, n).lerp(DUSK.water, dusk * 0.5);
  c.faceMat.emissiveIntensity = lerp(0.25, 0.85, n);
  c.carBody.material.emissiveIntensity = n * 0.35;
  c.flood.forEach((m) => (m.emissiveIntensity = n * 0.32));
  // street lights and the Sangsad floodlights come on only once the sun is mostly down
  const lamps = sstep(0.35, 0.8, night);
  c.glowMat.emissiveIntensity = lamps * 1.05;
  c.lampHeadMat.color.setRGB(0.23 + lamps * 1.7, 0.24 + lamps * 1.55, 0.25 + lamps * 1.25);
  c.hjLights.emissive.setHSL((time * 0.03) % 1, 0.85, 0.55);
  const blink = lamps * (Math.sin(time * 3) > 0.2 ? 1 : 0.15);
  c.beaconMat.color.setRGB(0.33 + blink * 1.6, 0.07 + blink * 0.1, 0.07 + blink * 0.1);
  c.hjLights.emissiveIntensity = lamps * 1.6;
  c.sangsadLit.forEach((m) => (m.emissiveIntensity = lamps * 0.95));
  c.lobby.emissiveIntensity = n * 0.55;
  c.sangsadFans.forEach((f) => (f.material.opacity = lamps * 0.16));
  c.lampMat.color.setRGB(0.13 + lamps * 0.87, 0.13 + lamps * 0.7, 0.13 + lamps * 0.4);

  // story → shaders
  U.uStep.value = S.step;
  U.uLift.value.set(...S.lift.map((l) => Math.max(l, S.rise * 0.6)));
  U.uGlow.value.set(...S.glow);
  U.uDim.value = 0.8 * S.found;
  c.beacons.forEach((b, i) => {
    const g = S.glow[i];
    b.beam.material.opacity = g * (0.08 + night * 0.1) * (1 - S.found) * (1 - 0.85 * (1 - sstep(60, 260, cur.r)));
    b.ring.material.opacity = g * 0.9;
    b.beam.position.y = c.FIN[i].home.h;
  });
  c.promo.position.y = -S.sink * 58;
  c.promo.visible = S.sink < 0.999;
  c.crownMat.emissiveIntensity = 1.2 + Math.sin(time * 4) * 0.5;
  c.markMat.opacity = c.isJoined() ? 0 : (0.35 + 0.35 * Math.sin(time * 3)) * S.found;

  // moving things
  if (!REDUCED) { c.updateTraffic(dt); c.updateRiver(dt, time); c.waveFlag(time); }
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
    c.plane.position.set(c.SITES.airport.x + 14, lerp(70, 2, sstep(0, 0.8, pt)), lerp(c.SITES.airport.z + 240, c.SITES.airport.z - 30, pt));
    c.plane.rotation.set(-0.12 * (1 - sstep(0.7, 0.8, pt)), Math.PI, 0);
    c.plane.visible = pt < 0.9;
  }

  // camera
  const want = applyNav(cameraWant(y, dt), dt);
  mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 2.5);
  mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 2.5);
  if (!REDUCED) {
    want.az += Math.sin(time * 0.05) * 7 * S.hero + Math.sin(time * 0.04) * 10 * S.end + (MOBILE ? 0 : mouse.x * 4);
    want.el += MOBILE ? 0 : -mouse.y * 2;
  }
  const k = first || REDUCED ? 1 : 1 - Math.exp(-dt * (EX.fly ? 6 : 2.8));
  for (const key of POSE_KEYS) cur[key] += (want[key] - cur[key]) * k;
  first = false;
  const W = c.size.w, H = c.size.h, VH = innerHeight; // canvas size vs. the visible viewport
  c.camera.setViewOffset(W, H, cur.ox * W, cur.oy * VH, W, H);
  const e = cur.el * DEG, a = cur.az * DEG;
  tgt.set(cur.x, cur.y, cur.z);
  c.camera.position.set(cur.x + cur.r * Math.cos(e) * Math.sin(a), cur.y + cur.r * Math.sin(e), cur.z + cur.r * Math.cos(e) * Math.cos(a));
  c.camera.lookAt(tgt);
  c.camera.updateMatrixWorld(); // labels below are projected with this frame's camera, not last frame's (that lag made them wobble)
  const close = 1 - sstep(60, 400, cur.r);
  c.scene.fog.density = lerp(0.00105, 0.0024, close) * lerp(0.6, 1, night);

  // sun + shadow frustum follow the camera target
  const sd = tmp.copy(c.SUN_DAY).lerp(c.SUN_NIGHT, n).normalize();
  sd.y *= 1 - 0.85 * dusk; sd.normalize(); // low sun, long shadows at sunrise and sunset
  // the shadow box grows in coarse steps and its centre snaps to whole shadow-map texels,
  // so shadow edges stay put while the camera drifts instead of crawling
  const half = Math.ceil(clamp(cur.r * 0.8, 70, 440) / 40) * 40;
  const sc = c.sun.shadow.camera;
  if (sc.right !== half) { sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix(); }
  const texel = (2 * half) / c.sun.shadow.mapSize.x;
  LR.crossVectors(UP, sd).normalize(); LU.crossVectors(sd, LR);
  const la = tgt.dot(LR), lb = tgt.dot(LU);
  CEN.copy(tgt).addScaledVector(LR, Math.round(la / texel) * texel - la).addScaledVector(LU, Math.round(lb / texel) * texel - lb);
  c.sun.position.copy(CEN).addScaledVector(sd, 700);
  c.sun.target.position.copy(CEN);

  // labels: pinned by a stem to their landmark, never on text or on each other
  const exploring = !!EX.area;
  const lmOn = exploring ? 1 : Math.max(S.hero, S.end, S.tour) * (1 - S.areas);
  const near = exploring ? Math.max(170, EX.area.r * 0.9) : 170;
  placed.length = 0;
  for (const el of keepOut) {
    if (exploring && el.matches(".hero__inner, .hero__hint")) continue; // faded out while exploring
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < H && r.width) placed.push(r);
  }
  const maxShown = MOBILE ? 4 : 9;
  let shown = 0;
  // touring or exploring, the landmarks nearest the stop claim their space first; otherwise the list's priority order holds
  const focus = exploring || S.tour > Math.max(S.hero, S.end);
  const order = focus ? [...c.TAGS].sort((p, q) => (p.kind === "area") - (q.kind === "area") || Math.hypot(p.x - cur.x, p.z - cur.z) - Math.hypot(q.x - cur.x, q.z - cur.z)) : c.TAGS;
  order.forEach((t) => {
    let op = (t.kind === "area" ? (exploring ? 1 : S.areas) : lmOn) * (1 - S.found);
    // on the tour or exploring, name only what is near the stop, not landmarks on the horizon
    if ((exploring || (t.kind === "lm" && S.tour > S.hero && S.tour > S.end)) && Math.hypot(t.x - cur.x, t.z - cur.z) > (exploring && t.kind === "area" ? near * 0.45 : near)) op = 0; // exploring: landmarks first, only the nearest area names
    tmp.copy(t.v).project(c.camera);
    const sx = (tmp.x + 1) / 2 * W, sy = (1 - tmp.y) / 2 * H;
    const stem = t.kind === "lm" ? 14 : 0;
    const box = { left: sx - t.w / 2 - 6, right: sx + t.w / 2 + 6, top: sy - stem - t.h - 6, bottom: sy + 4 };
    // a label already showing gets some slack, so it doesn't flick on and off at an edge or beside a neighbour
    const k = t.op > 0 ? 10 : 0;
    if (tmp.z > 1 || box.left < 8 - k || box.right > W - 8 + k || box.top < 64 - k || sy > VH - 12 + k) op = 0;
    if (op > 0.01 && (shown >= maxShown || placed.some((r) => box.left + k < r.right && box.right - k > r.left && box.top + k < r.bottom && box.bottom - k > r.top))) op = 0;
    if (op > 0.01) { placed.push(box); shown++; }
    // keep following the landmark while visible or fading, at sub-pixel precision (whole pixels step visibly)
    if (op > 0.01 || t.op > 0) t.el.style.transform = `translate3d(${sx.toFixed(2)}px, ${(sy - stem).toFixed(2)}px, 0) translate(-50%, -100%)`;
    const q = Math.round(op * 20) / 20;
    if (q !== t.op) { t.el.style.opacity = q; t.op = q; }
  });

  // leader line from the lifted flat to its card
  if (S.match >= 0 && !MOBILE) {
    const h = c.FIN[S.match].home;
    tmp.set(h.x, h.h, h.z).project(c.camera);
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
  c.post.uniforms.uBand.value = lerp(0.13, 0.18, close);
  c.post.uniforms.uAmt.value = (MOBILE ? 3.2 : 4.6) * c.getPR() * lerp(1, 1.35, close) * (1 - 0.75 * S.found);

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
    // phones fire resize when the address bar slides; rebuilding buffers then stutters the scroll
    // the stage is 100lvh tall (CSS), so it keeps its size and only real resizes rebuild it
    on(window, "resize", () => {
      measure();
      if (canvas.clientWidth === city.size.w && canvas.clientHeight === city.size.h) return;
      city.resize(); city.measureTags();
    });
    on(window, "bs:claim", () => city.claim());
    requestAnimationFrame(() => $(".stage")?.classList.add("is-ready"));
    if (exBar) exBar.hidden = false; // the chips only make sense once the 3D city is running
  } else on(window, "resize", measure);
  raf = requestAnimationFrame(frame);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => !ac.signal.aborted && measure());
on(window, "load", measure);
init();

return function stopCity() {
  ac.abort();
  cancelAnimationFrame(raf);
  lenis?.destroy();
  $(".stage")?.classList.remove("is-ready");
  root.classList.toggle("is-exploring", false);
  const tagsEl = $("#tags"); if (tagsEl) tagsEl.innerHTML = "";
  if (!city) return;
  city.scene.traverse((o) => {
    o.geometry?.dispose();
    const m = o.material;
    (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => { Object.values(x).forEach((v) => v?.isTexture && v.dispose()); x.dispose(); });
  });
  city.rt.dispose();
  city.renderer.dispose();
};
}
