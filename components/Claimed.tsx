"use client";

import { useClaim } from "@/lib/claim-store";

export function Claimed() {
  return <b>{useClaim().claimed}</b>;
}

export function Meter() {
  const { claimed } = useClaim();
  return (
    <p className="meter">
      <span className="meter__bar"><i style={{ "--p": claimed / 100 } as React.CSSProperties} /></span>
      <span><b>{claimed}</b> of 100 places claimed</span>
    </p>
  );
}
