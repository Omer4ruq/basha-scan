"use client";

import { useEffect, useRef } from "react";

const CYCLE_SECS = 120; // while you stay on the page, the city passes from day to night (and back) this often

function setTheme(t: string, save: boolean) {
  const root = document.documentElement;
  root.dataset.theme = t;
  document.getElementById("themeBtn")?.setAttribute("aria-checked", String(t === "light"));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", t === "light" ? "#f4efe4" : "#0d1216");
  if (save) try { localStorage.setItem("bs-theme", t); } catch {}
}
const flip = (save: boolean) => setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light", save);

export default function ThemeSwitch() {
  const secs = useRef(0);
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || "dark", false); // sync aria-checked with the saved theme
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // counts only while the tab is visible; the automatic change isn't remembered
    const id = setInterval(() => { if (!document.hidden && ++secs.current >= CYCLE_SECS) { secs.current = 0; flip(false); } }, 1000);
    return () => clearInterval(id);
  }, []);
  const toggle = () => { secs.current = 0; flip(true); };
  return (
    <button className="switch" id="themeBtn" type="button" role="switch" aria-checked="false" aria-label="Daytime Dhaka" onClick={toggle} suppressHydrationWarning>
      <span className="switch__track" aria-hidden="true">
        <span className="switch__knob">
          <svg className="i-moon" viewBox="0 0 24 24"><path d="M20.3 14.6A8.5 8.5 0 0 1 9.4 3.7a8.5 8.5 0 1 0 10.9 10.9Z" /></svg>
          <svg className="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" /></svg>
        </span>
      </span>
    </button>
  );
}
