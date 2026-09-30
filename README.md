# BashaScan — landing page (Next.js)

A scroll-driven landing page over a procedurally generated, tilt-shift miniature of Dhaka.

```bash
npm install
npm run dev      # http://localhost:3000  (use -- -p 3100 if 3000 is taken)
npm run build
```

Deploy: `npx vercel` from this folder.

## Where things live

| What | File |
| --- | --- |
| Brand name, contact details, all copy (matches, perks, FAQ) | `lib/content.ts` |
| Page sections | `app/page.tsx` |
| Fonts, metadata, theme-before-paint script | `app/layout.tsx` |
| Styles | `app/globals.css` |
| Sign-up form (tabs, validation, success) | `components/JoinForm.tsx` |
| Claimed-places count shared by forms, meters and the 3D engine | `lib/claim-store.ts` |
| 3D Dhaka engine (Three.js + Lenis), loaded client-side only | `lib/city/engine.js`, mounted by `components/CityStage.tsx` |

Inside `lib/city/engine.js`:
- Map (rivers, lakes, parks, roads, Metro line): `WATER`, `PARKS`, `ROADS`, `METRO`
- Landmarks: search for "Jatiya Sangsad", "Shaheed Minar", "Smriti Soudho", "Ahsan Manzil", "Lalbagh", "Baitul Mukarram"
- Neighbourhoods and building heights: `DISTRICTS`
- Scroll camera path: `measure()` → `anchors`

The sign-up forms are front-end only: a valid form shows the success state and lights flat 38, but nothing is sent.
Hook a real endpoint into `submit` in `components/JoinForm.tsx`.

`_static/` holds the original no-build version for reference; it isn't part of the app.
