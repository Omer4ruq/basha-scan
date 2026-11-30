import CityStage from "@/components/CityStage";
import ThemeSwitch from "@/components/ThemeSwitch";
import CitySwitch from "@/components/CitySwitch";
import JoinForm from "@/components/JoinForm";
import FinalForm from "@/components/FinalForm";
import { Claimed, Meter } from "@/components/Claimed";
import { brand, brief, matches, promoted, perks, faq, exploreAreas, chittagongAreas, flyover } from "@/lib/content";

function Taka({ text }: { text: string }) {
  // Instrument Serif has no ৳ glyph: set it in the Bangla face
  const parts = text.split("৳");
  return <>{parts.map((p, i) => (i ? <span key={i}><span className="tk">৳</span>{p}</span> : p))}</>;
}

export default function Home() {
  const sentence = [brief.lead, ...brief.clauses].join(" ").replace(/[“”]/g, "");
  return (
    <>
      <a className="skip" href="#founding">Skip to sign-up</a>
      <CityStage />

      <header className="nav" id="nav">
        <a className="nav__logo" href="#top" aria-label={`${brand.name} home`}>
          <span className="logo__mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M5 27V14L16 5l11 9v13h-8v-7h-6v7Z" /><circle cx="22.5" cy="11" r="3.2" /></svg></span>
          <span className="logo__word">{brand.nameA}<b>{brand.nameB}</b></span>
          <span className="logo__bn" lang="bn">{brand.bn}</span>
        </a>
        <nav className="nav__links" aria-label="Main">
          <a href="#brief">How it finds</a>
          <a href="#matches">Matches</a>
          <a href="#fit">How it ranks</a>
          <a href="#faq">Questions</a>
        </nav>
        <CitySwitch />
        <ThemeSwitch />
        <a className="btn btn--amber btn--sm" href="#founding" aria-label="Join the first 100">Join<span className="hide-sm">&nbsp;the first 100</span></a>
      </header>

      <main id="top">
        {/* 1. Hero */}
        <section className="hero" id="hero" aria-labelledby="hero-title">
          <div className="hero__inner">
            <p className="hero__place"><span className="dot" /><span><span className="in-dhaka"><span className="when-dark">Dhaka, after maghrib.</span><span className="when-light">Dhaka, this morning.</span> Founding access is open.</span><span className="in-ctg">Chattogram preview: BashaScan comes here next. Scroll to return to Dhaka.</span></span></p>
            <h1 className="hero__title" id="hero-title">
              <span className="line"><span>Describe it once.</span></span>
              <span className="line"><span>We&apos;ll keep <em>looking.</em></span></span>
            </h1>
            <p className="hero__lede">Tell us the flat you want, in your own words. {brand.name} checks every Dhaka listing, every day, and lets you know the moment one fits.</p>
            <div className="hero__cta">
              <a className="btn btn--amber" href="#founding">Claim a free founding place</a>
              <Meter />
            </div>
          </div>
          <p className="hero__hint"><span className="hint__mouse" />Tap any building to scan it. Drag the map to look around (two fingers on a phone). Scroll, and watch Dhaka narrow down.</p>
          <nav className="explore" aria-label="Explore an area of Dhaka" hidden>
            <span className="explore__k">Fly to</span>
            {[["dhaka", exploreAreas], ["chittagong", chittagongAreas]].flatMap(([cityId, list]) => (list as typeof exploreAreas).map((a) => (
              <button className="chip" type="button" data-area={a.id} data-city={cityId as string} aria-pressed="false" key={`${cityId}-${a.id}`}>
                {a.name}<small lang="bn">{a.bn}</small>
              </button>
            )))}
            <span className="explore__hint">Scroll or press Esc to return</span>
          </nav>
        </section>

        {/* 2. Brief: the city filters itself clause by clause */}
        <section className="brief" id="brief" aria-labelledby="brief-title">
          <div className="brief__pin">
            <div className="brief__card">
              <h2 className="eyebrow" id="brief-title">One sentence. All of Dhaka, filtered.</h2>
              <p className="brief__sentence" aria-label={sentence}>
                <span className="q">{brief.lead}</span>{" "}
                {brief.clauses.map((c, i) => (
                  <span key={i}><span className="clause" data-i={i}><Taka text={c} /></span>{" "}</span>
                ))}
              </p>
              <div className="brief__count">
                <span className="count__n" id="count">0</span>
                <span className="count__l">buildings in this model<br />still in the running</span>
              </div>
              <ol className="brief__steps" aria-hidden="true">{brief.clauses.map((_, i) => <li key={i} />)}</ol>
            </div>
          </div>
        </section>

        {/* 3. Matches */}
        <section className="matches" id="matches" aria-labelledby="matches-title">
          <div className="matches__pin">
            <div className="matches__head">
              <h2 className="h2" id="matches-title">Three flats left. <em>Each one tells you why.</em></h2>
              <p className="sub">Every match arrives with a score, the reasons it made the cut, and what we haven&apos;t confirmed yet.</p>
            </div>
            <div className="cards">
              {matches.map((m, i) => (
                <article className="card" data-m={i} key={m.area}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- small inline SVG illustrations */}
                  <div className="card__img"><img src={m.img} alt={m.alt} width={480} height={300} loading="lazy" /></div>
                  <div className="card__body">
                    <p className="card__k">Match {i + 1} of {matches.length}</p>
                    <p className="card__score"><b data-to={m.score}>0</b>% match</p>
                    <h3 className="card__t">{m.street}, {m.area}</h3>
                    <p className="card__why">{m.why}</p>
                    <p className="card__unsure">Not yet confirmed: {m.unsure}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Ranking */}
        <section className="fit" id="fit" aria-labelledby="fit-title">
          <div className="fit__pin">
            <div className="fit__card">
              <h2 className="h2" id="fit-title">Ranked by fit. <em>Never by who paid.</em></h2>
              <p className="sub">On most portals the first result is whoever bought the top slot. Here the order comes only from how well a flat matches your brief. No one can pay to move up.</p>
              <ol className="rank" id="rank">
                <li className="rank__row is-promo" style={{ "--i": 0 } as React.CSSProperties}>
                  <span className="rank__pct">{promoted.score}%</span><span className="rank__name">{promoted.name}<small>{promoted.area}</small></span><span className="rank__tag">Paid placement</span>
                </li>
                {matches.map((m, i) => (
                  <li className="rank__row" key={m.area} style={{ "--i": i + 1 } as React.CSSProperties}>
                    <span className="rank__pct">{m.score}%</span><span className="rank__name">{m.street}<small>{m.area}</small></span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 5. Founding 100 */}
        <section className="founding" id="founding" aria-labelledby="founding-title">
          <div className="founding__head">
            <h2 className="h2" id="founding-title">One building, 100 flats. <em><Claimed /> lights already on.</em></h2>
            <p className="sub">The first 100 members join free. You get in before the wider market, and you help decide what property search in Dhaka should feel like.</p>
            <Meter />
          </div>
          <div className="founding__grid">
            <ul className="perks">{perks.map(([b, t]) => <li key={b}><b>{b}</b> {t}</li>)}</ul>
            <JoinForm />
          </div>
        </section>

        {/* 5b. Fly-over: the camera travels through the newer parts of the city */}
        <section className="tourx" id="tour" aria-labelledby="tour-title">
          <div className="tourx__pin">
            <div className="tourx__card">
              <h2 className="eyebrow" id="tour-title">Dhaka, area by area</h2>
              <ol className="tourx__stops">
                {flyover.map((s, i) => (
                  <li className="stop" data-stop={i} key={s.id}>
                    <p className="stop__name">{s.name}<small lang="bn">{s.bn}</small></p>
                    <p className="stop__line">{s.line}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 6. FAQ */}
        <section className="faq" id="faq" aria-labelledby="faq-title">
          <div className="faq__head">
            <h2 className="h2" id="faq-title">Questions, <em>answered.</em></h2>
            <p className="sub">Something else on your mind? <a href={`mailto:${brand.email}`}>{brand.email}</a></p>
          </div>
          <div className="faq__list">
            {faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>

        {/* 7. Final CTA */}
        <section className="final" id="final" aria-labelledby="final-title">
          <h2 className="final__t" id="final-title">Find your <em>basha</em>, in your own words.</h2>
          <FinalForm />
          <Meter />
        </section>
      </main>

      <footer className="foot" id="foot">
        <div className="foot__cols">
          <div><h3>Explore</h3><a href="#brief">How it finds</a><a href="#matches">Matches</a><a href="#fit">How it ranks</a></div>
          <div><h3>Join</h3><a href="#founding">Founding 100</a><a href="#founding" data-tab="tab-agent">For agents &amp; developers</a><a href="#faq">Questions</a></div>
          <div><h3>Say hello</h3><a href={`mailto:${brand.email}`}>{brand.email}</a><span>{brand.address}</span></div>
        </div>
        <p className="foot__big" aria-hidden="true">{brand.nameA}<b>{brand.nameB}</b></p>
        <div className="foot__base">
          <span>© {brand.year} {brand.legal}</span>
          <span><a href="#">Privacy</a> <a href="#">Terms</a> <a href="#top">Back to top</a></span>
        </div>
      </footer>
    </>
  );
}
