import React from "react";
import type { Med, Slot } from "./data";

export const F = "#194C3D";
const P: Record<string, string> = {
  settings:"M10 2h4l.6 2.6 2 .9 2.3-1.3 2.2 3.6-2 1.8v4.7l2 1.8-2.2 3.6-2.3-1.3-2 .9L14 22h-4l-.6-2.7-2-.9-2.3 1.3-2.2-3.6 2-1.8V9.6l-2-1.8 2.2-3.6 2.3 1.3 2-.9z M8.5 12a3.5 3.5 0 107 0 3.5 3.5 0 10-7 0",
  doc:"M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6 M9 16h4",plus:"M12 5v14M5 12h14",cross:"M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",phone:"M4 3h4l2 5-3 2a16 16 0 007 7l2-3 5 2v4q0 2-4 1Q4 18 3 6Q3 3 4 3Z",edit:"M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4",
  speaker: "M4 9v6h4l5 4V5L8 9H4z M16.5 9a4 4 0 010 6 M19 6.5a8 8 0 010 11",
  check: "M4 12.5l5 5L20 6.5", x: "M6 6l12 12M18 6L6 18", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7",
  play: "M8 5v14l11-7z", pause: "M8 5v14M16 5v14", replay: "M4 5v5h5 M5.6 15a8 8 0 100-6",
  camera: "M3 8h4l2-3h6l2 3h4v11H3z M12 11a3.5 3.5 0 100 7 3.5 3.5 0 000-7z",
  home: "M3 11l9-8 9 8v10h-6v-6H9v6H3z", clock: "M12 3a9 9 0 100 18 9 9 0 000-18z M12 7v5l3 2",
  cabinet: "M8 3h8v3H8z M7 6h10v15H7z M7 11h10", help: "M12 4.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7z M5 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5 M17.5 3v4 M15.5 5h4",
  mic: "M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3z M6 11a6 6 0 0012 0 M12 17v4",
  image: "M3 4h18v16H3z M8 10a1.5 1.5 0 100-3 M3 17l5-5 4 4 3-3 6 6", rotate: "M20 12a8 8 0 11-3-6.2 M20 3v5h-5",
  crop: "M6 2v16h16 M2 6h16v16", shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  warn: "M12 3l10 18H2z M12 10v5 M12 18v.5", bell: "M6 17v-6a6 6 0 0112 0v6l2 2H4z M10 21h4",
  zoom: "M11 4a7 7 0 100 14 7 7 0 000-14z M16 16l5 5 M8 11h6 M11 8v6", flash: "M13 2L5 14h6l-1 8 8-12h-6z",
  dash: "M6 12h12", heart: "M12 20s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 9c0 6-8 11-8 11z",
  plant: "M12 21v-9 M12 12c-5 0-6-4-6-7 5 0 6 3 6 7z M12 14c4 0 6-3 6-6-4 0-6 2-6 6z",
  slow: "M6 7l5 5-5 5 M13 7l5 5-5 5", fast: "M4 7l5 5-5 5 M10 7l5 5-5 5 M16 7l5 5-5 5", norm: "M9 7l5 5-5 5",
  link: "M10 14a4 4 0 005.6 0l3-3a4 4 0 00-5.6-5.6l-1 1 M14 10a4 4 0 00-5.6 0l-3 3a4 4 0 005.6 5.6l1-1",
  moon: "M20 14A8 8 0 1110 4a6.5 6.5 0 0010 10z", sun: "M12 8a4 4 0 100 8 4 4 0 000-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2",
};
const FILLED = new Set(["play", "flash", "heart"]);
export function Ic({ n, s = 28, c = "currentColor", w = 2.4 }: { n: string; s?: number; c?: string; w?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={FILLED.has(n) ? c : "none"} stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={P[n] || ""} />
    </svg>
  );
}

export function Sym({ k, s = 48 }: { k: string; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden>
      {k === "flower" && <g>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={24 + 12 * Math.cos((a * Math.PI) / 180)} cy={24 + 12 * Math.sin((a * Math.PI) / 180)} r="8.5" fill="#F2C230" />)}<circle cx="24" cy="24" r="6.5" fill="#E8872B" /></g>}
      {k === "leaf" && <g><path d="M8 40C6 18 22 6 42 6c2 22-8 34-30 34z" fill="#3FA568" /><path d="M10 38L32 16" stroke="#E6F5EA" strokeWidth="2.5" strokeLinecap="round" /></g>}
      {k === "star" && <polygon points="24,3 30,18 46,19 34,29.5 38,45 24,36.5 10,45 14,29.5 2,19 18,18" fill="#8B6FD6" strokeLinejoin="round" stroke="#8B6FD6" strokeWidth="3" />}
      {k === "butterfly" && <g><ellipse cx="14" cy="17" rx="11" ry="12" fill="#4A90D9" /><ellipse cx="34" cy="17" rx="11" ry="12" fill="#4A90D9" /><ellipse cx="16" cy="33" rx="8" ry="9" fill="#7DB5EA" /><ellipse cx="32" cy="33" rx="8" ry="9" fill="#7DB5EA" /><rect x="22" y="10" width="4" height="32" rx="2" fill="#194C3D" /><circle cx="13" cy="16" r="3.5" fill="#fff" opacity=".8" /><circle cx="35" cy="16" r="3.5" fill="#fff" opacity=".8" /></g>}
      {k === "circle" && <g><circle cx="24" cy="24" r="20" fill="#F08A24" /><circle cx="24" cy="24" r="10" fill="none" stroke="#fff" strokeWidth="4" /></g>}
    </svg>
  );
}

export function Pack({ m, s = 120 }: { m: Med; s?: number }) {
  const sticker = (
    <g><circle cx="88" cy="112" r="20" fill="#fff" stroke={m.color} strokeWidth="3" /><svg x="73" y="97" width="30" height="30" viewBox="0 0 48 48"><g><Sym k={m.sym} s={48} /></g></svg></g>
  );
  return (
    <svg width={s * 0.8} height={s} viewBox="0 0 120 150" aria-hidden>
      <ellipse cx="60" cy="142" rx="46" ry="6" fill="#000" opacity=".12" />
      {m.form === "liquid" ? (
        <g>
          <rect x="44" y="6" width="32" height="18" rx="5" fill={m.color} />
          <path d="M40 30a10 10 0 0110-8h20a10 10 0 0110 8l8 14v86a10 10 0 01-10 10H42a10 10 0 01-10-10V44z" fill="#F4F1E8" stroke="#D9D4C4" strokeWidth="2" />
          <path d="M32 70h56v50H32z" fill="#fff" /><rect x="40" y="78" width="40" height="6" rx="3" fill="#E5E2D8" /><rect x="40" y="90" width="30" height="6" rx="3" fill="#E5E2D8" />
          <path d="M33 128v4a10 10 0 0010 10h34a10 10 0 0010-10v-4z" fill={m.color} opacity=".35" />
          <g transform="translate(-4,-14)">{sticker}</g>
        </g>
      ) : (
        <g>
          <rect x="14" y="20" width="92" height="118" rx="12" fill="#fff" stroke="#E3DFD2" strokeWidth="2" />
          <path d="M14 32a12 12 0 0112-12h68a12 12 0 0112 12v16H14z" fill={m.color} />
          {[0, 1, 2].map((i) => <rect key={i} x="26" y={60 + i * 12} width={[60, 46, 54][i]} height="6" rx="3" fill="#E5E2D8" />)}
          {m.form === "tablet" ? [0, 1, 2].map((i) => <circle key={i} cx={30 + i * 16} cy="118" r="6" fill="#EDEAE0" stroke="#D9D4C4" />) : [0, 1].map((i) => <rect key={i} x={24 + i * 24} y="112" width="20" height="10" rx="5" fill="#EDEAE0" stroke="#D9D4C4" />)}
          {sticker}
        </g>
      )}
    </svg>
  );
}

export function Dose({ m, s = 56, n }: { m: Med; s?: number; n?: number }) {
  const q = n ?? m.n;
  if (m.form === "liquid") {
    const level = 18 + q * 16;
    return (
      <svg width={s * 1.1} height={s * 1.2} viewBox="0 0 66 72" aria-hidden>
        <path d="M8 8h50l-6 56a4 4 0 01-4 4H18a4 4 0 01-4-4z" fill="#fff" stroke="#9BC4E0" strokeWidth="3" />
        <path d={`M${13 + (level < 40 ? 0 : 0)} ${68 - level}h40l-3.4 ${level - 4}a4 4 0 01-4 4H20a4 4 0 01-4-4z`} fill={m.color} opacity=".8" />
        {[22, 34, 46].map((y) => <line key={y} x1="10" x2="22" y1={y} y2={y} stroke="#9BC4E0" strokeWidth="3" strokeLinecap="round" />)}
      </svg>
    );
  }
  const w = q * 46 + 6;
  return (
    <svg width={(s * w) / 56} height={s} viewBox={`0 0 ${w} 56`} aria-hidden>
      {Array.from({ length: q }).map((_, i) => {
        const x = 26 + i * 46;
        return m.form === "tablet" ? (
          <g key={i}><ellipse cx={x} cy="32" rx="19" ry="17" fill="#000" opacity=".1" /><circle cx={x} cy="28" r="19" fill="#fff" stroke="#E3DFD2" strokeWidth="2" /><path d={`M${x - 14} 28h28`} stroke="#D9D4C4" strokeWidth="3" strokeLinecap="round" /></g>
        ) : (
          <g key={i} transform={`rotate(-30 ${x} 28)`}><rect x={x - 21} y="16" width="42" height="24" rx="12" fill="#fff" /><path d={`M${x} 16h-9a12 12 0 000 24h9z`} fill={m.color} /><rect x={x - 21} y="16" width="42" height="24" rx="12" fill="none" stroke="#00000018" strokeWidth="2" /></g>
        );
      })}
    </svg>
  );
}

export function Meal({ s = 64 }: { s?: number }) {
  return (
    <svg width={s * 1.1} height={s} viewBox="0 0 80 70" aria-hidden>
      {[28, 40, 52].map((x, i) => <path key={x} className="anim-steam" style={{ animationDelay: `${i * 0.5}s` }} d={`M${x} 14q-5-5 0-10`} stroke="#9AA" strokeWidth="3" fill="none" strokeLinecap="round" />)}
      <path d="M12 34a28 22 0 0156 0z" fill="#fff" stroke="#E3DFD2" strokeWidth="2" />
      <circle cx="30" cy="26" r="3" fill="#7BB661" /><circle cx="46" cy="24" r="3" fill="#E8872B" />
      <path d="M6 34h68a34 30 0 01-68 0z" fill="#E8872B" />
      <rect x="22" y="64" width="36" height="4" rx="2" fill="#C26A1A" />
    </svg>
  );
}

export function FoodSeq({ m, s = 56 }: { m: Med; s?: number }) {
  const d = <Dose m={m} s={s * 0.8} n={Math.min(m.n, 2)} />;
  const meal = <Meal s={s} />;
  if (m.food === "none") return <div className="flex items-center gap-2">{d}</div>;
  return (
    <div className="flex items-center gap-2">
      {m.food === "after" ? meal : d}<Ic n="right" s={s * 0.45} />{m.food === "after" ? d : meal}
    </div>
  );
}

function Rays({ cx, cy, r, n = 12, len = 18 }: { cx: number; cy: number; r: number; n?: number; len?: number }) {
  return (
    <g className="anim-spin">
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2;
        return <line key={i} x1={cx + Math.cos(a) * (r + 8)} y1={cy + Math.sin(a) * (r + 8)} x2={cx + Math.cos(a) * (r + 8 + len)} y2={cy + Math.sin(a) * (r + 8 + len)} stroke="#F5CF79" strokeWidth="6" strokeLinecap="round" />;
      })}
    </g>
  );
}
export function Scene({ t, className = "" }: { t: "morning" | "afternoon" | "night" | "evening"; className?: string }) {
  const bg = { evening:"#FAD4BB", morning: "#F9E5B4", afternoon: "#DAEAF5", night: "#E4DEF2" }[t];
  return (
    <svg className={className} viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden style={{ background: bg }}>
      {t==="evening" && <g><circle cx="195" cy="136" r="86" fill="#ffba80" opacity=".5"/><circle cx="195" cy="136" r="54" fill="#ed8654"/><path d="M0 156h400v84H0z" fill="#c6b1b4"/><path d="M150 167h90m-80 15h65m-45 15h25" stroke="#ffdfac" strokeWidth="7" strokeLinecap="round"/><path d="M0 130q80 8 160 110H0M400 105q-70 60-165 135h165" fill="#99869b"/><path d="M85 64q10-10 20 0q10-10 20 0" stroke="#5d4a58" strokeWidth="3" fill="none"/></g>}
      {t === "morning" && <g><circle cx="200" cy="175" r="120" fill="#F5CF79" opacity=".35" /><Rays cx={200} cy={170} r={52} /><circle cx="200" cy="170" r="52" fill="#F4B63F" /><path d="M-10 190q80-50 170-10t250-10v70H-10z" fill="#B9DCC8" /><path d="M-10 215q120-40 220-5t200-10v40H-10z" fill="#8DC3A4" /><path d="M60 60q8-8 16 0q8-8 16 0" stroke="#194C3D" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".5" /></g>}
      {t === "afternoon" && <g><Rays cx={300} cy={70} r={42} /><circle cx="300" cy="70" r="42" fill="#F5CF79" /><g fill="#fff"><ellipse cx="90" cy="70" rx="42" ry="18" /><ellipse cx="120" cy="58" rx="28" ry="18" /><ellipse cx="190" cy="120" rx="34" ry="13" /></g><path d="M-10 200q100-40 200-5t230-20v70H-10z" fill="#B9DCC8" /><path d="M-10 225q150-30 250-5t170-5v30H-10z" fill="#8DC3A4" /></g>}
      {t === "night" && <g><circle cx="290" cy="80" r="46" fill="#FFF3C4" /><circle cx="312" cy="68" r="40" fill={bg} /><g fill="#F5CF79">{[[60, 50, 6], [130, 90, 4], [200, 40, 5], [90, 150, 4], [180, 130, 6], [350, 160, 4], [40, 110, 3]].map(([x, y, r], i) => <circle key={i} className="anim-twinkle" style={{ animationDelay: `${i * 0.3}s` }} cx={x} cy={y} r={r} />)}</g><path d="M-10 205q120-40 230-5t200-15v60H-10z" fill="#B7AEDA" /><path d="M-10 228q150-30 250-5t170-5v30H-10z" fill="#9A90C8" /></g>}
    </svg>
  );
}
export function TimeIcon({ t, s = 40 }: { t: Slot; s?: number }) {
  if (t === "clock") return <ClockFace h={4} m={30} s={s} />;
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden>
      {t === "morning" && <g><path d="M4 34h40" stroke="#194C3D" strokeWidth="3" strokeLinecap="round" /><path d="M12 34a12 12 0 0124 0z" fill="#F4B63F" />{[[24, 8, 24, 14], [8, 18, 12, 22], [40, 18, 36, 22]].map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke="#F4B63F" strokeWidth="3" strokeLinecap="round" />)}</g>}
      {t === "afternoon" && <g><circle cx="24" cy="24" r="10" fill="#F4B63F" />{Array.from({ length: 8 }).map((_, i) => { const a = (i / 8) * 6.283; return <line key={i} x1={24 + Math.cos(a) * 15} y1={24 + Math.sin(a) * 15} x2={24 + Math.cos(a) * 21} y2={24 + Math.sin(a) * 21} stroke="#F4B63F" strokeWidth="3" strokeLinecap="round" />; })}</g>}
      {t === "night" && <g><path d="M36 28A15 15 0 1120 8a12 12 0 0016 20z" fill="#8B6FD6" /><circle cx="38" cy="12" r="2.5" fill="#F5CF79" /><circle cx="30" cy="6" r="1.8" fill="#F5CF79" /></g>}
    </svg>
  );
}
export function ClockFace({ h, m, s = 120 }: { h: number; m: number; s?: number }) {
  const ha = ((h % 12) + m / 60) * 30, ma = m * 6;
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="21" fill="#fff" stroke="#194C3D" strokeWidth="3" />
      {Array.from({ length: 12 }).map((_, i) => <line key={i} x1="24" y1="6" x2="24" y2={i % 3 ? 8 : 10} stroke="#194C3D" strokeWidth="2" strokeLinecap="round" transform={`rotate(${i * 30} 24 24)`} />)}
      <line x1="24" y1="24" x2="24" y2="14" stroke="#194C3D" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${ha} 24 24)`} />
      <line x1="24" y1="24" x2="24" y2="9" stroke="#C94B4B" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${ma} 24 24)`} />
      <circle cx="24" cy="24" r="2.5" fill="#194C3D" />
    </svg>
  );
}

export function Companion({ s = 160, speaking = false, wave = true, cheer = false }: { s?: number; speaking?: boolean; wave?: boolean; cheer?: boolean }) {
  return (
    <svg width={s} height={s * 1.12} viewBox="0 0 160 180" aria-hidden className="overflow-visible">
      <ellipse cx="80" cy="172" rx="48" ry="7" fill="#000" opacity=".12" />
      <path d="M80 40q-2-14 8-24" stroke="#194C3D" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="92" cy="16" rx="12" ry="7" fill="#3FA568" transform="rotate(-25 92 16)" /><ellipse cx="72" cy="30" rx="9" ry="5" fill="#194C3D" transform="rotate(30 72 30)" />
      <ellipse cx="80" cy="104" rx="54" ry="64" fill="#B9DCC8" />
      <ellipse cx="62" cy="70" rx="16" ry="10" fill="#fff" opacity=".35" transform="rotate(-30 62 70)" />
      <ellipse cx="80" cy="132" rx="32" ry="26" fill="#D8EDE0" />
      <path d="M80 144s-12-7-12-14a6 6 0 0112-1 6 6 0 0112 1c0 7-12 14-12 14z" fill="#F5CF79" />
      <ellipse cx="28" cy="122" rx="11" ry="16" fill="#9FCDB3" />
      <g className={cheer ? "anim-wave" : wave ? "anim-wave" : ""}><ellipse cx="134" cy="112" rx="11" ry="17" fill="#9FCDB3" transform="rotate(-15 134 112)" /></g>
      <g className="anim-blink"><circle cx="60" cy="92" r="7" fill="#194C3D" /><circle cx="100" cy="92" r="7" fill="#194C3D" /><circle cx="62" cy="89" r="2.3" fill="#fff" /><circle cx="102" cy="89" r="2.3" fill="#fff" /></g>
      <ellipse cx="46" cy="106" rx="8" ry="5" fill="#F4A6A0" opacity=".7" /><ellipse cx="114" cy="106" rx="8" ry="5" fill="#F4A6A0" opacity=".7" />
      {speaking ? <ellipse className="anim-bar" cx="80" cy="110" rx="8" ry="7" fill="#194C3D" /> : <path d="M66 106q14 14 28 0" stroke="#194C3D" strokeWidth="4" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

export function Plant({ stage, s = 240 }: { stage: number; s?: number }) {
  const g = "#3FA568", d = "#2C8A52";
  const leaf = (x: number, y: number, r: number, k = 1, c = g) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={16 * k} ry={8 * k} fill={c} transform={`rotate(${r} ${x} ${y})`} className="anim-pop" />;
  const top = [200, 170, 140, 110, 84][stage];
  return (
    <svg width={s} height={s * 1.2} viewBox="0 0 200 240" aria-hidden>
      <ellipse cx="100" cy="228" rx="62" ry="8" fill="#000" opacity=".1" />
      {stage > 0 && <path d={`M100 190V${top}`} stroke={d} strokeWidth={stage > 2 ? 7 : 5} strokeLinecap="round" />}
      {stage === 0 && <g><ellipse cx="100" cy="186" rx="9" ry="6" fill="#8A5A34" className="anim-pulse" /></g>}
      {stage >= 1 && <>{leaf(88, top + 4, -30)}{leaf(112, top + 4, 30)}</>}
      {stage >= 2 && <>{leaf(86, top + 28, -25, 1.2)}{leaf(114, top + 28, 25, 1.2)}</>}
      {stage >= 3 && <>{leaf(84, top + 52, -20, 1.4, d)}{leaf(116, top + 52, 20, 1.4, d)}{leaf(100, top - 8, -90, 1)}</>}
      {stage === 4 && <g className="anim-pop">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="100" cy={top - 18} rx="10" ry="16" fill="#F59FB0" transform={`rotate(${a} 100 ${top - 2})`} />)}<circle cx="100" cy={top - 2} r="9" fill="#F5CF79" /></g>}
      <path d="M52 192h96l-12 36a6 6 0 01-6 4H70a6 6 0 01-6-4z" fill="#D98A5B" /><rect x="46" y="184" width="108" height="16" rx="8" fill="#E5A073" />
    </svg>
  );
}

export function Wave({ active, n = 26, h = 70, color = F }: { active: boolean; n?: number; h?: number; color?: string }) {
  return (
    <div className="flex items-center justify-center gap-[5px]" style={{ height: h }} aria-hidden>
      {Array.from({ length: n }).map((_, i) => (
        <span key={i} className={active ? "anim-bar" : ""} style={{ width: 5, height: h * (0.25 + 0.7 * Math.abs(Math.sin(i * 1.3))), borderRadius: 3, background: color, opacity: active ? 1 : 0.35, animationDelay: `${(i % 7) * 0.12}s`, transform: active ? undefined : "scaleY(.4)" }} />
      ))}
    </div>
  );
}

export function Person({ kind, s = 130 }: { kind: "patient" | "caregiver" | "pharmacist" | "eating" | "phone"; s?: number }) {
  const skin = "#C68E64", skin2 = "#E0AC82";
  const body = (x: number, cloth: string, sk: string, hair: string, sc = 1, y = 0) => (
    <g transform={`translate(${x} ${y}) scale(${sc})`}>
      <path d="M-34 110c0-30 14-46 34-46s34 16 34 46z" fill={cloth} />
      <circle cx="0" cy="40" r="22" fill={sk} /><path d="M-22 38a22 22 0 0144 0c-10-8-34-8-44 0z" fill={hair} />
      <circle cx="-8" cy="44" r="2.4" fill="#2B2118" /><circle cx="8" cy="44" r="2.4" fill="#2B2118" /><path d="M-6 52q6 5 12 0" stroke="#2B2118" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
  return (
    <svg width={s} height={s * 1.1} viewBox="0 0 120 130" aria-hidden>
      {kind === "patient" && <g>{body(60, "#E8872B", skin, "#3A2A20")}<rect x="66" y="78" width="22" height="30" rx="5" fill="#fff" stroke="#E3DFD2" /><rect x="66" y="78" width="22" height="9" rx="4" fill="#4A90D9" /><circle cx="77" cy="98" r="5" fill="#F2C230" /></g>}
      {kind === "caregiver" && <g>{body(42, "#7B5EA7", skin2, "#2B2118", 1.05)}{body(86, "#B9DCC8", "#D9A57A", "#C9C9C9", 0.7, 36)}<path d="M62 96q8-6 14 0" stroke="#7B5EA7" strokeWidth="6" strokeLinecap="round" fill="none" /></g>}
      {kind === "pharmacist" && <g>{body(60, "#fff", skin, "#2B2118")}<path d="M46 78l14 22 14-22" fill="none" stroke="#194C3D" strokeWidth="3" /><circle cx="60" cy="104" r="5" fill="none" stroke="#194C3D" strokeWidth="3" /><rect x="52" y="82" width="0" height="0" /><path d="M86 82h10v10h-10z" fill="#3FA568" /></g>}
      {kind === "phone" && <g>{body(50, "#E8872B", skin, "#3A2A20")}<rect x="70" y="50" width="22" height="38" rx="5" fill="#194C3D" /><circle cx="81" cy="68" r="6" fill="#B9DCC8" /></g>}
      {kind === "eating" && <g>{body(46, "#4A90D9", skin, "#3A2A20")}<g transform="translate(72 80)"><Meal s={44} /></g></g>}
    </svg>
  );
}

export function Paper({ s = 120, marks = true, tint = "#fff" }: { s?: number; marks?: boolean; tint?: string }) {
  return (
    <svg width={s * 0.78} height={s} viewBox="0 0 94 120" aria-hidden>
      <rect x="4" y="4" width="86" height="112" rx="6" fill={tint} stroke="#D9D4C4" strokeWidth="2" />
      <path d="M14 20q8-8 14 0t14 0 14 0" stroke="#194C3D" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {[40, 54, 68, 82, 96].map((y, i) => <path key={y} d={`M14 ${y}q${6 + i} -8 ${12} 0t${12} 0 ${10 - i} 0 ${8} 0`} stroke="#3B3A55" strokeWidth="2" fill="none" strokeLinecap="round" opacity={marks ? 0.7 : 0.3} />)}
    </svg>
  );
}

export function StateBadge({ state, s = 40 }: { state: string; s?: number }) {
  const m: Record<string, [string, string, string]> = { taken: ["#3FA568", "check", "#fff"], missed: ["#C94B4B", "warn", "#fff"], upcoming: ["#F5CF79", "bell", F], none: ["#E4E1D6", "dash", "#7A8A83"], attention: ["#C94B4B", "help", "#fff"] };
  const [bg, ic, c] = m[state] || m.none;
  return <span className="grid place-items-center rounded-full shrink-0" style={{ width: s, height: s, background: bg, color: c }}><Ic n={ic} s={s * 0.55} /></span>;
}
