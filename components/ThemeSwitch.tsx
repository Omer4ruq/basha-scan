"use client";

export default function ThemeSwitch() {
  const toggle = () => {
    const root = document.documentElement;
    const t = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "light" ? "#f4efe4" : "#0d1216");
    try { localStorage.setItem("bs-theme", t); } catch {}
  };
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
