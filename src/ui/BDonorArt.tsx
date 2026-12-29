import type {CSSProperties} from 'react';
const INK='#0d0a14';
/** Health, as every Vietnamese child understands it. */
export const Butt = ({ ok, className, style }: { ok: boolean; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 44 38" className={className} style={style} aria-hidden>
    <path d="M22 7C12 1 3 9 3 20s8 16 16 14c2-.4 3-1.600 3-3 0 1.400 1 2.600 3 3 8 2 16-3 16-14S32 1 22 7z" fill={ok ? '#3f5be0' : '#ff7a6b'} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    {ok ? <><path d="M22 9v19" stroke={INK} strokeWidth="2.600" strokeLinecap="round" /><path d="M7 14c-1 5 0 10 3 14M37 14c1 5 0 10-3 14" stroke="#fff6e6" strokeWidth="2.600" fill="none" strokeLinecap="round" /></>
      : <><path d="M22 9v19" stroke="#c23a3a" strokeWidth="2.400" strokeLinecap="round" /><g transform="rotate(-24 22 19)"><rect x="7" y="15" width="30" height="9" rx="4" fill="#ffe3b8" stroke={INK} strokeWidth="2.200" /><path d="M18 17.500v4M22 17.500v4M26 17.500v4" stroke="#b98a58" strokeWidth="1.600" /></g></>}
  </svg>
);

const BODY = 'M24 32h48c5 0 8 3 9 8l6 34c1 6-2 9-8 9H17c-6 0-9-3-8-9l6-34c1-5 4-8 9-8z';
/** The rage gauge is a glass kettle with a temper. */
export function Kettle({ k, hot }: { k: number; hot: boolean }) {
  const y = 82 - k * 0.46, mad = k / 100;
  return (
    <svg viewBox="-6 -8 118 100" className="block h-full w-full overflow-visible" aria-hidden>
      <defs><clipPath id="kettle"><path d={BODY} /></clipPath></defs>
      {hot && [0, 1, 2].map((i) => <circle key={i} cx={102 + i * 3} cy={22 - i * 9} r={5 + i * 3} fill="#fff6e6" stroke={INK} strokeWidth="3" style={{ animation: `steam .7s ${i * 0.18}s infinite ease-out`, transformOrigin: '100px 26px' }} />)}
      <path d="M18 40C-4 36-4 72 14 74" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" /><path d="M18 40C-4 36-4 72 14 74" fill="none" stroke="#ff2e3c" strokeWidth="6" strokeLinecap="round" />
      <path d="M78 46c10-3 10-15 22-19l5 8c-9 4-7 20-21 26z" fill="#d9e2f2" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d={BODY} fill="#2c2346" />
      <g clipPath="url(#kettle)">
        <g style={{ transform: `translateY(${y}px)`, transition: 'transform .25s ease-out' }}><path d="M-60 0q12-6 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0v90H-60z" fill={hot ? '#ffd426' : mad > 0.6 ? '#ff6a2e' : '#ff3b46'} style={{ animation: `slosh ${hot ? 0.5 : 1.6}s linear infinite` }} /></g>
        {k > 30 && [0, 1, 2, 3].map((i) => <circle key={i} cx={26 + i * 15} cy="82" r={2 + (i % 2) * 1.500} fill="rgba(255,255,255,.75)" style={{ animation: `bubble ${1.200 - mad * 0.7}s ${i * 0.17}s infinite` }} />)}
      </g>
      <path d="M22 40c-3 8-5 18-6 28" stroke="rgba(255,255,255,.55)" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d={BODY} fill="none" stroke={INK} strokeWidth="5" />
      {/* face */}
      {[1, -1].map((s) => <g key={s} transform={`translate(${48 + s * 13} 57)`}><circle r="7" fill="#fff" stroke={INK} strokeWidth="2.500" /><circle cx={-s * 1.500} cy="1" r={hot ? 1.800 : 3} fill={hot ? '#ff2e3c' : INK} /><path d="M-9 -9H9" stroke={INK} strokeWidth="4" strokeLinecap="round" transform={`rotate(${s * (mad * 34 - 6)}) translate(0 ${mad * 2.500})`} /></g>)}
      <path d={hot ? 'M37 74l5-5 6 5 6-5 5 5' : mad > 0.5 ? 'M40 73q8-6 16 0' : 'M42 71h12'} fill="none" stroke={INK} strokeWidth="3.400" strokeLinecap="round" strokeLinejoin="round" />
      <g style={{ animation: hot ? 'lid .16s infinite' : undefined, transformOrigin: '48px 28px' }}><path d="M26 32h44l-5-11H31z" fill="#ff2e3c" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><circle cx="48" cy="15" r="5.500" fill="#ffd426" stroke={INK} strokeWidth="4" /></g>
    </svg>
  );
}

