import { useEffect, useRef } from 'react';
import { Icon, useClock } from './Chrome';
import VisitorCounter from './VisitorCounter';
import { site } from '../data/site';
import { useI18n } from '../i18n';

export default function Finale() {
  const { ui, locale } = useI18n();
  const time = useClock();
  const barRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.transform = 'scaleY(' + p + ')';
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const linkedin = site.socials.find((s) => s.label === 'LinkedIn') ?? site.socials[0];
  const x = site.socials.find((s) => s.label === 'X / Twitter') ?? site.socials[0];
  const backTop = () => { (window as Window & { __scrollToY?: (y: number) => void }).__scrollToY?.(0); };
  const location = locale === 'ar' ? ui.contact.timezone : site.location;
  return (
    <>
      <section id="contact" className="contact" aria-labelledby="contact-title">
        <div className="contact__glow" aria-hidden="true" />
        <div className="contact__rings" aria-hidden="true"><i /><i /><i /><i /><span>MN</span></div>
        <div className="contact__inner container">
          <div className="contact__top">
            <p className="eyebrow eyebrow--gold">{ui.contact.eyebrow}</p>
            <p className="contact__status"><i /> {ui.contact.status}</p>
          </div>
          <div className="contact__big">
            <h2 id="contact-title" className="contact__title">{ui.contact.title1}<br /><em className="serif">{ui.contact.title2}</em></h2>
            <p className="contact__lede">{ui.contact.lede}</p>
            <div className="contact__actions">
              <a href={linkedin.href} target="_blank" rel="noreferrer noopener" className="btn btn--primary"><span>{ui.contact.linkedin}</span><span className="btn__arrow"><Icon name="arrow" size={15} /></span></a>
              <a href={x.href} target="_blank" rel="noreferrer noopener" className="btn btn--ghost"><span>{ui.contact.x}</span><span className="btn__arrow"><Icon name="arrow" size={15} /></span></a>
              <button className="btn btn--ghost" onClick={() => (window as Window & { __openTerminal?: () => void }).__openTerminal?.()}><Icon name="terminal" size={15} /><span>{ui.contact.shell}</span></button>
            </div>
          </div>
          <div className="contact__links">
            {site.socials.map((s, i) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer noopener" className="contact-card">
                <span className="contact-card__no">0{i + 1}</span>
                <span className="contact-card__label">{s.label}</span>
                <bdi className="contact-card__handle">{s.handle}</bdi>
                <span className="contact-card__arrow"><Icon name="arrow" size={16} /></span>
              </a>
            ))}
          </div>
        </div>
        <footer className="footer container">
          <div className="footer__left">
            <span className="footer__mark" aria-hidden="true">MN</span>
            <div><strong>{site.name}</strong><span>{ui.contact.footerNote}</span></div>
          </div>
          <div className="footer__mid">
            <span>{ui.contact.footerBuilt}</span>
            <span>{ui.contact.footerFigures}</span>
          </div>
          <div className="footer__right">
            <span className="footer__time"><i /> {location} · {time || '--:--'} {site.timezoneLabel}</span>
            <button className="footer__top" onClick={backTop}>{ui.contact.backTop} <span><Icon name="up" size={13} /></span></button>
          </div>
          <VisitorCounter label={ui.contact.footerVisitors} note={ui.contact.footerVisitorsNote} />
        </footer>
      </section>
      <div className="scroll-progress" aria-hidden="true"><span ref={barRef} /></div>
    </>
  );
}
