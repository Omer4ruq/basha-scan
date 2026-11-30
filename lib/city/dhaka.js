/* Dhaka for the city engine (lib/city/engine.js): the map (water, parks, roads, landmark plots, districts),
   ground details, landmarks, labels and area notes. Coordinates are map units; +x is east, +z is south. */
import { exploreAreas } from "@/lib/content";

export const dhaka = {
  id: "dhaka",
  name: "Dhaka",
  story: true, // the page's scroll story is set here
  areas: exploreAreas,

  map({ THREE, sstep, offsetLine, smoothPts, resample }) {
    const CITY_C = { x: -10, z: -10 }, CITY_R = 300;
    // the city reaches further north (Uttara) and east (Bashundhara, Badda, Aftabnagar) than south, where the Buriganga stops it
    const edgeAt = (a) => CITY_R + 95 * Math.max(0, Math.cos(a)) ** 1.5 + 210 * Math.max(0, -Math.sin(a)) ** 3 // north reaches Uttara
      + 18 * Math.sin(a * 3 + 1) + 12 * Math.sin(a * 7 + 2) + 8 * Math.sin(a * 13);

    // Hatirjheel runs east from Karwan Bazar to Rampura; the Gulshan lake joins it from the north
    const HJ = [[22, 2], [45, -14], [75, -27], [105, -33], [135, -26], [160, -10], [184, 10], [202, 22]];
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
    // the three finalists
    const FIN = [
      { x: -94, z: 44, floors: 9, color: 0xf0e2c2, id: "dhanmondi" },
      { x: -142, z: -146, floors: 10, color: 0xbad3b4, id: "mirpur" },
      { x: 5, z: -462, floors: 13, color: 0xd48a66, id: "uttara" },
    ];

    return {
      CITY_C, edgeAt, HJ, WATER, PARKS, METRO, ROADS, SITES, KEEP, CLEAR, DISTRICTS, FIN,
      LAKES: WATER.slice(3, 9).filter((s) => s.t === "line"), // the city lakes get stone embankments, not mud banks
      RIVER: WATER[0].pts, // launches and nouka ply the Buriganga
      TAXI_LAKE: HJ, // water taxis on Hatirjheel
      MOORED: [-13, 0, 13].map((px) => [SITES.sadarghat.x + px, SITES.sadarghat.z + 23, Math.PI]), // launches nose-in at the Sadarghat pontoons
      ELEVATED: [
        { path: EXPRESS, w: 9, kind: "express", pierOk: (k) => EXPRESS.off[k] < 0.4 || EXPRESS.off[k] > 8.6 }, // piers in Airport Road's median, or beside it on the ramps
        { path: RAMPURA_LOOP, w: 5.5, kind: "loop" },
      ],
    };
  },

  // special ground: "land" is painted with the parks, "top" after the water is cut
  paint(gc, layer, { SITES }, { shapePath }) {
    if (layer === "land") {
      // runway
      { const A = SITES.airport; // runway east, taxiway between, terminal on the west beside Airport Road
        gc.fillStyle = "#8fa265"; gc.fillRect(A.x - 25, A.z - 75, 50, 150); // airfield grass, no city streets
        gc.fillStyle = "#86847e"; gc.fillRect(A.x - 24, A.z - 34, 30, 68); // apron round the terminal
        gc.fillStyle = "#55524e"; gc.fillRect(A.x + 8, A.z - 75, 12, 150);
        gc.fillStyle = "#6a665f"; gc.fillRect(A.x - 4, A.z - 40, 12, 80);
        gc.fillStyle = "rgba(255,255,255,.6)"; for (let z = A.z - 70; z < A.z + 70; z += 8) gc.fillRect(A.x + 13.6, z, 0.8, 4); }
      gc.fillStyle = "#7fa05c"; shapePath(gc, { t: "rect", x: -60, z: -80, w: 64, d: 64 });
      gc.fillStyle = "#d9d2c4"; [
        { t: "rect", x: -52, z: 102, w: 34, d: 26 }, { t: "rect", x: 42, z: 118, w: 26, d: 26 }, { t: "rect", x: 182, z: 44, w: 28, d: 26 },
        { t: "circle", x: 100, z: 126, r: 12 }, { t: "circle", x: 88, z: 4, r: 12 },
        { t: "rect", x: 160, z: 84, w: 46, d: 26 }, { t: "rect", x: 70, z: 207, w: 44, d: 12 },
      ].forEach((s) => shapePath(gc, s));
      gc.fillStyle = "#7c9b5a"; shapePath(gc, { t: "rect", x: -10, z: 130, w: 36, d: 22 }); // Curzon Hall lawns
      gc.fillStyle = "#4a4743"; for (let k = -2; k <= 2; k++) gc.fillRect(140, 84 + k * 3.2 - 0.6, 42, 1.2); // Kamalapur platforms' tracks
      gc.fillStyle = "#7c9b5a"; shapePath(gc, { t: "rect", x: 10, z: 205, w: 30, d: 10 }); shapePath(gc, { t: "rect", x: -122, z: 186, w: 54, d: 40 });

    } else if (layer === "top") {
      gc.fillStyle = "#a9533e"; shapePath(gc, { t: "rect", x: -60, z: -37, w: 64, d: 14 }); // Sangsad South Plaza, red brick

    }
  },

  landmarks({ THREE, M, mat, add, box, lm, scene, flood, maskAt, beaconMat, hjLights, stadium }, { SITES, HJ }) {
    const beamWash = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x222222, toneMapped: false });
    const sangsadFans = [];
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


    return { waveFlag, plane, sangsadFans, lampMat };
  },

  tags: (SITES, { DISTRICTS }) => [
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
  ],

  areaWhy: {
    dhanmondi: "Leafy, near the lake, good schools", mirpur: "Close to Metro stations", uttara: "Planned sectors, Metro to Motijheel",
    gulshan: "Diplomatic zone, top of the budget", banani: "Busy, pricey, close to everything", bashundhara: "Newer blocks, wide roads",
    tejgaon: "Central, mixed commercial", mohammadpur: "Good value, lots of families", motijheel: "Mostly offices", olddhaka: "Historic lanes, tight plots",
    badda: "Good value, growing fast", jatrabari: "Affordable, busy junction",
    mohakhali: "Offices, hospitals, the flyover", rampura: "Busy, central, near Hatirjheel", aftabnagar: "Newer blocks near East West University",
    khilgaon: "Family streets, good value", banasree: "Planned blocks, quiet streets past the khal", diabari: "Open, green, by the Metro depot", purbachal: "Wide roads toward Purbachal",
  },
};
