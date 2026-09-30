"use client";

import { useEffect, useRef, useState } from "react";
import { claim, useClaim } from "@/lib/claim-store";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
type Kind = "home" | "agent";

export default function JoinForm() {
  const { joined, draft } = useClaim();
  const [tab, setTab] = useState<Kind>("home");
  const [done, setDone] = useState(false);
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const [brief, setBrief] = useState<string | null>(null); // null = not edited, show the final-CTA draft
  const doneRef = useRef<HTMLDivElement>(null);
  const tabs = useRef<Record<Kind, HTMLButtonElement | null>>({ home: null, agent: null });

  // footer "For agents & developers" link opens the agent tab
  useEffect(() => {
    const open = () => setTab("agent");
    window.addEventListener("bs:agent-tab", open);
    return () => window.removeEventListener("bs:agent-tab", open);
  }, []);
  useEffect(() => { if (done) doneRef.current?.focus({ preventScroll: true }); }, [done]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const next: Record<string, boolean> = {};
    let first: HTMLInputElement | null = null;
    form.querySelectorAll<HTMLInputElement>("input[required]").forEach((inp) => {
      const isBad = inp.type === "email" ? !EMAIL.test(inp.value.trim()) : !inp.value.trim();
      next[inp.name] = isBad;
      if (isBad && !first) first = inp;
    });
    setBad(next);
    if (first) { (first as HTMLInputElement).focus(); return; }
    // Front-end concept: a valid form shows success. Wire a real endpoint here.
    setDone(true);
    claim();
  };

  const field = (name: string, label: React.ReactNode, err: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label className={"field" + (bad[name] ? " is-bad" : "")}>
      <span>{label}</span>
      <input name={name} required onInput={() => setBad((b) => ({ ...b, [name]: false }))} {...props} />
      <em className="field__err">{err}</em>
    </label>
  );

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next: Kind = tab === "home" ? "agent" : "home";
    setTab(next);
    tabs.current[next]?.focus();
  };

  if (done) {
    return (
      <div className="join" id="join">
        <div className="done" ref={doneRef} tabIndex={-1}>
          <p className="done__no">Flat 38</p>
          <p className="done__t">Your founding place is saved.</p>
          <p className="done__s">See that? Your light is on. We&apos;ll send one email when early access opens. Until then, we&apos;ll keep an eye on Dhaka for you.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="join" id="join">
      <div className="tabs" role="tablist" aria-label="Who are you?">
        {(["home", "agent"] as Kind[]).map((k) => (
          <button key={k} ref={(el) => { tabs.current[k] = el; }} className={"tab" + (tab === k ? " is-on" : "")} role="tab" id={`tab-${k}`}
            aria-controls={`panel-${k}`} aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)} onKeyDown={onKey}>
            {k === "home" ? "I'm looking for a home" : "I'm an agent or developer"}
          </button>
        ))}
      </div>

      {tab === "home" ? (
        <form className="form" id="panel-home" role="tabpanel" aria-labelledby="tab-home" noValidate onSubmit={submit}>
          {field("email", "Email address", "Enter an email address like name@example.com.", { type: "email", autoComplete: "email", placeholder: "name@example.com" })}
          <label className="field"><span>What are you looking for? <i>optional</i></span>
            <textarea name="brief" rows={2} value={brief ?? draft} onChange={(e) => setBrief(e.target.value)} placeholder="e.g. 3-bed in Dhanmondi or Lalmatia, under ৳1.8 crore, near a school" />
          </label>
          <button className="btn btn--amber btn--block" type="submit">{joined ? "Update my brief" : "Switch on the lights in flat 38"}</button>
          <p className="fine">We only email when something genuinely fits. Leave any time.</p>
        </form>
      ) : (
        <form className="form" id="panel-agent" role="tabpanel" aria-labelledby="tab-agent" noValidate onSubmit={submit}>
          <p className="offer">The first 100 agencies and developers list with <b>0% fees for 12 months</b>. Placement is never for sale.</p>
          <div className="field-row">
            {field("name", "Your name", "Enter your name.", { autoComplete: "name" })}
            {field("agency", "Company", "Enter your company's name.", { autoComplete: "organization" })}
          </div>
          {field("email", "Work email", "Enter a work email like rahim@developer.com.bd.", { type: "email", autoComplete: "email", placeholder: "rahim@developer.com.bd" })}
          <button className="btn btn--amber btn--block" type="submit">Request partner access</button>
          <p className="fine">Listings rank on fit only.</p>
        </form>
      )}
    </div>
  );
}
