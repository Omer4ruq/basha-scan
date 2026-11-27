# Agent profile

- **Product:** BashaScan landing page — a scroll-driven 3D miniature of Dhaka (three.js) that narrows the city to three matching flats, plus a founding-100 sign-up.
- **Stage (level):** L1 — pre-launch demo / waitlist page (unconfirmed; ask before treating as L2+).
- **Flags:** ui public render
- **Stack:** Next.js 16 (App Router), React 19, three 0.186, lenis. No backend; sign-ups stored client-side (`lib/claim-store.ts`).
- **Source dirs:** app components lib
- **Commands:** `npm run dev` · `npm run build` · `npm run lint` · typecheck `npx tsc --noEmit`
- **Key files:** `lib/city/engine.js` (scene, scroll story, camera, labels) · `app/globals.css` · `app/page.tsx` · `lib/content.ts`
- **Conventions:** the camera follows scroll via anchor poses in `measure()`; `oy` in a pose shifts the framing on phones so the subject clears the text panels. Labels avoid every element listed in `keepOut`. The matches section is a tour: per match, a landmark shot (`SHOT`/`lp`) then the flat framed with that landmark (`TOUR`/`fp`). Buildings never change shape in the shader; the filter only greys/darkens them. At night window lights stay on for ruled-out buildings (they only dim). Main roads must never cross a `KEEP` landmark plot: the engine logs `city: road N runs through…` in the console if one does. The "Fly to" chips (`exploreAreas` in `lib/content.ts`) take over the camera until the visitor scrolls or presses Esc.
