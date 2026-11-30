"use client";

import { useEffect } from "react";

// Fixed WebGL stage behind the page. The engine is loaded only in the browser.
// A "bs:city" event (from the city switch, or the engine sending you home) flies to another city:
// the camera rises out of this one, the stage fades through haze, and the next city is built and descended into.
export default function CityStage() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false, current = "dhaka", busy = false;
    const root = document.documentElement;
    const stage = document.querySelector(".stage");
    const start = (id: string, opts?: { arrive?: boolean }) =>
      import("@/lib/city/engine").then(({ startCity }) => { if (!cancelled) stop = startCity(id, opts); });
    root.dataset.city = current;
    start(current);

    const onCity = async (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id === current || busy) return;
      busy = true; current = id; root.dataset.city = id;
      window.dispatchEvent(new Event("bs:depart"));
      stage?.classList.add("is-travelling");
      await new Promise((r) => setTimeout(r, 900));
      stop?.(); stop = undefined;
      await start(id, { arrive: true });
      stage?.classList.remove("is-travelling");
      busy = false;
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
