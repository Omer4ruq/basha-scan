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
