import { useEffect, useRef } from 'react';
import type { Game } from '../game/game';
import { BLOCKS, ROUND, RX0, RX1, RZ0, RZ1, SINK, BIN } from '../game/world/room';

const W = 186, H = Math.round((W * (RZ1 - RZ0)) / (RX1 - RX0));
const X = (x: number) => ((x - RX0) / (RX1 - RX0)) * W;
const Y = (z: number) => ((z - RZ0) / (RZ1 - RZ0)) * H;

/** Top-down minimap so the last sock never hides forever. */
export function Radar({ game }: { game: Game }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext('2d')!;
    const k = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * k; c.height = H * k;
    const draw = () => {
      if (!game.mess) return;
      const r = game.radar(), t = performance.now();
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,246,230,0.9)'; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(13,10,20,0.16)';
      for (const [x0, x1, z0, z1] of BLOCKS) g.fillRect(X(x0), Y(z0), X(x1) - X(x0), Y(z1) - Y(z0));
      for (const [x, z, q] of ROUND) { g.beginPath(); g.arc(X(x), Y(z), q * 15, 0, 7); g.fill(); }
      const dot = (x: number, z: number, rad: number, fill: string, line = true) => { g.beginPath(); g.arc(X(x), Y(z), rad, 0, 7); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = 1.2; g.strokeStyle = '#0d0a14'; g.stroke(); } };
      for (const [x, z, s] of r.stains) dot(x, z, s * 9, 'rgba(150,74,32,0.75)', false);
      g.font = '11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('🗑️', X(BIN.x), Y(BIN.z) + 3);
      if (r.dishes > 0) { g.save(); if (t % 900 < 450) { dot(SINK.x, SINK.z + 0.2, 8, '#8fd0ff'); } g.fillText('🍽️', X(SINK.x), Y(SINK.z) + 4); g.restore(); }
      for (const [x, z] of r.items) dot(x, z, 2.4, '#ffffff');
      for (const [x, z, big] of r.bunnies) dot(x, z, big ? 5 : 2.8, '#8d6bb0');
      for (const [x, z, king] of r.enemies) dot(x, z, king ? 6.5 : 3.4, t % 400 < 200 ? '#ff2e3c' : '#ff7a3a');
      for (const [x, z] of r.pickups) dot(x, z, 2, '#ffd426');
      if (r.mom) { dot(r.mom[0], r.mom[1], 7, '#ff5fa0'); g.fillText('👩', X(r.mom[0]), Y(r.mom[1])); }
      const fusion=game.fusion;if(fusion?.active&&fusion.robot.visible){const v=fusion.robot.position;dot(v.x,v.z,3,'#22baa0');}
      if(fusion?.order&&!game.hud.s.sideJob){const o=fusion.order;dot(o.x,o.z,6,'#ffb32d');g.fillStyle='#201824';g.fillText('!',X(o.x),Y(o.z)+.5);}
      if(fusion?.web.mesh.visible){const w=fusion.web.mesh.position;g.fillStyle='#dfd9ff';g.fillText('⌃',X(w.x),Y(w.z)+2);}
      const [hx, hz, yaw] = r.hero;
      g.save(); g.translate(X(hx), Y(hz)); g.rotate(Math.PI - yaw);
      g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(0, 2); g.lineTo(-5, 5); g.closePath();
      g.fillStyle = '#ffd426'; g.strokeStyle = '#0d0a14'; g.lineWidth = 2; g.stroke(); g.fill(); g.restore();
    };
    draw();
    const id = window.setInterval(draw, 100);
    return () => window.clearInterval(id);
  }, [game]);
  return <canvas ref={ref} aria-label="Bản đồ căn hộ" className="border-[3px] border-ink shadow-[4px_4px_0_#0d0a14]" style={{ width: "100%", height: "auto", aspectRatio: W+"/"+H }} />;
}

/** Arrows to the last few bits of mess (and over the sink while dishes remain). */
export function Markers({ game }: { game: Game }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    const pool: HTMLSpanElement[] = [];
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('span');
      s.className = 'absolute grid place-items-center font-extrabold';
      s.style.display = 'none';
      host.append(s); pool.push(s);
    }
    const bars: HTMLSpanElement[] = [];
    for (let i = 0; i < 12; i++) { const s = document.createElement('span'); s.style.cssText = 'position:absolute;left:0;top:0;display:none;width:40px;height:7px;border:2px solid #0d0a14;background:rgba(13,10,20,.55)'; s.innerHTML = '<i style="display:block;height:100%;background:#ff2e3c"></i>'; host.append(s); bars.push(s); }
    let raf = 0, frame = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (frame++ % 3 || !game.mess) return;
      const r = game.radar(), s = game.hud.s;
      const targets: { x: number; y: number; z: number; icon: string;order?:boolean }[] = [];
      const remaining = r.items.length + r.stains.length + r.bunnies.length + r.enemies.length;
      if (s.phase === 'play') {
        const o=game.fusion?.order;if(o&&!s.sideJob&&!s.motherCall)targets.push({x:o.x,y:1.53,z:o.z,icon:'⭐',order:true});
        if (remaining <= 10 || (s.time <= 15 && remaining <= 24)) {
          for (const [x, z] of r.items) targets.push({ x, y: 0.4, z, icon: '' });
          for (const [x, z] of r.stains) targets.push({ x, y: 0.2, z, icon: '' });
          for (const [x, z] of r.bunnies) targets.push({ x, y: 0.6, z, icon: '' });
          for (const [x, z] of r.enemies) targets.push({ x, y: 1, z, icon: '👾' });
        }
        if (r.dishes > 0) targets.push({ x: SINK.x, y: 2.25, z: SINK.z, icon: '🍽️' });
      }
      const W0 = host.clientWidth, H0 = host.clientHeight, t = performance.now();
      const hurt = s.phase === 'play' ? r.enemies.filter((e) => !e[2] && e[3] < 1) : [];
      bars.forEach((b, i) => {
        const e = hurt[i];
        if (!e) { b.style.display = 'none'; return; }
        const p = game.project(e[0], e[4], e[1]);
        b.style.display = 'block';
        b.style.transform = `translate(${p.x * W0 - 20}px, ${p.y * H0}px)`;
        (b.firstChild as HTMLElement).style.width = `${Math.max(0, e[3]) * 100}%`;
      });
      pool.forEach((el, i) => {
        const m = targets[i];
        if (!m) { el.style.display = 'none'; return; }
        const p = game.project(m.x, m.y, m.z);
        let px = p.x * W0, py = p.y * H0;
        const off = p.behind || px < 20 || px > W0 - 20 || py < 70 || py > H0 - 20;
        el.style.display = 'grid';
        if (off) {
          let dx = px - W0 / 2, dy = py - H0 / 2;
          if (p.behind) { dx = -dx; dy = Math.abs(dy) + 200; }
          const k = Math.min((W0 / 2 - 34) / Math.abs(dx || 1), (H0 / 2 - 90) / Math.abs(dy || 1));
          px = W0 / 2 + dx * k; py = H0 / 2 + dy * k;
          const ang = Math.atan2(dy, dx);
          el.innerHTML = `<i style="display:block;width:0;height:0;border-top:11px solid transparent;border-bottom:11px solid transparent;border-left:18px solid #ffd426;filter:drop-shadow(0 0 1px #0d0a14) drop-shadow(0 0 1px #0d0a14) drop-shadow(1px 1px 0 #0d0a14);transform:rotate(${ang}rad)"></i>`;
        } else {
          const bob = Math.sin(t * 0.008 + i) * 4;
          py += bob - 16;
          el.innerHTML = m.order? `<div class="comic-world-order"><b>${game.fusion.order?.tag??''}</b><i><span style="width:${Math.min(100,game.fusion.held/Math.max(.01,game.fusion.order?.hold??1)*100)}%"></span></i><small>${Math.ceil(game.fusion.left)}s · ĐỨNG YÊN</small></div>` : m.icon
            ? `<span style="font-size:20px;background:#fff6e6;border:3px solid #0d0a14;border-radius:999px;width:34px;height:34px;display:grid;place-items:center;box-shadow:2px 2px 0 #0d0a14">${m.icon}</span>`
            : `<i style="display:block;width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:13px solid #ffd426;filter:drop-shadow(0 0 1px #0d0a14) drop-shadow(1px 1px 0 #0d0a14)"></i>`;
        }
        el.style.transform = `translate(${px}px, ${py}px) translate(-50%, -50%)`;
        el.style.left = '0'; el.style.top = '0';
      });
    };
    loop();
    return () => { cancelAnimationFrame(raf); host.replaceChildren(); };
  }, [game]);
  return <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />;
}
