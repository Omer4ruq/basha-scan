# BashaScan — landing page

Static site (no build step): `index.html`, `style.css`, `main.js`, `img/`, `favicon.svg`.

- Run locally: `python3 -m http.server 5173`, then open http://localhost:5173
- Deploy: `npx vercel` from this folder (static project, no framework)

The miniature Dhaka is generated at runtime in `main.js` (Three.js from cdnjs):
- Map layout (rivers, lakes, parks, roads, Metro line): `WATER`, `PARKS`, `ROADS`, `METRO` inside `buildCity()`
- Landmarks: search for the comments "Jatiya Sangsad", "Shaheed Minar", "Smriti Soudho", "Ahsan Manzil", "Lalbagh", "Baitul Mukarram"…
- Neighbourhoods and building heights: `DISTRICTS`
- Scroll camera path: `measure()` → `anchors`

Brand name, copy and contact details live in `index.html`. The sign-up forms are front-end only: they validate and show the success state, but nothing is sent yet.
