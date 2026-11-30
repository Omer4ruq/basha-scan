"use client";

import { useEffect } from "react";

// Fixed WebGL stage behind the page. The engine is loaded only in the browser.
// A "bs:city" event (from the city switch, or the engine sending you home) flies to another city:
// the camera rises out of this one, the stage fades through haze, and the next city is built and descended into.
export default function CityStage() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false, current = "dhaka";
    const root = document.documentElement;
    const stage = document.querySelector(".stage");
    const start = (id: string, opts?: { arrive?: boolean }) =>
      import("@/lib/city/engine").then(({ startCity }) => { if (!cancelled) stop = startCity(id, opts); });
    root.dataset.city = current;
    // every switch waits for the one before it (including the first load), so two cities never run at once
    let queue: Promise<unknown> = start(current);

    const onCity = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      queue = queue.then(async () => {
        if (cancelled || id === current) return;
        current = id; root.dataset.city = id;
        window.dispatchEvent(new Event("bs:depart"));
        stage?.classList.add("is-travelling");
        await new Promise((r) => setTimeout(r, 900));
        stop?.(); stop = undefined;
        if (id !== "dhaka") window.scrollTo({ top: 0 }); // Chattogram is explored from the top of the page, where its chips are
        try { await start(id, { arrive: true }); } finally { stage?.classList.remove("is-travelling"); }
      }).catch((err) => console.warn("city switch failed:", err));
    };
    window.addEventListener("bs:city", onCity);
    return () => { cancelled = true; window.removeEventListener("bs:city", onCity); stop?.(); };
  }, []);

  return (
    <>
      <div className="stage" aria-hidden="true">
        <canvas id="city" />
        <div className="stage__poster" />
        <div className="stage__grain" />
      </div>
      <div className="tags" id="tags" aria-hidden="true" />
      <svg className="leader" id="leader" aria-hidden="true"><line x1="0" y1="0" x2="0" y2="0" /><circle r="4" /></svg>
      <div className="peek" id="peek" role="status" aria-live="polite" hidden>
        <button className="peek__x" type="button" aria-label="Close">×</button>
        <p className="peek__score"><span id="peekScore">0</span><small>%</small></p>
        <div>
          <p className="peek__title" id="peekTitle">Scanned</p>
          <p className="peek__why" id="peekWhy" />
          <p className="peek__unsure" id="peekUnsure" />
        </div>
      </div>
    </>
  );
}
