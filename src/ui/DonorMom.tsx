const INK = '#0d0a14', SKIN = '#f7c79c', HAIR = '#2c2029';

/* ------------------------------------------------------------------ the face */

const CURLS: [number, number, number][] = [];
for (let i = 0; i < 11; i++) { const a = Math.PI * (1.13 - i * 0.126); CURLS.push([Math.cos(a) * 39, -6 - Math.sin(a) * 37, 13]); }
for (let i = 0; i < 7; i++) { const a = Math.PI * (0.94 - i * 0.147); CURLS.push([Math.cos(a) * 25, -15 - Math.sin(a) * 26, 14.5]); }

const f1 = (n: number) => n.toFixed(1);
/** One number, from -1 (looking for the slipper) to 1 (telling the neighbours about you). */
const expr = (m: number) => {
  const g = Math.max(0, m), a = Math.max(0, -m), eye = 7.6 - a * 2.4;
  const brow = (s: number) => `M${s * 27} ${f1(-14 - g * 5 - a * 4)} Q${s * 17} ${f1(-20 - g * 5 + a * 2)} ${s * 7} ${f1(-14 - g * 2 + a * 9)}`;
  const lid = (s: number) => `M${s * 24} ${f1(-1 - a)} Q${s * 14} ${f1(-2 - eye)} ${s * 5} ${f1(-1 + a * 3)}`;
  return { bl: brow(-1), br: brow(1), ll: lid(-1), lr: lid(1), eye, mouth: `M-12 ${f1(24 - m * 3)} Q0 ${f1(24 + m * 9)} 12 ${f1(24 - m * 3)}`, happy: m > 0.6, grit: m < -0.62, blush: g > 0.35 ? 0.85 : 0, vein: a > 0.5 ? 1 : 0 };
};

type Bits = Record<string, SVGElement>;
const cache = new WeakMap<SVGGElement, Bits>();
/** Repaint an already mounted face. */
export function paintFace(g: SVGGElement, m: number, x: number, y: number) {
  let b = cache.get(g);
  if (!b) { b = {}; for (const e of g.querySelectorAll<SVGElement>('[data-k]')) b[e.dataset.k!] = e; cache.set(g, b); }
  const e = expr(m), on = (k: string, v: boolean) => { b![k].style.display = v ? '' : 'none'; };
  b.bl.setAttribute('d', e.bl); b.br.setAttribute('d', e.br); b.ll.setAttribute('d', e.ll); b.lr.setAttribute('d', e.lr); b.mouth.setAttribute('d', e.mouth);
  b.pupils.setAttribute('transform', `translate(${f1(x * 4.4)} ${f1(y * 2.6)})`); b.wl.setAttribute('ry', f1(e.eye)); b.wr.setAttribute('ry', f1(e.eye));
  on('open', !e.happy); on('happy', e.happy); on('grin', e.happy); on('grit', e.grit); on('mouth', !e.happy && !e.grit);
  b.blush.style.opacity = String(e.blush); b.vein.style.opacity = String(e.vein);
}

/** Draws around the origin, roughly 100 units tall. */
export function MomFace({ mood = 0, x = 0, y = 0, gRef }: { mood?: number; x?: number; y?: number; gRef?: React.Ref<SVGGElement> }) {
  const e = expr(mood), hide = (v: boolean) => ({ display: v ? undefined : 'none' });
  return (
    <g ref={gRef} strokeLinecap="round" strokeLinejoin="round">
      {CURLS.map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r + 2} fill={INK} stroke={INK} strokeWidth="5" />)}
      {[-1, 1].map((s) => <g key={s}><circle cx={s * 34} cy="8" r="7.5" fill={SKIN} stroke={INK} strokeWidth="3.6" /><circle cx={s * 36} cy="19" r="4" fill="#4fbf87" stroke={INK} strokeWidth="2.4" /></g>)}
      <path d="M-33-6C-36 22-20 43 0 44 20 43 36 22 33-6 30-26-30-26-33-6z" fill={SKIN} stroke={INK} strokeWidth="4.4" />
      <path d="M-29 18c6 14 18 21 29 22 11-1 23-8 29-22-4 12-16 18-29 18s-25-6-29-18z" fill="#e39f7b" />
      {CURLS.map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill={HAIR} />)}
      {CURLS.filter((_, i) => i % 2 === 0).map(([cx, cy, r], i) => <path key={i} d={`M${cx - r * 0.5} ${cy - r * 0.15}q${r * 0.45} ${-r * 0.6} ${r} ${-r * 0.1}`} stroke="#6d5663" strokeWidth="2.6" fill="none" />)}
      <g data-k="blush" style={{ opacity: e.blush }}><ellipse cx="-21" cy="13" rx="7" ry="4.2" fill="#ff8f80" /><ellipse cx="21" cy="13" rx="7" ry="4.2" fill="#ff8f80" /></g>
      <g data-k="open" style={hide(!e.happy)}>
        <ellipse data-k="wl" cx="-14" cy="0" rx="8.6" ry={e.eye} fill="#fff" /><ellipse data-k="wr" cx="14" cy="0" rx="8.6" ry={e.eye} fill="#fff" />
        <g data-k="pupils" transform={`translate(${x * 4.4} ${y * 2.6})`}><circle cx="-14" cy="0.6" r="3.9" fill="#4a2414" /><circle cx="14" cy="0.6" r="3.9" fill="#4a2414" /><circle cx="-12.7" cy="-0.9" r="1.3" fill="#fff" /><circle cx="15.3" cy="-0.9" r="1.3" fill="#fff" /></g>
        <path data-k="ll" d={e.ll} stroke={INK} strokeWidth="3.4" fill="none" /><path data-k="lr" d={e.lr} stroke={INK} strokeWidth="3.4" fill="none" />
      </g>
      <g data-k="happy" style={hide(e.happy)} stroke={INK} strokeWidth="4" fill="none"><path d="M-22 2q8-10 16 0" /><path d="M6 2q8-10 16 0" /></g>
      <path data-k="bl" d={e.bl} stroke={INK} strokeWidth="4.6" fill="none" /><path data-k="br" d={e.br} stroke={INK} strokeWidth="4.6" fill="none" />
      <path d="M-1 7q-5 6 2 7" stroke="#b86f55" strokeWidth="2.6" fill="none" />
      <path data-k="mouth" d={e.mouth} stroke={INK} strokeWidth="4" fill="none" style={hide(!e.happy && !e.grit)} />
      <path data-k="grin" d="M-14 20Q0 24 14 20 11 36 0 36-11 36-14 20z" fill="#9c2736" stroke={INK} strokeWidth="3.4" style={hide(e.happy)} />
      <g data-k="grit" style={hide(e.grit)}><path d="M-14 29Q0 16 14 29 0 34-14 29z" fill="#fffdf5" stroke={INK} strokeWidth="3.4" /><path d="M-6 23v8M0 21v11M6 23v8" stroke={INK} strokeWidth="1.8" /></g>
      <path data-k="vein" d="M20-34l5 5M31-34l-5 5M20-22l5-5M31-22l-5-5" stroke="#ff2e3c" strokeWidth="4" fill="none" style={{ opacity: e.vein }} />
    </g>
  );
}

/** Round portrait for messages. */
export const MomBadge = ({ mood = 0, className = 'size-12' }: { mood?: number; className?: string }) => (
  <span className={`block shrink-0 overflow-hidden rounded-full border-[3px] border-ink bg-glove ${className}`} role="img" aria-label="Mẹ"><svg viewBox="-54 -58 108 108" className="h-full w-full"><MomFace mood={mood} /></svg></span>
);

