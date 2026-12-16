import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Chrome';
import { site } from '../data/site';
import { archive, archiveCategories } from '../data/archive';
import type { ArchiveCategory } from '../data/archive';
import avatar from '../assets/avatar.jpg';

const timeline = [
  { year: '2018', title: 'First commit', text: 'GitHub account created. The habit of building in public starts here.' },
  { year: '2019', title: 'Learning the web', text: 'General Assembly Software Engineering Immersive (Misk/GA) and Draper University Hero Training — plus GA-2048, Boring, Speech2Speech and Cafex.' },
  { year: '2021–22', title: 'Fab & field', text: 'TCAD R&D at TRYSL TECH in Thuwal — semiconductor process development, acting team lead — and mentoring an ISEF 2022 winner on software-defined radio.' },
  { year: '2022–26', title: 'C3 systems', text: 'Electronics engineer at Advanced Electronics Support Services Co. (AESSCO) in Jeddah, working on command-and-control systems for four years, until September 2026.' },
  { year: '2026', title: 'The bare-metal run', text: 'M.Sc. at Umm Al-Qura University. Phoenix on AMD NPUs, SDR/DSP, a Lean 4 formalization of Erdős #415, Quantum Metal Palace, voltasm, Harmony.' },
];

const now = [
  { label: 'Studying', value: 'M.Sc. Computer Engineering', sub: 'Umm Al-Qura University, Makkah · since Aug 2026' },
  { label: 'Experience', value: 'Electronics & Systems Engineer', sub: 'AESSCO — C3 systems (2022–2026) · TRYSL TECH — TCAD R&D (2021–2022)' },
  { label: 'Building', value: 'Harmony + the bare-metal LLM stack', sub: '55.48B parameters on a phone NPU; pure-assembly inference on V100s' },
  { label: 'Open to', value: 'Research & hard systems problems', sub: 'Collaborations, gnarly performance work, and good arguments' },
];

const interests = ['Quantum computing', 'Computational physics', 'Nanofabrication', 'RF & SDR', 'Mission-critical comms', 'XAI', 'Deep learning', 'Electronics', 'Software engineering', 'Technical project delivery'];

export default function Editorial() {
  const [filter, setFilter] = useState<'All' | ArchiveCategory>('All');
  const [hovered, setHovered] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const list = useMemo(() => (filter === 'All' ? archive : archive.filter((a) => a.category === filter)), [filter]);
  const preview = list[Math.min(list.length - 1, Math.max(0, hovered))] ?? archive[0];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }, { rootMargin: '22% 0px 22% 0px', threshold: 0.01 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [filter]);

  return (
    <div ref={rootRef}>
      <section id="archive" className="paper" aria-labelledby="archive-title">
        <div className="paper__texture" aria-hidden="true" />
        <div className="container">
          <div className="paper__head" data-reveal>
            <div className="paper__topline">
              <p className="eyebrow eyebrow--paper">03 / The Archive</p>
              <span className="paper__folio">FOLIO 03 — 04 &nbsp;·&nbsp; {String(archive.length).padStart(2, '0')} ENTRIES</span>
            </div>
            <div className="paper__headrow">
              <h2 id="archive-title" className="paper__title">Everything else<br />I&apos;ve <em className="serif">shipped.</em></h2>
              <div className="paper__headside">
                <p>Side quests, foundations and earlier lives. The projects that didn&apos;t fit into six chapters — but still taught me how to build.</p>
                <div className="paper__stats">
                  <span><strong>26</strong> built from scratch</span>
                  <span><strong>210</strong> public repos</span>
                  <span><strong>184</strong> forks explored</span>
                </div>
              </div>
            </div>
          </div>

          <div className="archive__filters" role="tablist" aria-label="Filter archive by category" data-reveal>
            {archiveCategories.map((cat) => (
              <button key={cat} role="tab" aria-selected={filter === cat} className={'archive__filter' + (filter === cat ? ' is-active' : '')} onClick={() => { setFilter(cat); setHovered(0); }}>
                {cat}<span>{cat === 'All' ? archive.length : archive.filter((a) => a.category === cat).length}</span>
              </button>
            ))}
          </div>

          <div className="archive__layout">
            <ol className="archive__list" data-reveal onMouseLeave={() => setHovered(0)}>
              {list.map((a, i) => (
                <li key={a.name} className={'archive-row' + (preview && preview.name === a.name ? ' is-hot' : '')} style={{ '--row-accent': preview?.category === 'Web' ? '#bf4d28' : '#0b7287' } as React.CSSProperties} onMouseEnter={() => setHovered(i)}>
                  <a href={a.href} target="_blank" rel="noreferrer noopener" className="archive-row__link" onFocus={() => setHovered(i)}>
                    <span className="archive-row__idx">{String(i + 1).padStart(2, '0')}</span>
                    <span className="archive-row__main">
                      <span className="archive-row__top">
                        <span className="archive-row__name">{a.display}</span>
                        <span className="archive-row__cat">{a.category}</span>
                        <span className="archive-row__year">{a.year}</span>
                        <span className="archive-row__lang">{a.language}</span>
                      </span>
                      <span className="archive-row__desc">{a.description}</span>
                    </span>
                    <span className="archive-row__go"><Icon name="arrow" size={20} /></span>
                  </a>
                  {a.demo && (<a href={a.demo} target="_blank" rel="noreferrer noopener" className="archive-row__demo">Play the live demo <Icon name="arrow" size={10} /></a>)}
                </li>
              ))}
            </ol>
            <aside className="archive__preview" aria-hidden="true">
              <div className="aprev" key={preview?.name}>
                <div className="aprev__top"><span>{preview?.year}</span><span>{preview?.category} / {preview?.language}</span></div>
                <div className="aprev__glyph">{preview?.glyph}</div>
                <div className="aprev__body">
                  <h3>{preview?.display}</h3>
                  <p>{preview?.description}</p>
                  <div className="aprev__foot"><span>VIEW REPOSITORY</span><Icon name="arrow" size={14} /></div>
                </div>
                <div className="aprev__bar" />
              </div>
              <span className="archive__hint">Hover a row to inspect · click to open GitHub</span>
            </aside>
          </div>

          <div className="archive__foot" data-reveal>
            <span><i /> Every one of these was written from scratch. The rest are forks, kept as a reading list.</span>
            <a href={site.socials[0].href + '?tab=repositories'} target="_blank" rel="noreferrer noopener" className="paper-link">Browse all {site.socials[0].handle.slice(1)} repositories <Icon name="arrow" size={13} /></a>
          </div>
        </div>
      </section>

      <section id="about" className="paper paper--about" aria-labelledby="about-title">
        <div className="paper__texture" aria-hidden="true" />
        <div className="container">
          <div className="paper__head" data-reveal>
            <div className="paper__topline">
              <p className="eyebrow eyebrow--paper">04 / The Human</p>
              <span className="paper__folio">FOLIO 04 — BEHIND THE METAL</span>
            </div>
            <div className="paper__headrow">
              <h2 id="about-title" className="paper__title">Engineer by training.<br /><em className="serif">Curious by default.</em></h2>
              <div className="paper__headside">
                <p>I like problems that live where the documentation stops. And I like explaining them clearly, with the numbers attached.</p>
              </div>
            </div>
          </div>

          <div className="about__grid">
            <div className="about__left" data-reveal>
              <figure className="portrait">
                <div className="portrait__frame">
                  <img src={avatar} alt={'Illustrated portrait of ' + site.name} width={400} height={400} loading="lazy" />
                  <span className="portrait__scan" aria-hidden="true" />
                  <span className="portrait__tag">FIG. 00 — THE HUMAN</span>
                  <span className="portrait__corner portrait__corner--tl" aria-hidden="true" />
                  <span className="portrait__corner portrait__corner--br" aria-hidden="true" />
                </div>
                <figcaption><span>The illustrated edition.</span> The real one is usually staring at a disassembly.</figcaption>
              </figure>
              <div className="about__seal" aria-hidden="true">
                <svg viewBox="0 0 120 120"><defs><path id="sealPath" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" /></defs><text><textPath href="#sealPath">BARE METAL · FULL STACK · MAKKAH · RIYADH · </textPath></text></svg>
                <span>MN</span>
              </div>
              <div className="about__links">
                <span className="about__micro">ELSEWHERE</span>
                <a href="https://uqu.edu.sa/en/Profile/s44880028" target="_blank" rel="noreferrer noopener">Umm Al-Qura profile <Icon name="arrow" size={12} /></a>
                {site.socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer noopener">{s.label} <Icon name="arrow" size={12} /></a>)}
              </div>
            </div>
            <div className="about__right">
              <div className="about__bio" data-reveal>
                <p className="about__lead">I&apos;m a computer engineering master&apos;s student at Umm Al-Qura University in Makkah — and, until September 2026, an electronics engineer working on command-and-control (C3) systems at Advanced Electronics Support Services Co. (AESSCO) in Jeddah.</p>
                <p>Before that, I was in semiconductor R&amp;D at TRYSL TECH in Thuwal — TCAD process development and an acting team lead — and mentored an ISEF 2022 winner on software-defined radio. That hardware background is why my AI work starts at the silicon.</p>
                <p>My work sits where hardware, cryptography and AI meet. Lately that has meant writing Hexagon and Volta assembly for on-device LLM inference, mapping post-quantum cryptography onto AMD&apos;s XDNA NPUs, formalizing Erdős #415 in Lean 4, and building the tooling that lets quantum chip designers simulate what they fabricate.</p>
                <p>I work in public. Almost everything I ship is open source, with benchmarks, test logs and — when a result doesn&apos;t hold up — an audit left in the repo. The deeper I go, the more there is to build.</p>
              </div>

              <div className="now" data-reveal>
                <div className="about__microrow"><span className="about__micro">NOW — DEC 2026</span><span className="now__line" /></div>
                <div className="now__grid">
                  {now.map((n) => (
                    <div className="now__item" key={n.label}>
                      <span className="now__label">{n.label}</span>
                      <span className="now__value">{n.value}</span>
                      <span className="now__sub">{n.sub}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="about__cols">
                <div className="timeline" data-reveal>
                  <span className="about__micro">TRAJECTORY</span>
                  <ol>
                    {timeline.map((t) => (
                      <li key={t.year}>
                        <span className="timeline__year">{t.year}</span>
                        <div><strong>{t.title}</strong><p>{t.text}</p></div>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="interests" data-reveal>
                  <span className="about__micro">SIGNAL / INTERESTS</span>
                  <div className="interests__tags">
                    {interests.map((t) => <span key={t}>{t}</span>)}
                  </div>
                  <p className="about__note">From the bio I have kept since 2011: telecom, quantum computing, computational physics, electronics, nanofabrication, software engineering, XAI, deep learning. Today I would add RF &amp; SDR, mission-critical communications and technical project delivery.</p>
                  <div className="about__quote">
                    <p>&ldquo;The interesting work is always one layer deeper than the job description.&rdquo;</p>
                    <span>— a working principle</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
