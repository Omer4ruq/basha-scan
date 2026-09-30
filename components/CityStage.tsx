"use client";

import { useEffect } from "react";

// Fixed WebGL stage behind the page. The engine is loaded only in the browser.
export default function CityStage() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/city/engine").then(({ startCity }) => {
      if (!cancelled) stop = startCity();
    });
    return () => { cancelled = true; stop?.(); };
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
