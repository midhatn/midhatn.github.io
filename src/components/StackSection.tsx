import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { Icon } from './Chrome';
import { stackLayers } from '../data/projects';

export default function StackSection() {
  const [active, setActive] = useState(1);
  const [orbit, setOrbit] = useState({ rx: -16, ry: -27 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number; rx: number; ry: number; moved: boolean } | null>(null);
  const layer = stackLayers[active];

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = { x: e.clientX, y: e.clientY, rx: orbit.rx, ry: orbit.ry, moved: false };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    setOrbit({ rx: Math.max(-42, Math.min(18, d.rx - dy * 0.2)), ry: Math.max(-68, Math.min(28, d.ry + dx * 0.24)) });
  };
  const up = () => { dragRef.current = null; setDragging(false); };

  return (
    <section id="stack" className="stack" aria-labelledby="stack-title">
      <div className="stack__backdrop" aria-hidden="true"><span /><span /><span /></div>
      <div className="container stack__grid">
        <div className="stack__copy">
          <p className="eyebrow eyebrow--gold" data-reveal>01 / The Stack</p>
          <h2 id="stack-title" className="display-h2" data-reveal>Most engineers pick a layer. <em className="serif gold">I kept digging.</em></h2>
          <p className="section-lede" data-reveal>The interesting problems live at the seams — where a Keccak permutation meets an NPU, where an LLM meets a phone&apos;s memory bus, where a theorem meets a kernel. Five layers, one throughline: understand what is really happening underneath.</p>
          <div className="stack__layers" role="tablist" aria-label="Layers of the stack" data-reveal>
            {stackLayers.map((l, i) => {
              const isActive = i === active;
              return (
                <div className={'stack-row' + (isActive ? ' is-active' : '')} key={l.id} style={{ '--layer-accent': l.accent } as CSSProperties}>
                  <button id={'stack-tab-' + l.id} role="tab" aria-selected={isActive} aria-controls={'stack-panel-' + l.id} tabIndex={isActive ? 0 : -1} className="stack-row__btn" onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
                    <span className="stack-row__no">{l.no}</span>
                    <span className="stack-row__name">{l.name}</span>
                    <span className="stack-row__tag">{l.tagline}</span>
                    <span className="stack-row__plus" aria-hidden="true">{isActive ? '−' : '+'}</span>
                  </button>
                  <div id={'stack-panel-' + l.id} role="tabpanel" aria-labelledby={'stack-tab-' + l.id} className="stack-row__body" aria-hidden={!isActive}>
                    <div className="stack-row__inner">
                      <p>{l.description}</p>
                      <div className="stack-row__links">
                        {l.projectLabels.map((pl) => (
                          <a key={pl.label} href={pl.href} className="stack-pill">{pl.label} <Icon name="arrow" size={11} /></a>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="stack__visual" data-reveal="scale">
          <div
            className={'stack-stage' + (dragging ? ' is-dragging' : '')}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            style={{ '--rx': orbit.rx + 'deg', '--ry': orbit.ry + 'deg', '--accent': layer.accent } as CSSProperties}
            aria-label="Interactive exploded view of five wafer layers. Drag to orbit, or use the layer tabs on the left."
            role="img"
          >
            <div className="stack-stage__glow" aria-hidden="true" />
            <div className="stack-stage__grid" aria-hidden="true" />
            <div className="stack-rig" aria-hidden="true">
              <span className="stack-beam" />
              {stackLayers.map((l, i) => {
                const isActive = i === active;
                return (
                  <div
                    key={l.id}
                    className={'stack-plate' + (isActive ? ' is-active' : '')}
                    style={{ '--i': i, '--d': i - active, '--layer-accent': l.accent, '--dx': (i - active) * 20 + 'px', '--dy': (i - active) * -7 + 'px', '--dz': (i - active) * -118 + 'px', '--rot': (i - active) * 1.8 + 'deg' } as CSSProperties}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      if (!dragRef.current?.moved) { setActive(i); dragRef.current = null; setDragging(false); }
                    }}
                  >
                    <div className="stack-plate__top">
                      <span className="stack-plate__no">{l.no}</span>
                      <span className="stack-plate__glyph">{l.glyph}</span>
                    </div>
                    <div className="stack-plate__mid">
                      <span className="stack-plate__name">{l.short}</span>
                      <span className="stack-plate__sub">{l.name}</span>
                    </div>
                    <div className="stack-plate__base">
                      <span>LAYER {l.no} / 05</span>
                      <span>{isActive ? '● SELECTED' : 'STANDBY'}</span>
                      <span>MN—26</span>
                    </div>
                    <span className="stack-plate__scan" />
                  </div>
                );
              })}
            </div>
            <div className="stack-stage__labels" aria-hidden="true">
              <span className="stack-stage__label stack-stage__label--a">[ DRAG TO ORBIT ]</span>
              <span className="stack-stage__label stack-stage__label--b">EXPLODED VIEW · 5 LAYERS · REV 26</span>
              <span className="stack-stage__label stack-stage__label--c">SCALE 1:1 · SILICON / SOFTWARE</span>
            </div>
            <span className="stack-stage__corner stack-stage__corner--tl" aria-hidden="true" />
            <span className="stack-stage__corner stack-stage__corner--br" aria-hidden="true" />
          </div>
          <div className="stack__caption">
            <span><i style={{ background: layer.accent }} /> LAYER {layer.no} — {layer.name.toUpperCase()}</span>
            <button className="stack__reset" onClick={() => setOrbit({ rx: -16, ry: -27 })}>Reset view</button>
          </div>
        </div>
      </div>
    </section>
  );
}
