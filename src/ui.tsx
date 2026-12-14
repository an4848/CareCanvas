import React from "react";
import { Ic } from "./art";
import { useApp } from "./data";

const TONES: Record<string, string> = {
  primary: "bg-[#194C3D] text-white", secondary: "bg-white text-[#194C3D] border-2 border-[#194C3D]/15",
  amber: "bg-[#F5CF79] text-[#194C3D]", caution: "bg-[#C94B4B] text-white", sage: "bg-[#B9DCC8] text-[#194C3D]",
  ghost: "bg-white/75 text-[#194C3D]", green: "bg-[#3FA568] text-white",
};
export function IconBtn({ n, onClick, size = 64, tone = "primary", label, pulse, disabled, className = "" }: { n: string; onClick?: () => void; size?: number; tone?: string; label: string; pulse?: boolean; disabled?: boolean; className?: string }) {
  return (
    <button aria-label={label} disabled={disabled} onClick={onClick} style={{ width: Math.max(size, 48), height: Math.max(size, 48) }}
      className={`rounded-full grid place-items-center shrink-0 shadow-[0_6px_14px_rgba(25,76,61,.18)] active:scale-95 transition disabled:opacity-40 ${TONES[tone]} ${pulse ? "anim-pulse" : ""} ${className}`}>
      <Ic n={n} s={size * 0.46} />
    </button>
  );
}
export function Phone({ children, bg = "#F7F5EE" }: { children: React.ReactNode; bg?: string }) {
  return <div className="relative w-[390px] h-[844px] rounded-[44px] overflow-hidden shadow-[0_30px_70px_rgba(25,76,61,.28)] border-[8px] border-[#194C3D]" style={{ background: bg }}>{children}</div>;
}
export function NavBar({ active }: { active: "home" | "schedule" | "cabinet" | "voice" }) {
  const { go } = useApp();
  const tabs: [string, string, string][] = [["home", "home", "Home"], ["schedule", "clock", "Schedule"], ["cabinet", "cabinet", "Cabinet"], ["voice", "help", "Assistance"]];
  return (
    <nav className="absolute bottom-0 inset-x-0 h-[92px] bg-white rounded-t-[32px] shadow-[0_-8px_24px_rgba(25,76,61,.1)] flex items-center justify-around px-3 pb-3 z-20">
      {tabs.map(([id, ic, l]) => (
        <button key={id} aria-label={l} aria-current={active === id} onClick={() => go(id, id === "home" ? undefined : "")}
          className={`relative w-[72px] h-[60px] rounded-2xl grid place-items-center transition ${active === id ? "bg-[#194C3D] text-white" : "text-[#194C3D]/70"}`}>
          <Ic n={ic} s={30} />{active === id && <span className="absolute -bottom-2 w-2 h-2 rounded-full bg-[#F5CF79]" />}
        </button>
      ))}
    </nav>
  );
}
export function Dots({ n, i }: { n: number; i: number }) {
  return <div className="flex gap-2 items-center" aria-hidden>{Array.from({ length: n }).map((_, k) => <span key={k} className={`h-3 rounded-full transition-all ${k === i ? "w-8 bg-[#194C3D]" : k < i ? "w-3 bg-[#3FA568]" : "w-3 bg-[#194C3D]/20"}`} />)}</div>;
}
