"use client";

import { useEffect, useState } from "react";

const CITIES = [["dhaka", "Dhaka", "Dhaka"], ["chittagong", "Chattogram", "Ctg"]] as const;

// Dhaka | Chattogram: asks the stage to fly to the other city, and follows it when the engine sends you home
export default function CitySwitch() {
  const [city, setCity] = useState("dhaka");
  useEffect(() => {
    const follow = (e: Event) => setCity((e as CustomEvent<string>).detail);
    window.addEventListener("bs:city", follow);
    return () => window.removeEventListener("bs:city", follow);
  }, []);
  const go = (id: string) => window.dispatchEvent(new CustomEvent("bs:city", { detail: id }));
  return (
    <div className="cityswitch" role="group" aria-label="City">
      {CITIES.map(([id, name, short]) => (
        <button key={id} type="button" aria-pressed={city === id} aria-label={name} onClick={() => go(id)}>
          <span className="cs-full">{name}</span><span className="cs-short" aria-hidden="true">{short}</span>
        </button>
      ))}
    </div>
  );
}
