/* Chattogram for the city engine (lib/city/engine.js). Real places at about 40 map units per km, measured from
   GEC Circle (22.360 N, 91.820 E) at the origin; +x is east, +z is south. Heights are exaggerated like Dhaka's
   buildings, so hills read at the same scale as the blocks around them. The scroll story is Dhaka's, so this city is
   explore-only: it opens on an overview and has its own "Fly to" list. */
import { chittagongAreas } from "@/lib/content";

// the Bay of Bengal shore, north (Sitakunda) to south (Patenga Beach and the river mouth)
const COAST = [[-420, -680], [-380, -500], [-330, -310], [-280, -160], [-235, -45], [-205, 40], [-185, 133], [-170, 250], [-155, 380], [-145, 470], [-135, 552], [-110, 610], [-60, 650]];
// the Karnaphuli: in from Kaptai past Kalurghat, round Chaktai and Sadarghat, down past the port to the sea by the airport
const KARNAPHULI = [[430, -640], [340, -330], [290, -200], [271, -147], [246, -45], [217, 45], [152, 93], [90, 138], [41, 178], [-15, 212], [0, 250], [20, 310], [40, 380], [55, 450], [70, 520], [85, 600], [100, 690]];
// CDA Avenue and Airport Road: Muradpur, 2 No Gate, GEC, Gol Pahar, WASA, Lalkhan Bazar, Tiger Pass, Agrabad, Barik Building,
// Patenga. The Akhtaruzzaman Chowdhury flyover and the Lalkhan Bazar–Patenga expressway run over it as one elevated road.
const SPINE = [[59, -53], [23, -24], [7, 4], [12, 26], [16, 44], [12, 58], [-4, 98], [-39, 153], [-75, 205], [-80, 260], [-72, 330], [-62, 400], [-60, 430]];
// Arakan Road from Bahaddarhat to Shah Amanat Bridge; the Bahaddarhat flyover rises over its first stretch
const ARAKAN = [[109, -38], [128, -5], [140, 30], [152, 93], [175, 160], [200, 230]];
// the railway from Chattogram station west round Tiger Pass, up past Khulshi and Sholoshahar, Bayazid and Fatehabad to the
// university: the CU shuttle
const RAIL = [[44, 126], [20, 130], [-5, 127], [-30, 110], [-40, 80], [-42, 45], [-34, 15], [-22, -20], [-5, -50], [8, -90], [10, -170], [-40, -260], [-90, -360], [-118, -447]];

// hills, heights exaggerated like the buildings (the city's tallest, Batali, is about 85 m)
const HILLS = [
  { x: -16, z: 80, rx: 12, rz: 11, h: 20 }, // Batali Hill, above Tiger Pass
  { x: 12, z: 92, rx: 7, rz: 7, h: 9 }, // CRB
  { x: 66, z: 93, rx: 7, rz: 6, h: 7 }, // DC Hill, Nandankanan
  { x: 72, z: 104, rx: 9, rz: 8, h: 9 }, // Pori Hill (Fairy Hill), the Court Building on top
  { x: 78, z: 80, rx: 9, rz: 7, h: 8 }, // Mohsin College's hill, Chawkbazar
  { x: -68, z: 18, rx: 20, rz: 18, h: 14 }, // Khulshi
  { x: -108, z: -40, rx: 14, rz: 12, h: 18 }, { x: -100, z: -92, rx: 20, rz: 15, h: 22 }, { x: -70, z: -75, rx: 13, rz: 11, h: 15 }, // round Foy's Lake
  { x: -22, z: -108, rx: 9, rz: 8, h: 8 }, // the shrine of Bayazid Bostami
  { x: -30, z: -135, rx: 16, rz: 13, h: 16 }, { x: 45, z: -165, rx: 20, rz: 16, h: 18 }, // Oxygen, Bayazid
  { x: -95, z: -225, rx: 32, rz: 26, h: 22 }, { x: 20, z: -255, rx: 26, rz: 24, h: 22 }, // the cantonment
  { x: -30, z: -345, rx: 24, rz: 20, h: 26 }, { x: -175, z: -330, rx: 32, rz: 28, h: 28 }, { x: -150, z: -405, rx: 20, rz: 16, h: 22 }, // towards Hathazari
  { x: -205, z: -475, rx: 28, rz: 30, h: 30 }, { x: -75, z: -510, rx: 24, rz: 22, h: 26 }, { x: -140, z: -545, rx: 34, rz: 22, h: 30 }, { x: -60, z: -440, rx: 18, rz: 16, h: 20 }, // round the university
];

export const chittagong = {
  id: "chittagong",
  name: "Chattogram",
  story: false,
  areas: chittagongAreas,
  home: { x: 20, z: 90, r: 720, el: 40, az: 15 },

  map({ sstep, offsetLine, smoothPts, resample }) {
    const CITY_C = { x: 0, z: 150 };
    // an ellipse from Kattali and Oxygen down to Patenga, pulled in across the Karnaphuli so its far bank stays sparse
    const edgeAt = (a) => (1 / Math.hypot(Math.cos(a) / 320, Math.sin(a) / 420)) * (1 - 0.7 * Math.max(0, Math.cos(a - 0.52)) ** 2) + 14 * Math.sin(a * 3 + 0.5) + 9 * Math.sin(a * 7 + 1);

    const WATER = [
      { t: "line", w: 32, pts: KARNAPHULI }, // Karnaphuli
      { t: "line", w: 700, pts: offsetLine(COAST, 352) }, // Bay of Bengal, west of the shore
      { t: "rect", x: 150, z: 700, w: 1100, d: 120 }, // and south of the river mouth
      { t: "rect", x: 57, z: 103, w: 7, d: 7 }, // Laldighi
      { t: "line", w: 9, pts: [[-112, -70], [-100, -58], [-88, -64], [-82, -48]] }, // Foy's Lake
    ];
    const PARKS = [];

    const ROADS = [
      { w: 8, pts: SPINE }, // CDA Avenue → Airport Road (wide enough for the elevated road's piers in its median)
      { w: 6, pts: [[-39, 153], [-100, 165], [-160, 170]] }, // Agrabad Access Road to Halishahar
      { w: 6, pts: [[-4, 98], [30, 110], [46, 112], [57, 112], [70, 118], [78, 122]] }, // Station Road: Tiger Pass, the station, New Market, Kotwali
      { w: 6, pts: [[7, 4], [43, 4], [62, -22], [74, -36], [109, -38]] }, // O.R. Nizam Road: GEC, Prabartak, Panchlaish, Katalganj, Bahaddarhat
      { w: 6, pts: [[43, 4], [60, 30], [78, 47], [86, 36], [97, 13], [104, -12], [109, -38]] }, // Prabartak, Chawkbazar, Kapasgola, Badurtala, Bahaddarhat
      { w: 5, pts: [[78, 47], [68, 62], [56, 72], [49, 80], [53, 89], [50, 104], [57, 112]] }, // Chawkbazar, Jamal Khan, Cheragi Pahar, Laldighi
      { w: 8, pts: ARAKAN }, // Arakan Road over Shah Amanat Bridge (wide enough for the Bahaddarhat flyover's piers)
      { w: 6, pts: [[109, -38], [144, -58], [200, -95], [250, -130]] }, // Chandgaon and Kalurghat
      { w: 6, pts: [[59, -53], [30, -100], [8, -125], [-20, -180], [-60, -280], [-100, -380], [-126, -445]] }, // Bayazid, Oxygen, Hathazari Road to CU
      { w: 7, pts: [[-330, -640], [-290, -400], [-240, -200], [-150, -60], [-90, 40], [-50, 95], [-4, 98]] }, // Dhaka Trunk Road in from Sitakunda, past Sagorika
      { w: 5, pts: [[7, 4], [-30, -5], [-62, -10], [-88, -24]] }, // Zakir Hossain Road to Khulshi and Foy's Lake
      { w: 5, pts: [[-95, 600], [-122, 540], [-133, 470], [-140, 380]] }, // Patenga beach road
      { w: 5, pts: [[-75, 205], [-50, 218]] }, // to the port gate
    ];

    // an elevated road over a ground road: up from beside it at either end, then over its median
    const elevate = (pts, top, side) => {
      const e = resample(smoothPts(pts));
      e.ys = []; e.off = [];
      for (let k = 0; k <= e.L; k++) {
        const u = Math.min(k, e.L - k), o = side * 9 * (1 - sstep(30, 55, u));
        e.ys.push(top * sstep(5, 65, u)); e.off.push(Math.abs(o));
        e.xs[k] += Math.cos(e.hs[k]) * o; e.zs[k] -= Math.sin(e.hs[k]) * o;
      }
      return e;
    };
    const EXPRESS = elevate(SPINE, 10, 1); // Akhtaruzzaman Chowdhury flyover + Lalkhan Bazar–Patenga expressway
    const BFLY = elevate(ARAKAN.slice(0, 3), 7, -1); // Bahaddarhat flyover
    const ramps = (e) => { const runs = [[], []]; e.off.forEach((o, k) => { if (o > 0.5 && k % 3 === 0) runs[k < e.L / 2 ? 0 : 1].push([e.xs[k], e.zs[k]]); }); return runs.filter((r) => r.length > 1).map((pts) => ({ t: "line", w: 12, pts })); };

    const SITES = {
      port: { x: -30, z: 262 }, airport: { x: -29, z: 494 }, tunnel: { x: -38, z: 412 },
      // GEC and Gol Pahar
      sanmar: { x: -3, z: -12 }, peninsula: { x: -6, z: 12 }, auw: { x: -4, z: 32 }, shilpakala: { x: 30, z: 24 }, cemetery: { x: 26, z: 12 },
      // Kazir Dewri, Lalkhan Bazar, Jamal Khan, Chawkbazar
      stadium: { x: 29, z: 71 }, radisson: { x: -2, z: 52 }, collegiate: { x: 47, z: 62 }, khastagir: { x: 41, z: 88 }, govtHigh: { x: 60, z: 80 },
      cheragi: { x: 57, z: 89 }, ctgCollege: { x: 60, z: 50 }, parade: { x: 82, z: 62 }, keari: { x: 95, z: 52 }, mohsinCollege: { x: 78, z: 80 }, mohsinSchool: { x: 93, z: 78 },
      cmc: { x: 68, z: 8 },
      // Tiger Pass, Nandankanan, Kotwali
      station: { x: 46, z: 126 }, court: { x: 72, z: 104 }, andarkilla: { x: 86, z: 110 }, batali: { x: -16, z: 80 }, dcHill: { x: 66, z: 93 }, crb: { x: 12, z: 92 },
      wtc: { x: -22, z: 160 },
      // Bahaddarhat, Chandgaon, Kalurghat
      swadhinata: { x: 125, z: -68 }, kalurghat: { x: 271, z: -147 },
      // the hills, the river, the coast
      shrine: { x: -22, z: -108 }, foys: { x: -78, z: -42 }, cu: { x: -140, z: -472 }, shahAmanat: { x: 152, z: 93 }, sagorika: { x: -197, z: -84 },
      // Premier University's campuses
      puGec: { x: 30, z: -9 }, puWasa: { x: 30, z: 42 }, puPrabartak: { x: 44, z: -22 }, puLaw: { x: 88, z: 94 },
    };
    const KEEP = [
      { t: "rect", x: -30, z: 262, w: 30, d: 75 }, // Chittagong Port: quay, cranes and container yard on the Karnaphuli
      { t: "rect", x: -29, z: 494, w: 42, d: 120 }, // Shah Amanat International Airport
      { t: "rect", x: -38, z: 412, w: 14, d: 10 }, // Karnaphuli Tunnel, Patenga portal
      { t: "rect", x: -3, z: -12, w: 14, d: 10 }, // Sanmar Ocean City, GEC
      { t: "rect", x: -6, z: 12, w: 8, d: 8 }, // The Peninsula Chittagong, GEC
      { t: "rect", x: -4, z: 32, w: 14, d: 12 }, // Asian University for Women, Gol Pahar
      { t: "rect", x: 30, z: 24, w: 12, d: 8 }, // Shilpakala Academy
      { t: "rect", x: 26, z: 12, w: 14, d: 10 }, // Chittagong War Cemetery
      { t: "rect", x: 29, z: 71, w: 24, d: 20 }, // M A Aziz Stadium, Kazir Dewri
      { t: "rect", x: -2, z: 52, w: 10, d: 10 }, // Radisson Blu Chattogram Bay View
      { t: "rect", x: 47, z: 62, w: 10, d: 8 }, // Chittagong Collegiate School
      { t: "rect", x: 41, z: 88, w: 8, d: 7 }, // Dr Khastagir Government Girls' School
      { t: "rect", x: 60, z: 80, w: 10, d: 8 }, // Chittagong Government High School
      { t: "rect", x: 60, z: 50, w: 16, d: 10 }, // Chittagong College
      { t: "rect", x: 82, z: 62, w: 14, d: 10 }, // the Parade Ground
      { t: "rect", x: 95, z: 52, w: 8, d: 10 }, // Keari Ilysium, Chawkbazar
      { t: "rect", x: 93, z: 78, w: 10, d: 8 }, // Government Hazi Muhammad Mohsin High School
      { t: "rect", x: 68, z: 8, w: 16, d: 10 }, // Chittagong Medical College
      { t: "rect", x: 46, z: 126, w: 18, d: 8 }, // Chattogram railway station
      { t: "rect", x: 86, z: 110, w: 12, d: 9 }, // Andarkilla Shahi Jame Mosque
      { t: "rect", x: -22, z: 160, w: 12, d: 12 }, // World Trade Center, Agrabad
      { t: "circle", x: 125, z: -68, r: 10 }, // Swadhinata Complex, Bahaddarhat
      { t: "rect", x: -197, z: -84, w: 28, d: 24 }, // Zahur Ahmed Chowdhury Stadium, Sagorika
      { t: "circle", x: -78, z: -42, r: 7 }, // Foy's Lake amusement park
      { t: "rect", x: -140, z: -472, w: 50, d: 40 }, // University of Chittagong
      { t: "rect", x: 30, z: -9, w: 14, d: 11 }, // Premier University, GEC campus (541 O.R. Nizam Road): Arts
      { t: "rect", x: 30, z: 42, w: 16, d: 12 }, // Premier University, WASA campus (Dampara): Business
      { t: "rect", x: 44, z: -22, w: 12, d: 12 }, // Premier University, Prabartak (1/A O.R. Nizam Road): Engineering
      { t: "rect", x: 88, z: 94, w: 10, d: 12 }, // Premier University, Hazari Lane (Kotwali): Law
    ];
    const CLEAR = [...ramps(EXPRESS), ...ramps(BFLY), { t: "line", w: 5, pts: RAIL }]; // ramps and the railway's own strip

    const DISTRICTS = [
      { id: "nasirabad", name: "Nasirabad", bn: "নাসিরাবাদ", x: -10, z: -25, r: 40, fl: [6, 12], price: 1.8, pal: "posh" },
      { id: "khulshi", name: "Khulshi", bn: "খুলশী", x: -50, z: 35, r: 40, fl: [5, 10], price: 2, pal: "posh" },
      { id: "mehedibag", name: "Mehedibag", bn: "মেহেদীবাগ", x: 25, z: 20, r: 25, fl: [6, 12], price: 1.6, pal: "mid" },
      { id: "panchlaish", name: "Panchlaish", bn: "পাঁচলাইশ", x: 62, z: -22, r: 30, fl: [6, 12], price: 1.6, pal: "mid" },
      { id: "katalganj", name: "Katalganj", bn: "কাতালগঞ্জ", x: 80, z: -40, r: 22, fl: [5, 10], price: 1.2, pal: "mid" },
      { id: "chawkbazar", name: "Chawkbazar", bn: "চকবাজার", x: 78, z: 47, r: 30, fl: [5, 10], price: 1.1, pal: "mid" },
      { id: "jamalkhan", name: "Jamal Khan", bn: "জামালখান", x: 50, z: 80, r: 22, fl: [5, 10], price: 1.3, pal: "mid" },
      { id: "kazirdewri", name: "Kazir Dewri", bn: "কাজীর দেউড়ি", x: 25, z: 72, r: 22, fl: [5, 10], price: 1.3, pal: "mid" },
      { id: "lalkhan", name: "Lalkhan Bazar", bn: "লালখান বাজার", x: 5, z: 58, r: 25, fl: [5, 10], price: 1.2, pal: "mid" },
      { id: "nandankanan", name: "Nandankanan", bn: "নন্দনকানন", x: 62, z: 95, r: 20, fl: [4, 8], price: 1, pal: "old" },
      { id: "kotwali", name: "Kotwali", bn: "কোতোয়ালী", x: 70, z: 118, r: 30, fl: [3, 7], price: 0.9, pal: "old" },
      { id: "firingi", name: "Firingi Bazar", bn: "ফিরিঙ্গী বাজার", x: 60, z: 150, r: 25, fl: [3, 6], price: 0.8, pal: "old" },
      { id: "chaktai", name: "Chaktai", bn: "চাক্তাই", x: 110, z: 95, r: 30, fl: [3, 6], price: 0.7, pal: "old" },
      { id: "badurtala", name: "Badurtala", bn: "বাদুরতলা", x: 98, z: 12, r: 22, fl: [4, 9], price: 0.9, pal: "mid" },
      { id: "bahaddarhat", name: "Bahaddarhat", bn: "বহদ্দারহাট", x: 110, z: -35, r: 30, fl: [5, 10], price: 1, pal: "mid" },
      { id: "chandgaon", name: "Chandgaon", bn: "চান্দগাঁও", x: 150, z: -62, r: 35, fl: [5, 9], price: 0.9, pal: "mid" },
      { id: "kalurghat", name: "Kalurghat", bn: "কালুরঘাট", x: 225, z: -120, r: 35, fl: [3, 7], price: 0.7, pal: "mid" },
      { id: "bakalia", name: "Bakalia", bn: "বাকলিয়া", x: 150, z: 40, r: 40, fl: [4, 9], price: 0.8, pal: "mid" },
      { id: "muradpur", name: "Muradpur", bn: "মুরাদপুর", x: 59, z: -53, r: 22, fl: [5, 10], price: 1.1, pal: "mid" },
      { id: "sholoshahar", name: "Sholoshahar", bn: "ষোলশহর", x: 8, z: -55, r: 25, fl: [5, 9], price: 1, pal: "mid" },
      { id: "oxygen", name: "Oxygen", bn: "অক্সিজেন", x: 5, z: -135, r: 45, fl: [4, 8], price: 0.8, pal: "mid" },
      { id: "agrabad", name: "Agrabad", bn: "আগ্রাবাদ", x: -39, z: 153, r: 45, fl: [8, 20], price: 1.9, pal: "cbd" },
      { id: "halishahar", name: "Halishahar", bn: "হালিশহর", x: -120, z: 175, r: 50, fl: [5, 9], price: 1, pal: "mid" },
      { id: "pahartali", name: "Pahartali", bn: "পাহাড়তলী", x: -110, z: 60, r: 45, fl: [4, 8], price: 0.8, pal: "mid" },
      { id: "kattali", name: "Kattali & Sagorika", bn: "কাট্টলী", x: -175, z: -50, r: 45, fl: [4, 8], price: 0.8, pal: "mid" },
      { id: "doublemooring", name: "Double Mooring", bn: "ডবলমুরিং", x: -60, z: 240, r: 40, fl: [4, 8], price: 0.9, pal: "mid" },
      { id: "patenga", name: "Patenga", bn: "পতেঙ্গা", x: -90, z: 420, r: 60, fl: [3, 7], price: 0.8, pal: "mid" },
    ];

    const pierOk = (e) => (k) => e.off[k] < 0.4 || e.off[k] > 8.6; // in the road's median, or beside it on the ramps
    return {
      CITY_C, edgeAt, WATER, PARKS, HILLS, METRO: null, ROADS, SITES, KEEP, CLEAR, DISTRICTS, FIN: [],
      RIVER: KARNAPHULI, RIVER_LANES: [-10, 10], NOUKA_LANE: 13,
      ELEVATED: [
        { path: EXPRESS, w: 9, kind: "express", pierOk: pierOk(EXPRESS) },
        { path: BFLY, w: 8, kind: "express", pierOk: pierOk(BFLY) },
      ],
      COAST, RAIL, RAIL_PATH: resample(smoothPts(RAIL)),
    };
  },

  paint(gc, layer, { SITES, COAST, RAIL }, { shapePath, offsetLine }) {
    if (layer === "land") {
      const A = SITES.airport; // runway east of the terminal, along the peninsula
      gc.fillStyle = "#8fa265"; gc.fillRect(A.x - 21, A.z - 60, 42, 120);
      gc.fillStyle = "#86847e"; gc.fillRect(A.x - 20, A.z - 28, 24, 56);
      gc.fillStyle = "#55524e"; gc.fillRect(A.x + 6, A.z - 60, 11, 120);
      gc.fillStyle = "rgba(255,255,255,.6)"; for (let z = A.z - 56; z < A.z + 56; z += 8) gc.fillRect(A.x + 11, z, 0.8, 4);
      const P = SITES.port; // quay apron and container yard
      gc.fillStyle = "#7d7b76"; gc.fillRect(P.x - 15, P.z - 37.5, 30, 75);
      gc.fillStyle = "#9a9790"; gc.fillRect(P.x - 13, P.z - 34, 18, 68);
      gc.fillStyle = "#7c9b5a"; gc.fillRect(SITES.cemetery.x - 8, SITES.cemetery.z - 6, 16, 12); // the cemetery's lawns
      gc.fillStyle = "#7c9b5a"; gc.fillRect(SITES.cu.x - 25, SITES.cu.z - 20, 50, 40); // the university's green
    } else if (layer === "top") {
      // Patenga and the Halishahar shore: a band of sand along the bay
      gc.strokeStyle = "#e2d3aa"; shapePath(gc, { t: "line", w: 12, pts: offsetLine(COAST, -6) });
      // the railway: ballast, then sleepers
      gc.strokeStyle = "#8a7e70"; shapePath(gc, { t: "line", w: 3, pts: RAIL });
      gc.setLineDash([0.3, 0.9]); gc.strokeStyle = "#4a4038"; shapePath(gc, { t: "line", w: 2.2, pts: RAIL }); gc.setLineDash([]);
    }
  },

  landmarks({ THREE, M, mat, add, box, lm, scene, flood, stadium }, { SITES, heightAt, RAIL_PATH, COAST }) {
    const at = (x, z, parent = lm, ry = 0) => { const g = new THREE.Group(); g.position.set(x, heightAt(x, z), z); g.rotation.y = ry; parent.add(g); return g; };
    const brickRed = M(0xa64b34, { roughness: 0.9 }), cream = M(0xece2cc), terracotta = M(0xb4583d, { roughness: 0.85 });
    const cityGlass = []; // glass that glows warm after dark
    const lampGlow = new THREE.MeshBasicMaterial({ color: 0x806040, toneMapped: false });
    flood.push(brickRed, cream);

    // ----- the port: ship-to-shore gantry cranes along the quay, container stacks behind, ships alongside -----
    {
      const P = SITES.port, g = at(P.x, P.z);
      const red = M(0xc4372d, { roughness: 0.6 }), steel = M(0xd9d9d4, { roughness: 0.6 });
      for (let i = 0; i < 4; i++) { // the cranes, booms out over the river (east)
        const c = new THREE.Group(); c.position.set(9, 0, -27 + i * 18); g.add(c);
        [[-3, -4], [3, -4], [-3, 4], [3, 4]].forEach(([x, z]) => add(box(0.6, 15, 0.6), red, x, 0, z, c));
        add(box(7, 1, 9), red, 0, 15, 0, c);
        add(box(30, 0.9, 1.4), steel, 9, 16, 0, c); // boom
        add(box(2.4, 1.6, 2), steel, 4, 14, 0, c); // trolley cab
      }
      const COLORS = [0xb33a2f, 0x2f6fb0, 0xe0a83c, 0x3d8a5a, 0xd9d6cf, 0x7b4a8e, 0xc96b2c];
      const n = 26 * 5 * 3, stack = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.2, 1.15), M(0xffffff, { roughness: 0.7 }), n);
      const d = new THREE.Object3D(); let k = 0, h = 7;
      for (let row = 0; row < 26; row++) for (let col = 0; col < 5; col++) {
        h = (h * 9301 + 49297) % 233280; const levels = 1 + (h % 3);
        for (let lv = 0; lv < 3; lv++) {
          if (lv < levels) d.position.set(-11 + col * 3, 0.6 + lv * 1.2, -32 + row * 2.5); else d.position.set(0, -50, 0);
          d.updateMatrix(); stack.setMatrixAt(k, d.matrix); stack.setColorAt(k, new THREE.Color(COLORS[(row * 7 + col * 3 + lv) % COLORS.length])); k++;
        }
      }
      stack.castShadow = stack.receiveShadow = true; g.add(stack);
      const ship = (x, z, hull) => {
        const s = new THREE.Group(); s.position.set(x, -0.6, z); g.add(s);
        add(box(6, 2.4, 40), M(hull), 0, 0, 0, s);
        add(box(5, 4, 5), mat.white, 0, 2.4, 15, s);
        for (let i = 0; i < 6; i++) add(box(5, 1.6, 4), M(COLORS[i % COLORS.length]), 0, 2.4, -15 + i * 4.6, s);
      };
      ship(22, -10, 0x2b3440); ship(22, 32, 0x7a2b25);
    }
    [[-300, 300, 0.3], [-380, 420, -0.2], [-260, 480, 1.1], [-420, 200, 0.6]].forEach(([x, z, ry]) => { // ships at anchor in the bay
      const s = new THREE.Group(); s.position.set(x, -0.6, z); s.rotation.y = ry; scene.add(s);
      add(box(7, 3, 46), M(0x37414d), 0, 0, 0, s);
      add(box(6, 5, 6), mat.white, 0, 3, 17, s);
    });

    // ----- Shah Amanat International Airport, and the Karnaphuli Tunnel's Patenga portal -----
    {
      const A = SITES.airport, tx = A.x - 10;
      add(box(14, 4, 46), mat.white, tx, 0, A.z);
      add(box(0.25, 3.2, 44), mat.glass, tx - 7.1, 0.4, A.z);
      const vault = new THREE.CylinderGeometry(7, 7, 15, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.3, 1);
      add(vault, mat.white, tx, 4, A.z - 12); add(vault, mat.white, tx, 4, A.z + 4);
      add(new THREE.CylinderGeometry(0.8, 1.2, 12, 8).translate(0, 6, 0), mat.white, A.x - 2, 0, A.z + 42);
      add(box(3.4, 2.4, 3.4), mat.glass, A.x - 2, 12, A.z + 42);
      const T = SITES.tunnel, g = at(T.x, T.z); // the portal faces the river (east): a concrete hood over two bores
      add(box(12, 0.4, 9), mat.concrete, 0, 0, 0, g);
      const hood = new THREE.Shape(); hood.moveTo(-6, 0); hood.lineTo(6, 0); hood.lineTo(6, 6); hood.lineTo(-6, 6); hood.closePath();
      [-2.7, 2.7].forEach((x) => { const p = new THREE.Path(); p.moveTo(x - 2.2, 0); p.lineTo(x - 2.2, 2.6); p.absarc(x, 2.6, 2.2, Math.PI, 0, true); p.lineTo(x + 2.2, 0); p.closePath(); hood.holes.push(p); });
      add(new THREE.ExtrudeGeometry(hood, { depth: 3, bevelEnabled: false, curveSegments: 16 }).rotateY(Math.PI / 2).translate(3, 0.4, 0), mat.concrete, 0, 0, 0, g);
      [-2.7, 2.7].forEach((z) => add(box(0.2, 4.6, 4.2), mat.dark, 3.1, 0.4, z, g));
    }
    const plane = new THREE.Group(); // on approach from the bay
    add(box(1.1, 1.1, 8), mat.white, 0, -0.55, 0, plane);
    add(box(9, 0.25, 1.8), mat.white, 0, 0, 0.5, plane);
    add(box(3.4, 0.2, 1), mat.white, 0, 0, -3.3, plane);
    add(box(0.2, 1.8, 1.2), mat.red, 0, 0.3, -3.4, plane);
    scene.add(plane);

    // ----- the old city: railway station, the Court Building on Pori Hill, Andarkilla mosque -----
    { // Chattogram railway station: a long white hall under a red-tiled roof, the platforms behind
      const S = SITES.station, g = at(S.x, S.z);
      add(box(18, 4.4, 7), mat.white, 0, 0, 0, g);
      add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(19, 2, 8).translate(0, 1, 0), terracotta, 0, 4.4, 0, g);
      add(box(5, 6, 7.4), cream, 0, 0, 0, g); // the entrance block
      add(box(16, 0.3, 3), mat.concrete, 0, 3.2, -5, g); // platform canopy
    }
    { // the Court Building on Pori Hill: a long red colonial range with arcaded verandas and a central pediment
      const C = SITES.court, g = at(C.x, C.z);
      add(box(16, 5.2, 6), brickRed, 0, -0.4, 0, g);
      for (let i = 0; i < 11; i++) add(box(0.5, 4.2, 0.5), cream, -7.5 + i * 1.5, -0.4, 3.2, g); // arcade piers
      add(box(16.6, 0.5, 6.8), cream, 0, 4.8, 0, g);
      add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(17, 1.6, 7).translate(0, 0.8, 0), brickRed, 0, 5.3, 0, g);
      add(box(4, 6.6, 6.6), brickRed, 0, -0.4, 0, g); // the centre bay, a storey taller
    }
    { // Andarkilla Shahi Jame Mosque: a white Mughal prayer hall on a raised plinth, three domes, corner turrets
      const A = SITES.andarkilla, g = at(A.x, A.z);
      add(box(12, 1.6, 9), cream, 0, 0, 0, g);
      add(box(9, 4, 5), mat.white, 0, 1.6, -0.6, g);
      [[-3, 1.4], [0, 1.9], [3, 1.4]].forEach(([x, r]) => {
        add(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.6, 16).translate(0, 0.3, 0), mat.white, x, 5.6, -0.6, g);
        add(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1), mat.white, x, 6.2, -0.6, g);
      });
      [[-4.5, -3.1], [4.5, -3.1], [-4.5, 1.9], [4.5, 1.9]].forEach(([x, z]) => add(new THREE.CylinderGeometry(0.35, 0.4, 6.4, 8).translate(0, 3.2, 0), mat.white, x, 1.6, z, g));
    }

    // ----- GEC and around: M A Aziz Stadium, the War Cemetery, the Medical College -----
    stadium(SITES.stadium.x, SITES.stadium.z, 11, 9, 0); // M A Aziz Stadium, Kazir Dewri
    stadium(SITES.sagorika.x, SITES.sagorika.z, 12, 10, 0.2); // Zahur Ahmed Chowdhury Stadium, Sagorika
    { // Chittagong War Cemetery: rows of white headstones on clipped lawns, the Cross of Sacrifice at the head
      const W = SITES.cemetery, g = at(W.x, W.z);
      const stones = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.7, 0.15).translate(0, 0.35, 0), mat.white, 7 * 9);
      const d = new THREE.Object3D(); let k = 0;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) { d.position.set(-6 + c * 1.5, 0, -3 + r * 1.2); d.updateMatrix(); stones.setMatrixAt(k++, d.matrix); }
      g.add(stones);
      add(box(0.4, 3.4, 0.4), mat.white, 0, 0, -5, g); add(box(1.8, 0.4, 0.4), mat.white, 0, 2.3, -5, g);
    }
    { // Chittagong Medical College: the red-brick college range around its front lawn
      const C = SITES.cmc, g = at(C.x, C.z);
      add(box(14, 7, 4), brickRed, 0, 0, -2.5, g);
      [-5.5, 5.5].forEach((x) => add(box(3, 7, 8), brickRed, x, 0, 1, g));
      add(box(14.4, 0.5, 4.4), cream, 0, 7, -2.5, g);
    }
    { // World Trade Center, Agrabad: the blue-glass tower over the commercial district
      const T = SITES.wtc, g = at(T.x, T.z);
      add(box(10, 6, 10), mat.white, 0, 0, 0, g);
      add(box(7.5, 40, 7.5), mat.glass, 0, 6, 0, g);
      add(box(8, 1.2, 8), mat.white, 0, 46, 0, g);
    }


    // ----- GEC and Gol Pahar -----
    const glassG = M(0x3d5f78, { metalness: 0.5, roughness: 0.22, emissive: 0xffe2b0, emissiveIntensity: 0 }); cityGlass.push(glassG);
    { // Sanmar Ocean City: the big glass-fronted shopping mall at GEC
      const S = SITES.sanmar, g = at(S.x, S.z);
      add(box(13, 8, 9), mat.white, 0, 0, 0, g);
      add(new THREE.CylinderGeometry(6, 6, 7, 32, 1, false, Math.PI / 2, Math.PI).translate(0, 3.5, 0), glassG, 0, 0.6, 1.5, g); // curved glass front towards CDA Avenue
      add(box(5, 10, 5), glassG, -3, 8, -1.5, g);
    }
    { // The Peninsula Chittagong: the hotel tower at GEC
      const S = SITES.peninsula, g = at(S.x, S.z);
      add(box(7, 4, 7), mat.white, 0, 0, 0, g);
      add(box(5.5, 18, 5.5), M(0xd8cdb8), 0, 4, 0, g);
      for (let f = 1; f < 9; f++) add(box(5.6, 0.7, 5.6), glassG, 0, 4 + f * 2 - 1.2, 0, g);
      add(box(6, 1, 6), mat.white, 0, 22, 0, g);
    }
    { // Asian University for Women, Gol Pahar: low cream and red-brick blocks round a lawn
      const S = SITES.auw, g = at(S.x, S.z);
      add(box(12, 0.2, 10), mat.lawn, 0, 0, 0, g);
      add(box(12, 5, 3), cream, 0, 0, -3.5, g); add(box(3, 5, 7), brickRed, -4.5, 0, 1.5, g); add(box(3, 4, 7), brickRed, 4.5, 0, 1.5, g);
    }
    { // Zila Shilpakala Academy: the arts centre, its auditorium under a sloping roof
      const S = SITES.shilpakala, g = at(S.x, S.z);
      add(box(10, 5, 6), brickRed, 0, 0, 0, g);
      const r = add(box(10.4, 0.6, 6.4), mat.concrete, 0, 5, 0, g); r.rotation.x = 0.18;
    }

    // ----- Kazir Dewri, Lalkhan Bazar, Jamal Khan, Chawkbazar -----
    { // Radisson Blu Chattogram Bay View: the white hotel tower over Lalkhan Bazar
      const S = SITES.radisson, g = at(S.x, S.z);
      add(box(9, 4, 9), mat.white, 0, 0, 0, g);
      add(box(7, 22, 5), mat.white, 0, 4, 0, g);
      for (let f = 0; f < 10; f++) add(box(7.1, 1, 5.1), glassG, 0, 5 + f * 2, 0, g);
    }
    const school = (S, w, d, wall, h = 6, ry = 0) => { // a school: a long block with a veranda along its front and a forecourt
      const g = at(S.x, S.z, lm, ry);
      add(box(w, h, d * 0.45), wall, 0, 0, -d * 0.2, g);
      for (let i = 0; i < Math.floor(w / 1.6); i++) add(box(0.3, h - 0.4, 0.3), mat.white, -w / 2 + 0.8 + i * 1.6, 0, -d * 0.45 + 0.2, g); // veranda piers
      add(box(w + 0.3, 0.4, d * 0.55), mat.white, 0, h, -d * 0.2, g);
      add(box(w * 0.8, 0.1, d * 0.45), M(0xb9a98c), 0, 0, d * 0.25, g); // the forecourt
      return g;
    };
    school(SITES.collegiate, 10, 8, brickRed, 6); // Chittagong Collegiate School
    school(SITES.khastagir, 8, 7, M(0xd9b58a), 6); // Dr Khastagir Government Girls' School
    school(SITES.govtHigh, 10, 8, brickRed, 5); // Chittagong Government High School
    school(SITES.mohsinSchool, 10, 8, cream, 6); // Government Hazi Muhammad Mohsin High School
    { // Chittagong College: the old red-brick college front
      const S = SITES.ctgCollege, g = at(S.x, S.z);
      add(box(16, 6, 4), brickRed, 0, 0, -1, g);
      for (let i = 0; i < 10; i++) add(box(0.4, 5, 0.4), cream, -7 + i * 1.55, 0, -3.2, g);
      add(box(4, 8, 4.4), brickRed, 0, 0, -1, g);
      add(box(16.4, 0.5, 4.4), cream, 0, 6, -1, g);
      add(box(14, 0.1, 4), M(0xb9a98c), 0, 0, 3, g);
    }
    { // the Parade Ground: the open field beside the college, goalposts at either end
      const S = SITES.parade, g = at(S.x, S.z);
      add(box(14, 0.12, 10), M(0x7fa356, { roughness: 1 }), 0, 0, 0, g);
      [-6, 6].forEach((x) => { add(box(0.15, 1.4, 0.15), mat.white, x, 0, -1.2, g); add(box(0.15, 1.4, 0.15), mat.white, x, 0, 1.2, g); add(box(0.15, 0.15, 2.5), mat.white, x, 1.4, 0, g); });
    }
    { // Keari Ilysium: the shopping mall beside the Parade Ground
      const S = SITES.keari, g = at(S.x, S.z);
      add(box(8, 3, 10), mat.white, 0, 0, 0, g);
      add(box(7, 10, 8), M(0xcfc3ad), 0, 3, 0, g);
      for (let f = 0; f < 4; f++) add(box(7.1, 1.2, 8.1), glassG, 0, 4 + f * 2.4, 0, g);
    }
    { // Government Hazi Muhammad Mohsin College on its hill: the old cream colonial range on the top
      const S = SITES.mohsinCollege, g = at(S.x, S.z);
      add(box(12, 4.5, 4), cream, 0, -0.5, 0, g);
      for (let i = 0; i < 9; i++) add(box(0.35, 4, 0.35), mat.white, -5.6 + i * 1.4, -0.5, -2.2, g);
      add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(12.6, 1.4, 4.6).translate(0, 0.7, 0), terracotta, 0, 4, 0, g);
    }
    { // Cheragi Pahar: the lamp on its little mound at the Jamal Khan crossing
      const S = SITES.cheragi, g = at(S.x, S.z);
      add(new THREE.CylinderGeometry(2.2, 2.8, 1, 16).translate(0, 0.5, 0), M(0x7a9b55), 0, 0, 0, g);
      add(new THREE.CylinderGeometry(0.3, 0.45, 4, 10).translate(0, 2, 0), mat.white, 0, 1, 0, g);
      add(new THREE.SphereGeometry(0.6, 12, 8), lampGlow, 0, 5.4, 0, g); // the cheragh (lamp)
    }
    { // DC Hill: the open-air stage on the hilltop where Pohela Boishakh is celebrated
      const S = SITES.dcHill, g = at(S.x, S.z);
      add(box(5, 0.6, 3), mat.white, 0, -0.3, 0, g); add(box(5, 2.4, 0.3), mat.white, 0, 0.3, 1.4, g);
    }

    // ----- Bahaddarhat: the Swadhinata Complex; Kalurghat's old iron bridge -----
    { // Swadhinata Complex: miniatures of the national monuments round a lawn, and the observation tower
      const S = SITES.swadhinata, g = at(S.x, S.z);
      add(new THREE.CylinderGeometry(9.5, 9.5, 0.2, 40), mat.lawn, 0, 0.1, 0, g);
      [-1, 1].forEach((sd) => add(box(0.3, 2.4, 0.3), mat.white, sd * 1, 0, -5, g)); add(box(2.3, 0.3, 0.3), mat.white, 0, 2.4, -5, g); // Shaheed Minar
      add(new THREE.CircleGeometry(0.6, 16), mat.red, 0, 1.5, -5.2, g).rotation.y = Math.PI;
      add(new THREE.ConeGeometry(1.2, 3.5, 3).translate(0, 1.75, 0), mat.concrete, -5, 0, 1, g); // Smriti Soudho
      add(new THREE.CylinderGeometry(1.4, 1.4, 1.6, 8).translate(0, 0.8, 0), mat.concrete, 4.5, 0, 2, g); // Sangsad Bhaban
      add(box(2.4, 1, 1.2), M(0xd9909d), 0, 0, 5, g); add(new THREE.SphereGeometry(0.45, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0xc4707f), 0, 1, 5, g); // Ahsan Manzil
      add(new THREE.CylinderGeometry(0.6, 0.9, 16, 10).translate(0, 8, 0), mat.white, 6, 0, -4, g); // the tower
      add(new THREE.CylinderGeometry(2, 1.6, 2, 16).translate(0, 1, 0), glassG, 6, 16, -4, g);
    }
    { // the Kalurghat bridge: the old iron truss over the Karnaphuli
      const S = SITES.kalurghat, g = at(S.x, S.z, lm, 0.25);
      const iron = M(0x5d6268, { metalness: 0.4, roughness: 0.6 });
      add(box(44, 0.6, 4.2), iron, 0, 1.2, 0, g);
      [-1.9, 1.9].forEach((z) => {
        add(box(44, 0.3, 0.3), iron, 0, 4.6, z, g);
        for (let i = 0; i < 11; i++) {
          const x = -22 + i * 4.4; add(box(0.25, 3.4, 0.25), iron, x, 1.5, z, g);
          const d = add(new THREE.BoxGeometry(0.2, 5.4, 0.2).translate(0, 2.7, 0), iron, x, 1.5, z, g); d.rotation.z = -0.9;
        }
      });
    }

    // ----- the hills: Bayazid Bostami's shrine, Foy's Lake -----
    { // the shrine on its hill, white with a green-domed tomb, the turtle pond below
      const B = SITES.shrine, g = at(B.x, B.z);
      add(box(7, 3, 5), mat.white, 0, -0.3, 0, g);
      add(new THREE.SphereGeometry(1.8, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0x3f8f6a), 0, 2.7, 0, g);
      add(new THREE.CylinderGeometry(0.3, 0.35, 6, 8).translate(0, 3, 0), mat.white, 3, -0.3, -2, g);
    }
    let wheel = null;
    { // Foy's Lake amusement park: the Ferris wheel above the water
      const F = SITES.foys, g = at(F.x, F.z);
      [-1, 1].forEach((sd) => { const leg = add(box(0.4, 9, 0.4), mat.white, 0, 0, sd * 1.4, g); leg.rotation.x = sd * 0.15; });
      wheel = new THREE.Group(); wheel.position.set(0, 9, 0); g.add(wheel);
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(6, 0.18, 6, 40).rotateY(Math.PI / 2), mat.white));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.1, 6, 0.1).translate(0, 3, 0), mat.white); spoke.rotation.x = a; wheel.add(spoke);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), M([0xe63946, 0xf4a261, 0x2a9d8f, 0xe9c46a][i % 4])); cab.position.set(0, Math.cos(a) * 6, Math.sin(a) * 6); wheel.add(cab);
      }
    }

    // ----- Shah Amanat Bridge: an extradosed span over the Karnaphuli, low pylons and fans of cables -----
    {
      const B = SITES.shahAmanat, g = at(B.x, B.z, lm, 0.28); // along Arakan Road
      [-11, 11].forEach((z) => [-4.2, 4.2].forEach((x) => {
        add(box(0.9, 9, 0.9), mat.white, x, 0, z, g);
        for (let k = 1; k <= 4; k++) [-1, 1].forEach((sd) => {
          const len = Math.hypot(k * 2.4, 7), c = add(new THREE.CylinderGeometry(0.05, 0.05, len, 4), mat.white, x, 2 + 3.5, z + sd * k * 1.2, g);
          c.rotation.x = sd * Math.atan2(k * 2.4, 7);
        });
      }));
    }

    // ----- Patenga Beach: tetrapods along the water's edge, umbrellas on the sand -----
    {
      const edge = [];
      for (let i = 6; i < COAST.length - 1; i++) { const [ax, az] = COAST[i], [bx, bz] = COAST[i + 1]; for (let t = 0; t < 1; t += 0.06) edge.push([ax + (bx - ax) * t, az + (bz - az) * t]); }
      const tp = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1.1), mat.concrete, edge.length);
      const d = new THREE.Object3D();
      edge.forEach(([x, z], i) => { d.position.set(x + 1, 0.2, z); d.rotation.set(i, i * 2, 0); d.updateMatrix(); tp.setMatrixAt(i, d.matrix); });
      scene.add(tp);
      const UMB = [0xe63946, 0x2a9d8f, 0xf4a261, 0x3a86ff];
      edge.filter((_, i) => i % 3 === 0 && edge[i][1] > 460).forEach(([x, z], i) => {
        add(new THREE.CylinderGeometry(0.05, 0.05, 2, 4).translate(0, 1, 0), mat.white, x + 6, 0, z);
        add(new THREE.ConeGeometry(1.2, 0.6, 8).translate(0, 0.3, 0), M(UMB[i % UMB.length]), x + 6, 2, z);
      });
    }

    // ----- University of Chittagong, among its hills: faculty buildings round the central field, the Shaheed Minar,
    //       the shuttle train's terminus -----
    {
      const U = SITES.cu, g = at(U.x, U.z);
      const fac = (x, z, w, d, h, ry = 0) => { const b = add(box(w, h, d), cream, x, 0, z, g, ry); for (let f = 1; f * 2.6 < h; f++) add(box(w + 0.2, 0.3, d + 0.2), brickRed, x, f * 2.6, z, g, ry); return b; };
      fac(-14, -12, 18, 6, 10); fac(14, -12, 18, 6, 10); fac(-18, 6, 6, 18, 9); fac(18, 6, 6, 16, 12); fac(0, 14, 14, 6, 8);
      add(new THREE.CylinderGeometry(4, 4, 7, 24).translate(0, 3.5, 0), brickRed, 0, 0, -4, g); // the central library drum
      // Shaheed Minar: white frames and the red disc
      [-1.6, 0, 1.6].forEach((x) => add(box(0.3, x ? 4.5 : 6, 0.3), mat.white, x, 0, 4, g));
      add(new THREE.CircleGeometry(1.4, 24), mat.red, 0, 3.2, 3.8, g).rotation.y = Math.PI;
      add(box(10, 0.5, 3), mat.concrete, 20, 0, -18, g); // the shuttle platform
    }


    // ----- Premier University: four campuses across the city -----
    const signTex = (sub) => { // the white sign: blue roundel, the name in blue, the faculty in green
      const c = document.createElement("canvas"); c.width = 512; c.height = 128;
      const x = c.getContext("2d"); x.fillStyle = "#ffffff"; x.fillRect(0, 0, 512, 128);
      x.fillStyle = "#1f4e9c"; x.beginPath(); x.arc(64, 64, 40, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#f2c230"; x.beginPath(); x.arc(64, 64, 16, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#1f4e9c"; x.font = "700 50px Georgia, serif"; x.textBaseline = "middle"; x.fillText("Premier University", 120, 52);
      x.fillStyle = "#2e7d4a"; x.font = "600 22px sans-serif"; x.fillText(sub, 122, 98);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = M(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }); flood.push(m);
      return m;
    };
    const roofRed = M(0xc8372d, { roughness: 0.55 }), wallCream = M(0xf1e7d0, { roughness: 0.9 });
    flood.push(wallCream);
    const hip = (w, d, h, x, y, z, g) => add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d).translate(0, h / 2, 0), roofRed, x, y, z, g);
    const palm = (x, z, g) => { add(new THREE.CylinderGeometry(0.12, 0.16, 4.5, 6).translate(0, 2.25, 0), M(0x7a6248), x, 0, z, g); add(new THREE.ConeGeometry(1.4, 0.9, 7).translate(0, 0.45, 0), M(0x4f7a3a), x, 4.3, z, g); };

    { // GEC campus, 541 O.R. Nizam Road (Arts), from the photo: single-storey cream buildings under bright red hipped roofs round
      // a courtyard, a white-columned portico at the head of a red-paved drive, a white boundary wall and grey gate on the road.
      // Local -z faces O.R. Nizam Road (south of it).
      const S = SITES.puGec, g = at(S.x, S.z, lm, Math.PI); g.scale.x = 0.78; // a compact plot
      add(box(18, 0.1, 12), M(0x9c8f7c), 0, 0, 0, g);
      add(box(3, 0.12, 9), M(0xb0473a, { roughness: 0.9 }), 0, 0, -1.4, g); // the red drive
      [[-5.75, 6.5], [5.75, 6.5]].forEach(([x, w]) => { // the boundary wall either side of the gate, arched niches in white
        add(box(w, 1.3, 0.4), mat.white, x, 0, -5.8, g);
        for (let i = 0; i < 3; i++) add(box(1, 0.8, 0.1), mat.concrete, x - w / 3 + i * (w / 3), 0.2, -6.02, g);
      });
      add(box(3, 1.2, 0.15), M(0x6f7478), 0, 0, -5.8, g); // the grey gate
      add(new THREE.PlaneGeometry(4.6, 0.8).rotateY(Math.PI), signTex("Arts & Social Sciences · GEC campus"), 0, 1.9, -6.05, g);
      [-1.8, 1.8].forEach((x) => add(box(0.5, 2.3, 0.5), mat.white, x, 0, -5.8, g));
      add(box(5, 2.4, 3.6), wallCream, -6, 0, -3.2, g); hip(5.6, 4.2, 1.6, -6, 2.4, -3.2, g); // front building by the gate
      add(new THREE.PlaneGeometry(3.2, 0.6).rotateY(Math.PI), signTex("Academic Building-5"), -6, 1.6, -5.02, g);
      add(box(3.4, 2.8, 8.6), wallCream, 6.4, 0, 0.6, g); add(box(3.5, 0.9, 8.7), brickRed, 6.4, 0, 0.6, g); hip(4, 9.2, 1.8, 6.4, 2.8, 0.6, g); // long range along the drive
      add(box(14, 2.6, 3), wallCream, -1, 0, 4.4, g); hip(14.6, 3.6, 1.6, -1, 2.6, 4.4, g); // back range of the courtyard
      add(box(3, 2.6, 5), wallCream, -6.5, 0, 1.8, g); hip(3.6, 5.6, 1.6, -6.5, 2.6, 1.8, g); // west wing
      add(box(4, 0.3, 2.6), mat.white, 0, 2.6, 3, g); hip(4.6, 3.2, 1.8, 0, 2.9, 3, g); // the portico, its pyramid roof
      [-1.6, -0.55, 0.55, 1.6].forEach((x) => add(new THREE.CylinderGeometry(0.16, 0.16, 2.6, 8).translate(0, 1.3, 0), mat.white, x, 0, 1.8, g));
      palm(-3, -4.6, g); palm(3.2, -4.4, g); palm(-8, 4.8, g);
    }

    let glassBlue = null, lawGlass = null;
    { // WASA campus, Dampara (Business), from the photo: a blue glass curtain-wall block raised on columns, a white side core
      // with balconies and AC units, a curved metal vault over the top hall, the white sign at the corner.
      // Local -z faces CDA Avenue (west).
      const S = SITES.puWasa, g = at(S.x, S.z, lm, Math.PI / 2);
      glassBlue = M(0x2f5f9a, { metalness: 0.5, roughness: 0.2, emissive: 0x9ec4ff, emissiveIntensity: 0 });
      [[-5, -4], [1, -4], [-5, 3.5], [1, 3.5]].forEach(([x, z]) => add(new THREE.CylinderGeometry(0.4, 0.45, 1.8, 10).translate(0, 0.9, 0), mat.white, x, 0, z, g)); // pilotis
      add(box(8.4, 11, 8.4), glassBlue, -2, 1.8, 0, g);
      for (let f = 0; f <= 6; f++) add(box(8.6, 0.22, 8.6), mat.white, -2, 1.8 + f * 1.75, 0, g); // the slab edges read through the glass
      add(box(3.2, 12.6, 8.6), mat.white, 3.8, 1.2, 0, g); // the white side core
      for (let f = 1; f < 7; f++) {
        add(box(1.4, 0.2, 2.6), mat.white, 5.6, 1.2 + f * 1.75, -1.6, g); // balconies
        add(box(0.7, 0.5, 0.5), M(0xb8bcbf), 5.7, 1.5 + f * 1.75, 1.8, g); // AC units
      }
      add(new THREE.CylinderGeometry(4.3, 4.3, 8.4, 24, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, 0.35, 1).translate(0, 0, 0), M(0x4f6f8e, { metalness: 0.5, roughness: 0.4 }), -2, 12.8, 0, g); // the curved roof
      add(box(3.4, 2.2, 6), mat.white, 3.8, 13.8, 0, g); add(box(3.5, 0.8, 6.1), glassBlue, 3.8, 14.4, 0, g);
      add(new THREE.PlaneGeometry(4.8, 1.2).rotateY(Math.PI), signTex("Business Administration · WASA campus"), 0, 3.2, -4.32, g);
    }
    { // Prabartak campus, 1/A O.R. Nizam Road (Engineering), from the photo: a white block of about seven storeys banded in navy
      // at every floor, small square four-pane windows in pairs, PREMIER UNIVERSITY in navy on the parapet, a curved glass band
      // at the top corner; a taller, narrower stair tower on the left with stacked glass bays and a navy cap; a navy glazed
      // strip between them; the AMERICAN CORNER fascia over a recessed ground floor on columns. Local -z faces O.R. Nizam Road.
      const S = SITES.puPrabartak, g = at(S.x, S.z, lm, Math.PI); // O.R. Nizam Road is to its south
      const navy = M(0x1f3a7a, { roughness: 0.5 }), FL = 1.9, N = 7, W = 8.6, D = 8, H = FL * N;
      // the main facade as one drawn texture: white, navy floor bands, windows in pairs, the name on the parapet
      const fc = document.createElement("canvas"); fc.width = 256; fc.height = 400;
      const fx = fc.getContext("2d"); fx.fillStyle = "#f4f4f1"; fx.fillRect(0, 0, 256, 400);
      const row = 400 / (N + 0.7);
      for (let f = 0; f < N; f++) {
        const y = 400 - (f + 1) * row;
        fx.fillStyle = "#1f3a7a"; fx.fillRect(0, y + row - 5, 256, 5); // navy band at the floor line
        if (f === 0) continue; // the ground floor is the recessed entrance
        [62, 150].forEach((x) => { // a pair of small square four-pane windows
          fx.fillStyle = "#26303a"; fx.fillRect(x, y + row * 0.3, 34, 34);
          fx.fillStyle = "#f4f4f1"; fx.fillRect(x + 16, y + row * 0.3, 2, 34); fx.fillRect(x, y + row * 0.3 + 16, 34, 2);
        });
      }
      fx.fillStyle = "#1f3a7a"; fx.font = "700 26px sans-serif"; fx.textAlign = "center"; fx.textBaseline = "middle";
      fx.fillText("PREMIER UNIVERSITY", 128, row * 0.38);
      const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
      const facade = M(0xffffff, { map: ft, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0 }); flood.push(facade);
      add(box(W, H + 1.2, D), [mat.white, mat.white, mat.white, mat.white, mat.white, facade], -1.6, 0, 0.5, g); // the facade texture faces the road
      add(new THREE.CylinderGeometry(2.6, 2.6, FL * 0.8, 20, 1, true, Math.PI, Math.PI / 2).translate(0, FL * 0.4, 0), M(0x223144, { metalness: 0.4, roughness: 0.3 }), -(W / 2) - 1.6 + 2.6, H - FL * 0.9, -D / 2 + 0.5 + 2.6, g); // the curved glass band at the top corner
      add(box(W + 0.3, 1.1, 0.4), navy, -1.6, 1.6, -D / 2 + 0.3, g); // AMERICAN CORNER fascia
      const ac = document.createElement("canvas"); ac.width = 256; ac.height = 32;
      const ax = ac.getContext("2d"); ax.fillStyle = "#1f3a7a"; ax.fillRect(0, 0, 256, 32); ax.fillStyle = "#ffffff"; ax.font = "700 20px sans-serif"; ax.textAlign = "center"; ax.textBaseline = "middle"; ax.fillText("AMERICAN CORNER", 128, 17);
      const at2 = new THREE.CanvasTexture(ac); at2.colorSpace = THREE.SRGBColorSpace;
      add(new THREE.PlaneGeometry(W * 0.7, 0.8).rotateY(Math.PI), M(0xffffff, { map: at2 }), -1.6, 2.15, -D / 2 + 0.09, g);
      add(box(W - 1, 1.5, 0.2), mat.dark, -1.6, 0, -D / 2 + 1.2, g); // the recessed, darker ground floor
      [2.6, -1.6, -5.8].forEach((x) => add(box(0.5, 1.6, 0.5), mat.white, x, 0, -D / 2 + 0.7, g));
      add(box(1.2, H + 1, 1.2), navy, 3.2, 0, -D / 2 + 1.1, g); // the navy glazed strip between tower and block
      // the stair tower, on the left as you face it from the road (east): taller, a stack of glass bays framed in white, navy bands, the navy cap
      const TW = 3.2, TH = H + 3.2;
      add(box(TW, TH, 3.6), mat.white, 5.4, 0, -1.6, g);
      for (let f = 1; f < N + 1; f++) {
        add(box(TW + 0.15, 0.22, 3.75), navy, 5.4, f * FL, -1.6, g);
        add(box(2.4, FL * 0.72, 0.5), mat.white, 5.4, f * FL + 0.25, -3.55, g);
        add(box(2.1, FL * 0.6, 0.55), mat.glass, 5.4, f * FL + 0.3, -3.58, g);
      }
      add(box(TW + 0.6, 0.9, 4.2), navy, 5.4, TH, -1.6, g);
    }
    { // Hazari Lane, Kotwali (Law), from the photo: a wide two-storey podium faced in dark blue glass on red-brick piers; behind it
      // a red exposed-brick block with white-framed ribbon windows and the Bangla sign along the top; on the right a tall grey
      // concrete tower with a window grid and AC units, a narrower grey service tower beyond. Local -z faces the lane (west).
      const S = SITES.puLaw, g = at(S.x, S.z, lm, Math.PI / 2);
      const darkGlass = M(0x1b2a4a, { metalness: 0.55, roughness: 0.18, emissive: 0x8fb4ff, emissiveIntensity: 0 });
      lawGlass = darkGlass;
      // the podium: glass to the lane, concrete elsewhere, lifted on red-brick piers
      add(box(8, 3.6, 5), [mat.concrete, mat.concrete, mat.concrete, mat.concrete, mat.concrete, darkGlass], 1.8, 1.4, -2.4, g);
      add(box(8.2, 0.3, 5.2), mat.concrete, 1.8, 5, -2.4, g);
      [-1.8, 0.6, 3, 5.4].forEach((x) => add(box(0.6, 1.4, 0.6), brickRed, x, 0, -4.5, g));
      add(box(8, 1.4, 0.4), brickRed, 1.8, 0, -0.2, g); // brick wall at the back of the open ground floor
      // the red-brick block behind, ribbon windows in white frames, the sign on top
      add(box(8, 9.6, 4), brickRed, 1.8, 0, 2.2, g);
      [6.2, 7.8].forEach((y) => { add(box(6.6, 1, 0.12), mat.white, 1.8, y, 0.15, g); add(box(6.2, 0.75, 0.16), mat.glass, 1.8, y + 0.12, 0.13, g); });
      const sc = document.createElement("canvas"); sc.width = 384; sc.height = 48;
      const sx = sc.getContext("2d"); sx.fillStyle = "#ffffff"; sx.fillRect(0, 0, 384, 48);
      sx.fillStyle = "#1f4e9c"; sx.beginPath(); sx.arc(26, 24, 16, 0, Math.PI * 2); sx.fill();
      sx.font = "700 26px 'Hind Siliguri', sans-serif"; sx.textBaseline = "middle"; sx.fillText("প্রিমিয়ার ইউনিভার্সিটি", 52, 26);
      const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
      const signBn = M(0xffffff, { map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0 }); flood.push(signBn);
      add(new THREE.PlaneGeometry(4.4, 0.6).rotateY(Math.PI), signBn, 2.4, 9.1, 0.12, g);
      add(box(3.4, 1.6, 2.6), mat.concrete, 0.6, 9.6, 2.6, g); // rooftop rooms
      // the grey tower on the right (local -x): a drawn window grid with AC units
      const tc = document.createElement("canvas"); tc.width = 96; tc.height = 320;
      const tx = tc.getContext("2d"); tx.fillStyle = "#b9b8b3"; tx.fillRect(0, 0, 96, 320);
      for (let f = 0; f < 8; f++) for (let c = 0; c < 2; c++) {
        tx.fillStyle = "#2c3640"; tx.fillRect(12 + c * 42, 12 + f * 38, 30, 22);
        tx.fillStyle = "#e9e9e6"; tx.fillRect(12 + c * 42, 22 + f * 38, 30, 2); tx.fillRect(26 + c * 42, 12 + f * 38, 2, 22);
        if ((f + c) % 3 === 0) { tx.fillStyle = "#dfe0dd"; tx.fillRect(4 + c * 70, 30 + f * 38, 10, 7); } // AC unit
      }
      const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
      const towerFace = M(0xffffff, { map: tt });
      add(box(3.4, 12, 6.4), [mat.concrete, towerFace, mat.concrete, mat.concrete, mat.concrete, towerFace], -4.1, 0, -0.6, g);
      add(box(3.6, 0.5, 6.6), mat.concrete, -4.1, 12, -0.6, g);
      add(box(1.6, 10.5, 3.6), mat.concrete, -6.4, 0, 0.6, g); // the service tower beyond
      for (let f = 1; f < 6; f++) add(box(0.5, 0.4, 0.6), M(0xdfe0dd), -7.3, f * 1.8, 0.6, g);
    }

    // ----- the CU shuttle train, Chattogram station to the university and back -----
    const P = RAIL_PATH, CARS = 5;
    const body = M(0x7a2b2b, { roughness: 0.5 }), band = M(0xe9dcc0);
    const cars = Array.from({ length: CARS }, () => {
      const c = new THREE.Group(); scene.add(c);
      add(box(2.2, 2.4, 8.4), body, 0, 0.2, 0, c);
      add(box(2.26, 0.5, 8.44), band, 0, 1.6, 0, c);
      return c;
    });
    let s = 0, v = 7; // units per second along the line
    const tick = (time, dt, lamps) => {
      s += v * dt; if (s > P.L - 50 || s < 0) { v = -v; s = Math.max(0, Math.min(P.L - 50, s)); } // shuttles back and forth
      cars.forEach((c, i) => {
        const k = Math.floor(Math.max(0, Math.min(P.L, s + i * 9.2))), h = P.hs[k];
        c.position.set(P.xs[k], heightAt(P.xs[k], P.zs[k]), P.zs[k]); c.rotation.y = h;
      });
      if (wheel) wheel.rotation.x = time * 0.25;
      band.emissive.setRGB(lamps * 0.8, lamps * 0.7, lamps * 0.45); // lit windows after dark
      if (glassBlue) glassBlue.emissiveIntensity = lamps * 0.35; // Premier's glass block glows at night
      if (lawGlass) lawGlass.emissiveIntensity = lamps * 0.3;
      cityGlass.forEach((m) => (m.emissiveIntensity = lamps * 0.4));
      lampGlow.color.setRGB(0.5 + lamps * 1.5, 0.38 + lamps * 1.1, 0.25 + lamps * 0.5); // Cheragi Pahar's lamp, lit at dusk
    };
    return { plane, tick };
  },

  tags: (SITES, { DISTRICTS }) => [
    ...DISTRICTS.map((d) => ({ kind: "area", text: d.name, bn: d.bn, x: d.x, y: 4, z: d.z })),
    { kind: "lm", text: "GEC Circle", bn: "জিইসি মোড়", x: 7, y: 1, z: 4 },
    { kind: "lm", text: "Sanmar Ocean City", bn: "স্যানমার ওশান সিটি", x: SITES.sanmar.x, y: 18, z: SITES.sanmar.z },
    { kind: "lm", text: "The Peninsula", bn: "দ্য পেনিনসুলা", x: SITES.peninsula.x, y: 23, z: SITES.peninsula.z },
    { kind: "lm", text: "Asian University for Women", bn: "এশিয়ান ইউনিভার্সিটি ফর উইমেন", x: SITES.auw.x, y: 6, z: SITES.auw.z },
    { kind: "lm", text: "Shilpakala Academy", bn: "শিল্পকলা একাডেমি", x: SITES.shilpakala.x, y: 7, z: SITES.shilpakala.z },
    { kind: "lm", text: "War Cemetery", bn: "ওয়ার সিমেট্রি", x: SITES.cemetery.x, y: 4, z: SITES.cemetery.z },
    { kind: "lm", text: "M A Aziz Stadium", bn: "এম এ আজিজ স্টেডিয়াম", x: SITES.stadium.x, y: 9, z: SITES.stadium.z },
    { kind: "lm", text: "Radisson Blu Bay View", bn: "র‍্যাডিসন ব্লু", x: SITES.radisson.x, y: 27, z: SITES.radisson.z },
    { kind: "lm", text: "Chittagong Collegiate School", bn: "চট্টগ্রাম কলেজিয়েট স্কুল", x: SITES.collegiate.x, y: 7, z: SITES.collegiate.z },
    { kind: "lm", text: "Dr Khastagir Girls' School", bn: "ডাঃ খাস্তগীর সরকারি বালিকা বিদ্যালয়", x: SITES.khastagir.x, y: 7, z: SITES.khastagir.z },
    { kind: "lm", text: "Govt High School", bn: "চট্টগ্রাম সরকারি উচ্চ বিদ্যালয়", x: SITES.govtHigh.x, y: 6, z: SITES.govtHigh.z },
    { kind: "lm", text: "Cheragi Pahar", bn: "চেরাগী পাহাড়", x: SITES.cheragi.x, y: 6, z: SITES.cheragi.z },
    { kind: "lm", text: "Chittagong College", bn: "চট্টগ্রাম কলেজ", x: SITES.ctgCollege.x, y: 8, z: SITES.ctgCollege.z },
    { kind: "lm", text: "Parade Ground", bn: "প্যারেড ময়দান", x: SITES.parade.x, y: 2, z: SITES.parade.z },
    { kind: "lm", text: "Keari Ilysium", bn: "কেয়ারি ইলিশিয়াম", x: SITES.keari.x, y: 14, z: SITES.keari.z },
    { kind: "lm", text: "Mohsin College", bn: "হাজী মুহাম্মদ মহসিন কলেজ", x: SITES.mohsinCollege.x, y: 14, z: SITES.mohsinCollege.z },
    { kind: "lm", text: "Mohsin School", bn: "হাজী মুহাম্মদ মহসিন সরকারি উচ্চ বিদ্যালয়", x: SITES.mohsinSchool.x, y: 7, z: SITES.mohsinSchool.z },
    { kind: "lm", text: "Chittagong Medical College", bn: "চট্টগ্রাম মেডিকেল কলেজ", x: SITES.cmc.x, y: 8, z: SITES.cmc.z },
    { kind: "lm", text: "Batali Hill", bn: "বাটালি হিল", x: SITES.batali.x, y: 21, z: SITES.batali.z },
    { kind: "lm", text: "CRB", bn: "সিআরবি", x: SITES.crb.x, y: 10, z: SITES.crb.z },
    { kind: "lm", text: "DC Hill", bn: "ডিসি হিল", x: SITES.dcHill.x, y: 10, z: SITES.dcHill.z },
    { kind: "lm", text: "Court Building, Pori Hill", bn: "কোর্ট বিল্ডিং, পরীর পাহাড়", x: SITES.court.x, y: 16, z: SITES.court.z },
    { kind: "lm", text: "Laldighi", bn: "লালদিঘী", x: 57, y: 1, z: 103 },
    { kind: "lm", text: "Andarkilla Shahi Jame Mosque", bn: "আন্দরকিল্লা শাহী জামে মসজিদ", x: SITES.andarkilla.x, y: 9, z: SITES.andarkilla.z },
    { kind: "lm", text: "Chattogram Station", bn: "চট্টগ্রাম রেলস্টেশন", x: SITES.station.x, y: 7, z: SITES.station.z },
    { kind: "lm", text: "World Trade Center", bn: "ওয়ার্ল্ড ট্রেড সেন্টার", x: SITES.wtc.x, y: 48, z: SITES.wtc.z },
    { kind: "lm", text: "Bahaddarhat Flyover", bn: "বহদ্দারহাট ফ্লাইওভার", x: 120, y: 9, z: -18 },
    { kind: "lm", text: "Akhtaruzzaman Flyover", bn: "আখতারুজ্জামান ফ্লাইওভার", x: 18, y: 12, z: -18 },
    { kind: "lm", text: "Swadhinata Complex", bn: "স্বাধীনতা কমপ্লেক্স", x: SITES.swadhinata.x, y: 19, z: SITES.swadhinata.z },
    { kind: "lm", text: "Kalurghat Bridge", bn: "কালুরঘাট সেতু", x: SITES.kalurghat.x, y: 6, z: SITES.kalurghat.z },
    { kind: "lm", text: "Shah Amanat Bridge", bn: "শাহ আমানত সেতু", x: SITES.shahAmanat.x, y: 10, z: SITES.shahAmanat.z },
    { kind: "lm", text: "Karnaphuli River", bn: "কর্ণফুলী নদী", x: 60, y: 1, z: 163 },
    { kind: "lm", text: "Chittagong Port", bn: "চট্টগ্রাম বন্দর", x: SITES.port.x, y: 17, z: SITES.port.z },
    { kind: "lm", text: "Elevated Expressway", bn: "এলিভেটেড এক্সপ্রেসওয়ে", x: -55, y: 11, z: 185 },
    { kind: "lm", text: "Karnaphuli Tunnel", bn: "কর্ণফুলী টানেল", x: SITES.tunnel.x, y: 7, z: SITES.tunnel.z },
    { kind: "lm", text: "Shah Amanat Airport", bn: "শাহ আমানত বিমানবন্দর", x: SITES.airport.x - 10, y: 6, z: SITES.airport.z },
    { kind: "lm", text: "Patenga Beach", bn: "পতেঙ্গা সমুদ্র সৈকত", x: -128, y: 2, z: 520 },
    { kind: "lm", text: "Bay of Bengal", bn: "বঙ্গোপসাগর", x: -300, y: 1, z: 360 },
    { kind: "lm", text: "Sagorika Stadium", bn: "সাগরিকা স্টেডিয়াম", x: SITES.sagorika.x, y: 9, z: SITES.sagorika.z },
    { kind: "lm", text: "Bayazid Bostami Shrine", bn: "বায়েজিদ বোস্তামী মাজার", x: SITES.shrine.x, y: 14, z: SITES.shrine.z },
    { kind: "lm", text: "Foy's Lake", bn: "ফয়েস লেক", x: SITES.foys.x - 18, y: 2, z: SITES.foys.z - 16 },
    { kind: "lm", text: "University of Chittagong", bn: "চট্টগ্রাম বিশ্ববিদ্যালয়", x: SITES.cu.x, y: 12, z: SITES.cu.z },
  ],

  areaWhy: {
    nasirabad: "Leafy, upmarket, near GEC", khulshi: "Hills and quiet lanes", panchlaish: "Clinics, schools, Premier University nearby",
    chawkbazar: "Busy, student-heavy, close to colleges", mehedibag: "Central, near GEC and Gol Pahar", katalganj: "Quiet lanes off O.R. Nizam Road",
    jamalkhan: "Schools, cafés, the heart of town", kazirdewri: "By the stadium, central", nandankanan: "Old town, by DC Hill", firingi: "Riverside old town",
    badurtala: "On the road to Bahaddarhat", chandgaon: "Residential, towards Kalurghat", kalurghat: "By the old bridge, industrial edge",
    sholoshahar: "By the railway, good value", kattali: "Near Sagorika and the sea", kotwali: "The old city: courts, mosques, markets", chaktai: "Riverside trade, tight lanes",
    agrabad: "The commercial centre", halishahar: "Planned blocks near the shore", patenga: "By the sea and the airport",
    bahaddarhat: "Bus terminal, busy junction", muradpur: "Central, on the flyover", oxygen: "Northern edge, towards the hills",
    pahartali: "Railway workshops, good value", bakalia: "Riverside, good value", lalkhan: "Central, on the expressway", doublemooring: "Port-side, busy",
  },
};
