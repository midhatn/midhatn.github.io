import { useEffect, useRef } from 'react';
import { Icon, useClock } from './Chrome';
import { site } from '../data/site';

export default function Finale() {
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
  return (
    <>
      <section id="contact" className="contact" aria-labelledby="contact-title">
        <div className="contact__glow" aria-hidden="true" />
        <div className="contact__rings" aria-hidden="true"><i /><i /><i /><i /><span>MN</span></div>
        <div className="contact__inner container">
          <div className="contact__top">
            <p className="eyebrow eyebrow--gold">05 / Signal</p>
            <p className="contact__status"><i /> {site.status}</p>
          </div>
          <div className="contact__big">
            <h2 id="contact-title" className="contact__title">Have a hard problem?<br /><em className="serif">Go deeper.</em></h2>
            <p className="contact__lede">I&apos;m always up for a conversation about silicon, systems, proofs, or a problem that lives below the abstraction layer. The fastest route is a DM on LinkedIn or X — or open an issue on GitHub.</p>
            <div className="contact__actions">
              <a href={linkedin.href} target="_blank" rel="noreferrer noopener" className="btn btn--primary"><span>Message on LinkedIn</span><span className="btn__arrow"><Icon name="arrow" size={15} /></span></a>
              <a href={x.href} target="_blank" rel="noreferrer noopener" className="btn btn--ghost"><span>DM on X</span><span className="btn__arrow"><Icon name="arrow" size={15} /></span></a>
              <button className="btn btn--ghost" onClick={() => (window as Window & { __openTerminal?: () => void }).__openTerminal?.()}><Icon name="terminal" size={15} /><span>Open the shell</span></button>
            </div>
          </div>
          <div className="contact__links">
            {site.socials.map((s, i) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer noopener" className="contact-card">
                <span className="contact-card__no">0{i + 1}</span>
                <span className="contact-card__label">{s.label}</span>
                <span className="contact-card__handle">{s.handle}</span>
                <span className="contact-card__arrow"><Icon name="arrow" size={16} /></span>
              </a>
            ))}
          </div>
        </div>
        <footer className="footer container">
          <div className="footer__left">
            <span className="footer__mark" aria-hidden="true">MN</span>
            <div><strong>{site.name}</strong><span>Bare Metal — portfolio 2026</span></div>
          </div>
          <div className="footer__mid">
            <span>Built from scratch with Three.js, React &amp; Lenis. No templates. No page builders. No CUDA.</span>
            <span>Project figures are quoted from public READMEs; benchmarks are author-measured.</span>
          </div>
          <div className="footer__right">
            <span className="footer__time"><i /> {site.location} · {time || '--:--'} {site.timezoneLabel}</span>
            <button className="footer__top" onClick={backTop}>Back to top <span><Icon name="up" size={13} /></span></button>
          </div>
        </footer>
      </section>
      <div className="scroll-progress" aria-hidden="true"><span ref={barRef} /></div>
    </>
  );
}
