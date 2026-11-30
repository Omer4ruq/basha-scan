/* Chattogram for the city engine (lib/city/engine.js). Real places at about 40 map units per km, measured from
   GEC Circle (22.360 N, 91.820 E) at the origin; +x is east, +z is south. The scroll story is Dhaka's, so this city
   is explore-only: it opens on an overview and has its own "Fly to" list. */
import { chittagongAreas } from "@/lib/content";

// the Bay of Bengal shore, north (Sitakunda) to south (Patenga Beach and the river mouth)
const COAST = [[-420, -680], [-380, -500], [-330, -310], [-280, -160], [-235, -45], [-205, 40], [-185, 133], [-170, 250], [-155, 380], [-145, 470], [-135, 552], [-110, 610], [-60, 650]];
// the Karnaphuli: in from Kaptai past Kalurghat, round Chaktai and Sadarghat, down past the port to the sea by the airport
const KARNAPHULI = [[430, -640], [340, -330], [290, -200], [271, -147], [246, -45], [217, 45], [152, 93], [90, 138], [41, 178], [-15, 212], [0, 250], [20, 310], [40, 380], [55, 450], [70, 520], [85, 600], [100, 690]];
// CDA Avenue and Airport Road: Muradpur, 2 No Gate, GEC, Lalkhan Bazar, Tiger Pass, Agrabad, Barik Building, Patenga
const SPINE = [[60, -60], [35, -25], [8, 4], [12, 45], [0, 85], [-40, 150], [-75, 205], [-80, 260], [-72, 330], [-62, 400], [-60, 430]];

export const chittagong = {
  id: "chittagong",
  name: "Chattogram",
  story: false,
  areas: chittagongAreas,
  home: { x: -10, z: 170, r: 640, el: 38, az: 20 },

  map({ sstep, offsetLine, smoothPts, resample }) {
    const CITY_C = { x: -20, z: 180 };
    const edgeAt = (a) => 1 / Math.hypot(Math.cos(a) / 220, Math.sin(a) / 380) + 14 * Math.sin(a * 3 + 0.5) + 9 * Math.sin(a * 7 + 1);

    const WATER = [
      { t: "line", w: 32, pts: KARNAPHULI }, // Karnaphuli
      { t: "line", w: 700, pts: offsetLine(COAST, 352) }, // Bay of Bengal, west of the shore
      { t: "rect", x: 150, z: 700, w: 1100, d: 120 }, // and south of the river mouth
      { t: "rect", x: 53, z: 102, w: 8, d: 8 }, // Laldighi
    ];
    const PARKS = [
      { t: "rect", x: 25, z: 13, w: 14, d: 10 }, // Chittagong War Cemetery
    ];

    const ROADS = [
      { w: 8, pts: SPINE }, // CDA Avenue → Airport Road (wide enough for the expressway piers in its median)
      { w: 6, pts: [[-40, 150], [-100, 165], [-160, 170]] }, // Agrabad Access Road to Halishahar
      { w: 6, pts: [[0, 85], [41, 111], [62, 112], [70, 125]] }, // Station Road to Kotwali and Sadarghat
      { w: 6, pts: [[8, 4], [37, -9], [70, -20], [107, -31]] }, // O.R. Nizam Road: GEC, Prabartak, Panchlaish, Bahaddarhat
      { w: 5, pts: [[37, -9], [58, 22], [74, 52], [62, 108]] }, // Prabartak to Chawkbazar and Andarkilla
      { w: 6, pts: [[107, -31], [140, 40], [152, 93], [175, 160], [200, 230]] }, // Arakan Road over Shah Amanat Bridge
      { w: 6, pts: [[60, -60], [30, -100], [8, -125], [-20, -180], [-60, -280], [-100, -380], [-135, -470]] }, // Bayazid, Oxygen, Hathazari Road to CU
      { w: 7, pts: [[-330, -640], [-290, -400], [-240, -200], [-150, -60], [-90, 40], [0, 85]] }, // Dhaka Trunk Road in from Sitakunda
      { w: 5, pts: [[8, 4], [-30, -5], [-62, -10], [-100, -30]] }, // Zakir Hossain Road to Khulshi and Foy's Lake
      { w: 5, pts: [[-95, 600], [-122, 540], [-133, 470], [-140, 380]] }, // Patenga beach road
      { w: 5, pts: [[-75, 205], [-50, 218]] }, // to the port gate
    ];

    // the Lalkhan Bazar–Patenga elevated expressway, over CDA Avenue and Airport Road; ramps land beside the road
    const EXPRESS = (() => {
      const e = resample(smoothPts(SPINE.slice(3)));
      e.ys = []; e.off = [];
      for (let k = 0; k <= e.L; k++) {
        const u = Math.min(k, e.L - k), o = 9 * (1 - sstep(30, 55, u));
        e.ys.push(10 * sstep(5, 65, u)); e.off.push(o);
        e.xs[k] += Math.cos(e.hs[k]) * o; e.zs[k] -= Math.sin(e.hs[k]) * o;
      }
      return e;
    })();
    const rampRuns = [[], []];
    EXPRESS.off.forEach((o, k) => { if (o > 0.5 && k % 3 === 0) rampRuns[k < EXPRESS.L / 2 ? 0 : 1].push([EXPRESS.xs[k], EXPRESS.zs[k]]); });

    const SITES = {
      port: { x: -30, z: 262 }, airport: { x: -29, z: 494 },
    };
    const KEEP = [
      { t: "rect", x: -30, z: 262, w: 30, d: 75 }, // Chittagong Port: quay, cranes and container yard on the Karnaphuli
      { t: "rect", x: -29, z: 494, w: 42, d: 120 }, // Shah Amanat International Airport
    ];
    const CLEAR = rampRuns.filter((r) => r.length > 1).map((pts) => ({ t: "line", w: 12, pts }));

    const DISTRICTS = [
      { id: "nasirabad", name: "Nasirabad", bn: "নাসিরাবাদ", x: -10, z: -25, r: 40, fl: [6, 12], price: 1.8, pal: "posh" },
      { id: "khulshi", name: "Khulshi", bn: "খুলশী", x: -60, z: 20, r: 40, fl: [5, 10], price: 2, pal: "posh" },
      { id: "panchlaish", name: "Panchlaish", bn: "পাঁচলাইশ", x: 50, z: -20, r: 35, fl: [6, 12], price: 1.6, pal: "mid" },
      { id: "chawkbazar", name: "Chawkbazar", bn: "চকবাজার", x: 74, z: 52, r: 35, fl: [5, 10], price: 1.1, pal: "mid" },
      { id: "kotwali", name: "Kotwali", bn: "কোতোয়ালী", x: 65, z: 110, r: 35, fl: [3, 7], price: 0.9, pal: "old" },
      { id: "chaktai", name: "Chaktai", bn: "চাক্তাই", x: 110, z: 95, r: 30, fl: [3, 6], price: 0.7, pal: "old" },
      { id: "agrabad", name: "Agrabad", bn: "আগ্রাবাদ", x: -40, z: 150, r: 45, fl: [8, 20], price: 1.9, pal: "cbd" },
      { id: "halishahar", name: "Halishahar", bn: "হালিশহর", x: -120, z: 175, r: 50, fl: [5, 9], price: 1, pal: "mid" },
      { id: "patenga", name: "Patenga", bn: "পতেঙ্গা", x: -90, z: 420, r: 60, fl: [3, 7], price: 0.8, pal: "mid" },
      { id: "bahaddarhat", name: "Bahaddarhat", bn: "বহদ্দারহাট", x: 110, z: -35, r: 40, fl: [5, 10], price: 1, pal: "mid" },
      { id: "muradpur", name: "Muradpur", bn: "মুরাদপুর", x: 60, z: -60, r: 30, fl: [5, 10], price: 1.1, pal: "mid" },
      { id: "oxygen", name: "Oxygen", bn: "অক্সিজেন", x: 5, z: -135, r: 45, fl: [4, 8], price: 0.8, pal: "mid" },
      { id: "pahartali", name: "Pahartali", bn: "পাহাড়তলী", x: -110, z: 60, r: 45, fl: [4, 8], price: 0.8, pal: "mid" },
      { id: "bakalia", name: "Bakalia", bn: "বাকলিয়া", x: 150, z: 40, r: 40, fl: [4, 9], price: 0.8, pal: "mid" },
      { id: "lalkhan", name: "Lalkhan Bazar", bn: "লালখান বাজার", x: 20, z: 50, r: 30, fl: [5, 10], price: 1.2, pal: "mid" },
      { id: "doublemooring", name: "Double Mooring", bn: "ডবলমুরিং", x: -60, z: 240, r: 40, fl: [4, 8], price: 0.9, pal: "mid" },
    ];

    return {
      CITY_C, edgeAt, WATER, PARKS, METRO: null, ROADS, SITES, KEEP, CLEAR, DISTRICTS, FIN: [],
      RIVER: KARNAPHULI, RIVER_LANES: [-10, 10], NOUKA_LANE: 13,
      ELEVATED: [{ path: EXPRESS, w: 9, kind: "express", pierOk: (k) => EXPRESS.off[k] < 0.4 || EXPRESS.off[k] > 8.6 }],
      COAST,
    };
  },

  paint(gc, layer, { SITES, COAST }, { shapePath, offsetLine }) {
    if (layer === "land") {
      const A = SITES.airport; // runway east of the terminal, along the peninsula
      gc.fillStyle = "#8fa265"; gc.fillRect(A.x - 21, A.z - 60, 42, 120);
      gc.fillStyle = "#86847e"; gc.fillRect(A.x - 20, A.z - 28, 24, 56);
      gc.fillStyle = "#55524e"; gc.fillRect(A.x + 6, A.z - 60, 11, 120);
      gc.fillStyle = "rgba(255,255,255,.6)"; for (let z = A.z - 56; z < A.z + 56; z += 8) gc.fillRect(A.x + 11, z, 0.8, 4);
      const P = SITES.port; // quay apron and container yard
      gc.fillStyle = "#7d7b76"; gc.fillRect(P.x - 15, P.z - 37.5, 30, 75);
      gc.fillStyle = "#9a9790"; gc.fillRect(P.x - 13, P.z - 34, 18, 68);
    } else if (layer === "top") {
      // Patenga and the Halishahar shore: a band of sand along the bay
      gc.strokeStyle = "#e2d3aa"; shapePath(gc, { t: "line", w: 12, pts: offsetLine(COAST, -6) });
    }
  },

  landmarks({ THREE, M, mat, add, box, lm, scene }, { SITES }) {
    // Chittagong Port: ship-to-shore gantry cranes along the quay, container stacks behind, ships alongside
    {
      const P = SITES.port, g = new THREE.Group(); g.position.set(P.x, 0, P.z); lm.add(g);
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
          if (lv < levels) { d.position.set(-11 + col * 3, 0.6 + lv * 1.2, -32 + row * 2.5); } else d.position.set(0, -50, 0);
          d.updateMatrix(); stack.setMatrixAt(k, d.matrix); stack.setColorAt(k, new THREE.Color(COLORS[(row * 7 + col * 3 + lv) % COLORS.length])); k++;
        }
      }
      stack.castShadow = stack.receiveShadow = true; g.add(stack);
      const ship = (x, z, hull) => { // a container ship alongside the quay
        const s = new THREE.Group(); s.position.set(x, -0.6, z); g.add(s);
        add(box(6, 2.4, 40), M(hull), 0, 0, 0, s);
        add(box(5, 4, 5), mat.white, 0, 2.4, 15, s); // bridge at the stern
        for (let i = 0; i < 6; i++) add(box(5, 1.6, 4), M(COLORS[i % COLORS.length]), 0, 2.4, -15 + i * 4.6, s);
      };
      ship(22, -10, 0x2b3440); ship(22, 32, 0x7a2b25);
    }
    // ships riding at anchor in the outer anchorage
    [[-300, 300, 0.3], [-380, 420, -0.2], [-260, 480, 1.1], [-420, 200, 0.6]].forEach(([x, z, ry]) => {
      const s = new THREE.Group(); s.position.set(x, -0.6, z); s.rotation.y = ry; scene.add(s);
      add(box(7, 3, 46), M(0x37414d), 0, 0, 0, s);
      add(box(6, 5, 6), mat.white, 0, 3, 17, s);
    });
    // Shah Amanat International Airport: the terminal faces the road, the runway runs down the peninsula
    {
      const A = SITES.airport, tx = A.x - 10;
      add(box(14, 4, 46), mat.white, tx, 0, A.z);
      add(box(0.25, 3.2, 44), mat.glass, tx - 7.1, 0.4, A.z);
      add(new THREE.CylinderGeometry(7, 7, 15, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.3, 1), mat.white, tx, 4, A.z - 12);
      add(new THREE.CylinderGeometry(7, 7, 15, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.3, 1), mat.white, tx, 4, A.z + 4);
      add(new THREE.CylinderGeometry(0.8, 1.2, 12, 8).translate(0, 6, 0), mat.white, A.x - 2, 0, A.z + 42); // control tower
      add(box(3.4, 2.4, 3.4), mat.glass, A.x - 2, 12, A.z + 42);
    }
    const plane = new THREE.Group(); // on approach from the bay
    add(box(1.1, 1.1, 8), mat.white, 0, -0.55, 0, plane);
    add(box(9, 0.25, 1.8), mat.white, 0, 0, 0.5, plane);
    add(box(3.4, 0.2, 1), mat.white, 0, 0, -3.3, plane);
    add(box(0.2, 1.8, 1.2), mat.red, 0, 0.3, -3.4, plane);
    scene.add(plane);
    return { plane };
  },

  tags: (SITES, { DISTRICTS }) => [
    ...DISTRICTS.map((d) => ({ kind: "area", text: d.name, bn: d.bn, x: d.x, y: 4, z: d.z })),
    { kind: "lm", text: "Chittagong Port", bn: "চট্টগ্রাম বন্দর", x: SITES.port.x, y: 17, z: SITES.port.z },
    { kind: "lm", text: "Shah Amanat Airport", bn: "শাহ আমানত বিমানবন্দর", x: SITES.airport.x - 10, y: 6, z: SITES.airport.z },
    { kind: "lm", text: "Karnaphuli River", bn: "কর্ণফুলী নদী", x: 60, y: 1, z: 163 },
    { kind: "lm", text: "Bay of Bengal", bn: "বঙ্গোপসাগর", x: -300, y: 1, z: 360 },
    { kind: "lm", text: "Patenga Beach", bn: "পতেঙ্গা সমুদ্র সৈকত", x: -128, y: 2, z: 520 },
    { kind: "lm", text: "Elevated Expressway", bn: "এলিভেটেড এক্সপ্রেসওয়ে", x: -60, y: 11, z: 150 },
  ],

  areaWhy: {
    nasirabad: "Leafy, upmarket, near GEC", khulshi: "Hills and quiet lanes", panchlaish: "Clinics, schools, Premier University nearby",
    chawkbazar: "Busy, student-heavy, close to colleges", kotwali: "The old city: courts, mosques, markets", chaktai: "Riverside trade, tight lanes",
    agrabad: "The commercial centre", halishahar: "Planned blocks near the shore", patenga: "By the sea and the airport",
    bahaddarhat: "Bus terminal, busy junction", muradpur: "Central, on the flyover", oxygen: "Northern edge, towards the hills",
    pahartali: "Railway workshops, good value", bakalia: "Riverside, good value", lalkhan: "Central, on the expressway", doublemooring: "Port-side, busy",
  },
};
