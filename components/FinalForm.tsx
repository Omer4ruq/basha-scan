"use client";

import { setDraft } from "@/lib/claim-store";

export default function FinalForm() {
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    document.querySelector<HTMLAnchorElement>('.final__form a[href="#founding"]')?.click();
  };
  return (
    <form className="final__form" noValidate onSubmit={go}>
      <label className="sr" htmlFor="finalBrief">Describe the home you want</label>
      <input id="finalBrief" placeholder="Describe the home you want…" onChange={(e) => setDraft(e.target.value)} />
      <a className="btn btn--amber" href="#founding">Claim my place</a>
    </form>
  );
}
