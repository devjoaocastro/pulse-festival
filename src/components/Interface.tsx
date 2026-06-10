import { scrollToPage } from '../scrollBus'

function Marquee({ text, flow = false }: { text: string; flow?: boolean }) {
  const chunk = Array(6).fill(text).join('  ')
  return (
    <div className={`marquee ${flow ? 'marquee--flow' : ''}`} aria-hidden="true">
      <div className="marquee__track">
        <span>{chunk}</span>
        <span>{chunk}</span>
      </div>
    </div>
  )
}

const NIGHTS = [
  {
    id: '01',
    date: 'Fri · Aug 21',
    className: 'night--uv',
    headliner: 'KÆRN',
    acts: ['Acid Mireille', 'Subsolo', 'Polyrhythm Saints'],
  },
  {
    id: '02',
    date: 'Sat · Aug 22',
    className: 'night--magenta',
    headliner: 'Velvet Static',
    acts: ['Tagus Drift', 'NOVA CRUZ', 'Hertz Companion'],
  },
  {
    id: '03',
    date: 'Sun · Aug 23',
    className: 'night--laser',
    headliner: 'MONA RAY',
    acts: ['Bass Cathedral', 'Lúcia Volt', 'The Strobe Choir'],
  },
]

const HEADLINERS = NIGHTS.map((n) => n.headliner)
const ALL_ARTISTS = NIGHTS.flatMap((n) => [n.headliner, ...n.acts])

const STAGES = [
  {
    name: 'PULSE',
    kind: 'Main stage',
    capacity: '45,000',
    line: 'A 400-metre wall of Funktion-One stacks facing the river.',
    className: 'stage-card--uv',
  },
  {
    name: 'DRIFT',
    kind: 'Riverside',
    capacity: '12,000',
    line: 'Open-air sunset deck where house music slows the tide.',
    className: 'stage-card--magenta',
  },
  {
    name: 'VOID',
    kind: 'Warehouse',
    capacity: '6,000',
    line: 'Pitch-black concrete, one strobe, techno with no mercy.',
    className: 'stage-card--laser',
  },
]

const TILES = [
  {
    title: 'Camping',
    body: 'Riverside pitch with hot showers, phone lockers and a 24-hour bakery that never stops kneading.',
  },
  {
    title: 'Food Market',
    body: 'Forty Lisbon kitchens — bifanas at 4am, vegan ramen at sunrise, pastel de nata always.',
  },
  {
    title: 'Sunrise Yoga',
    body: 'Stretch out the bass with 7am flows on the east pier, soundtracked by ambient sets.',
  },
  {
    title: 'Silent Disco',
    body: 'Three channels, five hundred headphones, zero noise complaints. Open until the gulls wake.',
  },
]

const TIERS = [
  {
    name: 'DAY',
    price: '€59',
    perks: ['Any single night, all stages', 'Festival wristband', 'Re-entry until 02:00'],
    sold: 92,
    featured: false,
    subject: 'PULSE 2026 — Day ticket',
    cta: 'Buy Day',
  },
  {
    name: 'FULL PASS',
    price: '€129',
    perks: ['All three nights, all stages', 'Sunrise yoga + silent disco', 'Official 2026 lineup poster'],
    sold: null,
    featured: true,
    subject: 'PULSE 2026 — Full Pass',
    cta: 'Buy Full Pass',
  },
  {
    name: 'VIP PULSE',
    price: '€249',
    perks: ['Backstage river deck', 'Fast-lane entry, all gates', 'Mirror-ball lounge + lockers'],
    sold: null,
    featured: false,
    subject: 'PULSE 2026 — VIP Pulse',
    cta: 'Buy VIP',
  },
]

const INFO_LINKS = [
  { label: 'FAQ', href: 'mailto:info@pulse.fest?subject=FAQ' },
  { label: 'Accessibility', href: 'mailto:info@pulse.fest?subject=Accessibility' },
  { label: 'Safer Spaces', href: 'mailto:info@pulse.fest?subject=Safer%20Spaces' },
  { label: 'Refunds', href: 'mailto:tickets@pulse.fest?subject=Refunds' },
]

export default function Interface() {
  return (
    <div className="interface">
      {/* 0 — Hero */}
      <section className="section section--center section--hero">
        <p className="tagline">Electronic music festival · Lisbon</p>
        <h1 className="hero-title">
          Three nights.
          <br />
          One <em>pulse</em>.
        </h1>
        <p className="hero-sub">
          Aug 21–23, 2026 · Tejo Riverside — twelve artists, three stages, one river that never stops
          moving.
        </p>
        <button className="cta" onClick={() => scrollToPage(5)}>
          Get tickets ↓
        </button>
        <div className="scroll-hint">
          <span className="scroll-hint__line" />
          <span className="scroll-hint__label">scroll</span>
        </div>
      </section>

      {/* 1 — Manifesto */}
      <section className="section section--left" data-num="01">
        <p className="kicker">01 — Manifesto</p>
        <h2>
          The river remembers
          <br />
          every <em>bassline</em>.
        </h2>
        <p className="body">
          Since the first warehouse parties on the docks, the Tejo has carried low-end across the
          city at 3am. PULSE is three nights of giving it back — lasers off the water, kick drums in
          the tide, and a crowd that moves like one body.
        </p>
        <Marquee text="THREE NIGHTS — ONE PULSE — TEJO RIVERSIDE —" />
      </section>

      {/* 2 — Lineup */}
      <section className="section section--top" data-num="02">
        <p className="kicker">02 — Lineup</p>
        <div className="lineup">
          {NIGHTS.map((n) => (
            <div key={n.id} className={`night ${n.className}`}>
              <p className="night__tag">
                Night {n.id} · {n.date}
              </p>
              <button className="artist artist--hl">{n.headliner}</button>
              {n.acts.map((a) => (
                <button key={a} className="artist">
                  {a}
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="hint">→ hover the names</p>
      </section>

      {/* 3 — Stages */}
      <section className="section section--top" data-num="03">
        <p className="kicker">03 — Stages</p>
        <h2>
          Pick your <em>frequency</em>.
        </h2>
        <div className="stages">
          {STAGES.map((s) => (
            <article key={s.name} className={`stage-card ${s.className}`}>
              <h3>{s.name}</h3>
              <p className="stage-card__meta">
                {s.kind} · {s.capacity} capacity
              </p>
              <p className="stage-card__line">{s.line}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 4 — Experience */}
      <section className="section section--top" data-num="04">
        <p className="kicker">04 — Experience</p>
        <h2>
          More than the <em>music</em>.
        </h2>
        <div className="tiles">
          {TILES.map((t) => (
            <article key={t.title} className="tile">
              <h3>{t.title}</h3>
              <p>{t.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 5 — Tickets */}
      <section className="section section--top" data-num="05">
        <p className="kicker">05 — Tickets</p>
        <h2>
          Claim your <em>nights</em>.
        </h2>
        <div className="tiers">
          {TIERS.map((t) => (
            <article key={t.name} className={`tier ${t.featured ? 'tier--featured' : ''}`}>
              {t.featured && <span className="tier__flag">Most wanted</span>}
              <h3>{t.name}</h3>
              <p className="tier__price">{t.price}</p>
              <ul>
                {t.perks.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              {t.sold !== null && (
                <div className="tier__sold">
                  <div className="tier__bar">
                    <i style={{ width: `${t.sold}%` }} />
                  </div>
                  <span className="tier__soldnote">{t.sold}% sold — almost gone</span>
                </div>
              )}
              <a className="buy" href={`mailto:tickets@pulse.fest?subject=${encodeURIComponent(t.subject)}`}>
                {t.cta}
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* 6 — Footer (lineup-poster style) */}
      <section className="section section--footer">
        <p className="poster" aria-label="Full lineup">
          {ALL_ARTISTS.map((a, i) => (
            <span key={a}>
              <span className={HEADLINERS.includes(a) ? 'poster__hl' : 'poster__act'}>{a}</span>
              {i < ALL_ARTISTS.length - 1 && <span className="poster__sep"> ✶ </span>}
            </span>
          ))}
        </p>

        <Marquee flow text="SEE YOU AT THE RIVER — " />

        <p className="partners">TEJO SOUND · CÂMARA LX · NEON BREW</p>

        <nav className="microlinks">
          {INFO_LINKS.map((l) => (
            <a key={l.label} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>

        <div className="giant" aria-hidden="true">
          PULSE
        </div>

        <div className="bottombar">
          <span>© PULSE Festival 2026 · Lisboa</span>
          <a href="mailto:hello@pulse.fest">hello@pulse.fest</a>
        </div>
      </section>
    </div>
  )
}
