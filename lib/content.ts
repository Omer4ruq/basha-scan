// Everything a new brand needs to change lives here.

export const brand = {
  name: "BashaScan",
  nameA: "Basha",
  nameB: "Scan",
  bn: "বাসা",
  legal: "BashaScan Ltd.",
  email: "hello@bashascan.com.bd",
  address: "Gulshan-2, Dhaka 1212",
  year: 2026,
  claimed: 37, // founding places already taken (out of 100)
};

export const meta = {
  title: `${brand.name} — Describe it once`,
  description:
    "AI property search for Bangladesh, Dhaka first. Describe the flat you want once, in your own words. BashaScan keeps checking every Dhaka listing and tells you when one fits.",
};

export const brief = {
  lead: "“I want",
  clauses: ["3 bedrooms,", "a lift and generator backup,", "under ৳1.5 crore,", "30 min to Motijheel by Metro,", "close to a good school.”"],
};

export const matches = [
  {
    img: "/img/dhanmondi.svg",
    alt: "Illustration of a cream apartment building with balconies on a leafy Dhanmondi road",
    score: 96,
    street: "Road 7A",
    area: "Dhanmondi",
    why: "3 bed · 1,650 sq ft · 2 schools within 1 km · lake-side walks",
    unsure: "whether a car park space is included.",
  },
  {
    img: "/img/mirpur.svg",
    alt: "Illustration of a pale green mid-rise block next to the elevated Metro line in Mirpur",
    score: 93,
    street: "Section 10",
    area: "Mirpur",
    why: "3 min walk to Mirpur-10 station · 22 min to Motijheel",
    unsure: "piped gas line, or cylinder only.",
  },
  {
    img: "/img/uttara.svg",
    alt: "Illustration of a tall terracotta apartment tower by a lake in Uttara",
    score: 91,
    street: "Sector 7",
    area: "Uttara",
    why: "One Metro line straight to Motijheel · lake view from the 8th floor",
    unsure: "the developer's hand-over date.",
  },
];

export const promoted = { score: 38, name: "Lakeview Towers", area: "Hatirjheel" };

export const perks = [
  ["First look at new listings.", "Matches reach you before they reach everyone else."],
  ["Priority matching.", "Tell us once what you need. We take it from there."],
  ["A say in the roadmap.", "Vote on features, try new tools early, talk to the team directly."],
  ["Members-only market notes.", "Short, plain briefings on prices across Dhaka's areas."],
  ["Referral rewards.", "Every founding member gets a personal invite code."],
];

export const faq = [
  [
    "How is this different from a normal property portal?",
    "On most portals you juggle filters and repeat the same search every few days. With BashaScan you write what you want in plain language, in English or Bangla, like \"2-bed flat in Bashundhara under ৳90 lakh with a lift\", and we keep running that search for you.",
  ],
  [
    "Which areas do you cover?",
    "We're starting with Dhaka: Dhanmondi, Gulshan, Banani, Uttara, Mirpur, Mohammadpur, Bashundhara and more. Chattogram is next. Founding members help choose what comes after.",
  ],
  [
    "Can I trust what the AI says about a flat?",
    "Every match shows why it was picked and what we still haven't confirmed, like gas connection or hand-over date. The original listing is always one tap away.",
  ],
  [
    "Do you cover rentals as well as buying?",
    "Yes. Tell us whether you want to rent or buy, and your budget in lakh, crore or monthly rent. The brief works the same way.",
  ],
  ["Will you call the agent or developer for me?", "No. We find the matches and explain them. You decide who to contact, and when."],
];

// "Explore Dhaka" chips: where the camera flies (map units), how far out (r), how high (el°) and from which side (az°)
export const exploreAreas = [
  { id: "sangsad", name: "Sangsad Bhaban", bn: "সংসদ ভবন", x: -60, z: -80, r: 150, el: 24, az: 20 },
  { id: "du", name: "Dhaka University", bn: "ঢাকা বিশ্ববিদ্যালয়", x: -25, z: 105, r: 150, el: 26, az: -10 },
  { id: "olddhaka", name: "Old Dhaka", bn: "পুরান ঢাকা", x: -40, z: 195, r: 190, el: 26, az: -15 },
  { id: "motijheel", name: "Motijheel", bn: "মতিঝিল", x: 115, z: 105, r: 150, el: 26, az: -30 },
  { id: "hatirjheel", name: "Hatirjheel", bn: "হাতিরঝিল", x: 112, z: -22, r: 175, el: 30, az: 10 },
  { id: "gulshan", name: "Gulshan & Banani", bn: "গুলশান ও বনানী", x: 130, z: -140, r: 190, el: 28, az: 10 },
  { id: "dhanmondi", name: "Dhanmondi", bn: "ধানমন্ডি", x: -110, z: 25, r: 150, el: 28, az: -20 },
  { id: "nsu", name: "Bashundhara · NSU", bn: "বসুন্ধরা", x: 262, z: -198, r: 150, el: 26, az: 10 },
  { id: "brac", name: "Badda · BRAC", bn: "বাড্ডা", x: 215, z: -25, r: 165, el: 28, az: -20 },
  { id: "ewu", name: "Aftabnagar · EWU", bn: "আফতাবনগর", x: 230, z: 0, r: 130, el: 26, az: 20 },
  { id: "karwan", name: "Karwan Bazar", bn: "কারওয়ান বাজার", x: -30, z: 28, r: 140, el: 26, az: 10 },
  { id: "rampura", name: "Rampura & Banasree", bn: "রামপুরা", x: 215, z: 35, r: 165, el: 28, az: -10 },
  { id: "kuril", name: "Kuril & Jamuna", bn: "কুড়িল", x: 200, z: -210, r: 165, el: 30, az: 15 },
  { id: "uttara", name: "Uttara & Airport", bn: "উত্তরা", x: 70, z: -400, r: 240, el: 26, az: 0 },
  { id: "mirpur", name: "Mirpur", bn: "মিরপুর", x: -160, z: -170, r: 170, el: 28, az: 10 },
  { id: "savar", name: "Savar Memorial", bn: "স্মৃতিসৌধ", x: -318, z: -58, r: 110, el: 20, az: 20 },
];

// The scroll fly-over after the founding building: each stop is an exploreAreas id
export const flyover = [
  { id: "hatirjheel", name: "Hatirjheel", bn: "হাতিরঝিল", line: "The lake, its loop roads and lit bridges, between Tejgaon and Rampura." },
  { id: "brac", name: "Badda · BRAC University", bn: "বাড্ডা", line: "The vertical campus: a park underneath, classrooms floating above." },
  { id: "ewu", name: "Aftabnagar · East West University", bn: "আফতাবনগর", line: "Newer blocks east of Rampura, out toward the Balu river." },
  { id: "nsu", name: "Bashundhara · North South University", bn: "বসুন্ধরা", line: "Wide planned roads and Dhaka's busiest private campus." },
];

// Chattogram's "Fly to" chips (map units: GEC Circle at 0,0, ~40 units per km, +z south)
export const chittagongAreas = [
  { id: "premier", name: "Premier University", bn: "প্রিমিয়ার", x: 32, z: 10, r: 95, el: 30, az: 200 }, // from O.R. Nizam Road, looking at the GEC gate
  { id: "premiereng", name: "Premier Engineering, Prabartak", bn: "প্রবর্তক", x: 54, z: -24, r: 72, el: 20, az: 165 }, // facing its front from O.R. Nizam Road
  { id: "premierlaw", name: "Premier Law, Hazari Lane", bn: "প্রিমিয়ার আইন", x: 90, z: 98, r: 64, el: 34, az: -40 }, // facing its glass front from the lane, over Pori Hill
  { id: "gec", name: "GEC & O.R. Nizam Rd", bn: "জিইসি", x: 15, z: 0, r: 160, el: 28, az: 10 },
  { id: "agrabad", name: "Agrabad", bn: "আগ্রাবাদ", x: -40, z: 150, r: 170, el: 28, az: 15 },
  { id: "kotwali", name: "Kotwali & Andarkilla", bn: "কোতোয়ালী", x: 60, z: 108, r: 150, el: 28, az: -10 },
  { id: "port", name: "Port & Karnaphuli", bn: "বন্দর", x: -10, z: 255, r: 170, el: 26, az: 40 },
  { id: "patenga", name: "Patenga Beach & Airport", bn: "পতেঙ্গা", x: -70, z: 500, r: 220, el: 26, az: 30 },
  { id: "station", name: "Station & Batali Hill", bn: "স্টেশন", x: 10, z: 95, r: 140, el: 26, az: 25 },
  { id: "shahamanat", name: "Shah Amanat Bridge", bn: "শাহ আমানত সেতু", x: 140, z: 95, r: 150, el: 24, az: -30 },
  { id: "foys", name: "Foy's Lake & Khulshi", bn: "ফয়েস লেক", x: -85, z: -40, r: 150, el: 28, az: 30 },
  { id: "cu", name: "University of Chittagong", bn: "চবি", x: -135, z: -470, r: 190, el: 30, az: 15 },
];
