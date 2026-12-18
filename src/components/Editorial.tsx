import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './Chrome';
import { site } from '../data/site';
import { archiveCategories } from '../data/archive';
import type { ArchiveCategory } from '../data/archive';
import { useI18n } from '../i18n';
import avatar from '../assets/avatar.jpg';

export default function Editorial() {
  const { ui, content, fmt } = useI18n();
  const archive = content.archive;
  const [filter, setFilter] = useState<'All' | ArchiveCategory>('All');
  const [hovered, setHovered] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const list = useMemo(() => (filter === 'All' ? archive : archive.filter((a) => a.category === filter)), [filter, archive]);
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
  }, [filter, archive]);

  const catLabel = (c: string) => ui.archive.categories[c] ?? c;
  const bio = ui.about;

  return (
    <div ref={rootRef}>
      <section id="archive" className="paper" aria-labelledby="archive-title">
        <div className="paper__texture" aria-hidden="true" />
        <div className="container">
          <div className="paper__head" data-reveal>
            <div className="paper__topline">
              <p className="eyebrow eyebrow--paper">{ui.archive.eyebrow}</p>
              <span className="paper__folio">{ui.archive.folio}</span>
            </div>
            <div className="paper__headrow">
              <h2 id="archive-title" className="paper__title">{ui.archive.title1}<br />{ui.archive.title2} <em className="serif">{ui.archive.titleAccent}</em></h2>
              <div className="paper__headside">
                <p>{ui.archive.sideIntro}</p>
                <div className="paper__stats">
                  <span><strong>26</strong> {ui.archive.stats.built}</span>
                  <span><strong>210</strong> {ui.archive.stats.publicRepos}</span>
                  <span><strong>184</strong> {ui.archive.stats.forks}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="archive__filters" role="tablist" aria-label={ui.archive.filtersAria} data-reveal>
            {archiveCategories.map((cat) => (
              <button key={cat} role="tab" aria-selected={filter === cat} className={'archive__filter' + (filter === cat ? ' is-active' : '')} onClick={() => { setFilter(cat); setHovered(0); }}>
                {catLabel(cat)}<span>{cat === 'All' ? archive.length : archive.filter((a) => a.category === cat).length}</span>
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
                        <span className="archive-row__cat">{catLabel(a.category)}</span>
                        <span className="archive-row__year">{a.year}</span>
                        <span className="archive-row__lang">{a.language}</span>
                      </span>
                      <span className="archive-row__desc">{a.description}</span>
                    </span>
                    <span className="archive-row__go"><Icon name="arrow" size={20} /></span>
                  </a>
                  {a.demo && (<a href={a.demo} target="_blank" rel="noreferrer noopener" className="archive-row__demo">{ui.archive.demo} <Icon name="arrow" size={10} /></a>)}
                </li>
              ))}
            </ol>
            <aside className="archive__preview" aria-hidden="true" aria-label={ui.archive.previewAria}>
              <div className="aprev" key={preview?.name}>
                <div className="aprev__top"><span>{preview?.year}</span><span>{catLabel(preview?.category ?? '')} / {preview?.language}</span></div>
                <div className="aprev__glyph">{preview?.glyph}</div>
                <div className="aprev__body">
                  <h3>{preview?.display}</h3>
                  <p>{preview?.description}</p>
                  <div className="aprev__foot"><span>{ui.archive.viewRepo}</span><Icon name="arrow" size={14} /></div>
                </div>
                <div className="aprev__bar" />
              </div>
              <span className="archive__hint">{ui.archive.hint}</span>
            </aside>
          </div>

          <div className="archive__foot" data-reveal>
            <span><i /> {ui.archive.footNote}</span>
            <a href={site.socials[0].href + '?tab=repositories'} target="_blank" rel="noreferrer noopener" className="paper-link">{fmt(ui.archive.browse, { login: site.socials[0].handle.slice(1) })} <Icon name="arrow" size={13} /></a>
          </div>
        </div>
      </section>

      <section id="about" className="paper paper--about" aria-labelledby="about-title">
        <div className="paper__texture" aria-hidden="true" />
        <div className="container">
          <div className="paper__head" data-reveal>
            <div className="paper__topline">
              <p className="eyebrow eyebrow--paper">{bio.eyebrow}</p>
              <span className="paper__folio">{bio.folio}</span>
            </div>
            <div className="paper__headrow">
              <h2 id="about-title" className="paper__title">{bio.title1}<br /><em className="serif">{bio.title2}</em></h2>
              <div className="paper__headside">
                <p>{bio.sideIntro}</p>
              </div>
            </div>
          </div>

          <div className="about__grid">
            <div className="about__left" data-reveal>
              <figure className="portrait">
                <div className="portrait__frame">
                  <img src={avatar} alt={bio.portraitAlt} width={400} height={400} loading="lazy" />
                  <span className="portrait__scan" aria-hidden="true" />
                  <span className="portrait__tag">{bio.portraitTag}</span>
                  <span className="portrait__corner portrait__corner--tl" aria-hidden="true" />
                  <span className="portrait__corner portrait__corner--br" aria-hidden="true" />
                </div>
                <figcaption><span>{bio.captionLead}</span>{bio.captionRest}</figcaption>
              </figure>
              <div className="about__seal" aria-hidden="true">
                <svg viewBox="0 0 120 120"><defs><path id="sealPath" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" /></defs><text><textPath href="#sealPath">BARE METAL · FULL STACK · MAKKAH · JEDDAH · </textPath></text></svg>
                <span>MN</span>
              </div>
              <div className="about__links">
                <span className="about__micro">{bio.elsewhere}</span>
                <a href="https://uqu.edu.sa/en/Profile/s44880028" target="_blank" rel="noreferrer noopener">{bio.uqu} <Icon name="arrow" size={12} /></a>
                {site.socials.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer noopener">{s.label} <Icon name="arrow" size={12} /></a>)}
              </div>
            </div>
            <div className="about__right">
              <div className="about__bio" data-reveal>
                <p className="about__lead">{bio.lead}</p>
                <p>{bio.p1}</p>
                <p>{bio.p2}</p>
                <p>{bio.p3}</p>
              </div>

              <div className="now" data-reveal>
                <div className="about__microrow"><span className="about__micro">{bio.nowLabel}</span><span className="now__line" /></div>
                <div className="now__grid">
                  {bio.now.map((n) => (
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
                  <span className="about__micro">{bio.trajectory}</span>
                  <ol>
                    {bio.timeline.map((t) => (
                      <li key={t.year}>
                        <span className="timeline__year">{t.year}</span>
                        <div><strong>{t.title}</strong><p>{t.text}</p></div>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="interests" data-reveal>
                  <span className="about__micro">{bio.signal}</span>
                  <div className="interests__tags">
                    {bio.interests.map((t) => <span key={t}>{t}</span>)}
                  </div>
                  <p className="about__note">{bio.note}</p>
                  <div className="about__quote">
                    <p>{bio.quote}</p>
                    <span>{bio.quoteBy}</span>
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
