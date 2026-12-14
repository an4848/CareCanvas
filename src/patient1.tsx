import React, { useEffect, useState } from "react";
import { Ic, Sym, Pack, Dose, FoodSeq, Scene, TimeIcon, ClockFace, Companion, Person, Paper, StateBadge, Wave, Plant } from "./art";
import { useApp, say, T, SLOTS, SCHED, MEDS, med, doseState, nextDose, sceneOf, hush, narrate, type Slot, type Lang } from "./data";
import { IconBtn, Phone, NavBar, Dots } from "./ui";

export function Welcome() {
  const { go, lang } = useApp();
  const roles: [string, "patient" | "caregiver" | "pharmacist", string, string][] = [["patient", "patient", "language", "#B9DCC8"], ["caregiver", "caregiver", "caregiver", "#D9D5F0"], ["pharmacist", "pharmacist", "pharmacist", "#F5CF79"]];
  return (
    <Phone>
      <div className="h-full flex flex-col px-5 pt-10 pb-6 anim-up">
        <div className="flex justify-center anim-float"><Companion s={150} /></div>
        <div className="flex-1 flex flex-col gap-3 mt-2">
          {roles.map(([k, p, to, c], i) => (
            <div key={k} className="flex-1 rounded-[28px] flex items-center pl-3 pr-3 shadow-[0_8px_18px_rgba(25,76,61,.12)] anim-up" style={{ background: c, animationDelay: `${i * 0.1}s` }}>
              <button aria-label={k} onClick={() => { say(T(lang, p), lang); setTimeout(() => go(to), 900); }} className="flex-1 h-full flex items-center gap-2 min-h-[48px]">
                <Person kind={p} s={110} />
                <span className="ml-auto mr-2 text-[#194C3D]"><Ic n="right" s={44} /></span>
              </button>
              <IconBtn n="speaker" label="Listen" tone="primary" size={56} onClick={() => say(T(lang, p), lang)} />
            </div>
          ))}
        </div>
        <div className="flex justify-center mt-3"><IconBtn n="speaker" label="Listen" tone="amber" size={64} pulse onClick={() => say(T(lang, "welcome"), lang)} /></div>
      </div>
    </Phone>
  );
}

const LANGS: { id: Lang; bg: string; glyph: React.ReactNode; dots: number }[] = [
  { id: "en", bg: "#DAEAF5", dots: 1, glyph: <g><path d="M10 22h28v8a10 10 0 01-10 10h-8a10 10 0 01-10-10z" fill="#fff" stroke="#194C3D" strokeWidth="3" /><path d="M38 24h4a5 5 0 010 10h-4" fill="none" stroke="#194C3D" strokeWidth="3" /><path d="M18 18q-3-5 0-9M26 18q-3-5 0-9" stroke="#194C3D" strokeWidth="3" fill="none" strokeLinecap="round" /></g> },
  { id: "hi", bg: "#F9E5B4", dots: 2, glyph: <g>{[-40, 0, 40].map((a) => <ellipse key={a} cx="24" cy="22" rx="7" ry="16" fill="#F08AA0" transform={`rotate(${a} 24 38)`} />)}<ellipse cx="24" cy="22" rx="6" ry="14" fill="#F9B8C6" /><path d="M8 40q16 8 32 0" stroke="#3FA568" strokeWidth="4" fill="none" strokeLinecap="round" /></g> },
  { id: "mr", bg: "#D9D5F0", dots: 3, glyph: <g><path d="M24 12C10 14 6 34 24 42c18-8 14-28 0-30z" fill="#F4B63F" /><path d="M24 12q6-6 12-4-2 6-12 4z" fill="#3FA568" /><ellipse cx="18" cy="28" rx="4" ry="8" fill="#fff" opacity=".4" /></g> },
  { id: "ta", bg: "#B9DCC8", dots: 4, glyph: <g><path d="M6 36h36l-6 8H12z" fill="#C26A1A" /><path d="M14 36c0-8 6-12 10-12s10 4 10 12z" fill="#E8872B" /><path d="M24 8c-6 6-4 12 0 16 4-4 6-10 0-16z" fill="#F4B63F" /></g> },
];
export function Language() {
  const { lang, setLang, go } = useApp();
  const [picked, setPicked] = useState<Lang | null>(null);
  return (
    <Phone>
      <div className="h-full flex flex-col px-5 pt-8 pb-6">
        <div className="flex items-center justify-center gap-2 relative h-[150px]">
          <div className="anim-float"><Companion s={120} speaking={!!picked} wave={!picked} /></div>
          <span className="anim-pulse text-[#194C3D]" style={{ transform: "rotate(0deg)" }}><Ic n="speaker" s={54} /></span>
        </div>
        <div className="grid grid-cols-2 gap-4 flex-1 mt-4">
          {LANGS.map((l) => (
            <button key={l.id} aria-label={l.id} onClick={() => { setPicked(l.id); say(T(l.id, "hello"), l.id); }}
              className={`rounded-[30px] flex flex-col items-center justify-center gap-3 transition min-h-[48px] shadow-[0_8px_18px_rgba(25,76,61,.12)] ${picked === l.id ? "ring-[6px] ring-[#194C3D] scale-[1.03]" : ""}`} style={{ background: l.bg }}>
              <svg width="84" height="84" viewBox="0 0 48 48" aria-hidden>{l.glyph}</svg>
              <div className="flex items-center gap-2"><Ic n="speaker" s={30} />
                <span className="flex gap-1">{Array.from({ length: l.dots }).map((_, i) => <span key={i} className="w-2.5 h-2.5 rounded-full bg-[#194C3D]" />)}</span></div>
            </button>
          ))}
        </div>
        <div className="flex justify-between items-center mt-5">
          <IconBtn n="left" label="Back" tone="secondary" onClick={() => go("welcome")} />
          <IconBtn n="check" label="Confirm language" size={92} tone="green" disabled={!picked} pulse={!!picked} onClick={() => { setLang(picked!); go("onboard", "A"); }} />
          <IconBtn n="right" label="Skip" tone="secondary" onClick={() => { if (picked) setLang(picked); go("home", "morning"); }} />
        </div>
      </div>
    </Phone>
  );
}

export function Onboarding() {
  const { v, go, lang } = useApp();
  const i = Math.max(0, "ABC".indexOf(v));
  const art = [
    <div className="flex items-end justify-center gap-2"><Person kind="phone" s={150} /><div className="anim-float -mb-1 flex items-center gap-1"><Paper s={110} /><Ic n="camera" s={44} /></div></div>,
    <div className="flex items-center justify-center gap-2"><Paper s={100} /><Ic n="right" s={30} /><Person kind="pharmacist" s={140} /><div className="text-[#3FA568] anim-pop"><Ic n="shield" s={64} /></div></div>,
    <div className="flex items-center justify-center gap-3"><Companion s={110} speaking /><div className="flex flex-col items-center gap-2"><Pack m={MEDS[0]} s={110} /><Dose m={MEDS[0]} s={40} /></div></div>,
  ];
  const bg = ["#F9E5B4", "#D9D5F0", "#B9DCC8"][i];
  const speakTxt = [T(lang, "scan"), T(lang, "pharmacist"), T(lang, "next")][i];
  return (
    <Phone bg={bg}>
      <div className="h-full flex flex-col px-5 pt-8 pb-6 anim-up" key={i}>
        <div className="flex justify-between"><IconBtn n="replay" label="Replay" tone="ghost" size={52} onClick={() => go("onboard", "A")} /><IconBtn n="x" label="Skip" tone="ghost" size={52} onClick={() => go("home", "morning")} /></div>
        <div className="flex-1 grid place-items-center"><div className="w-full rounded-[40px] bg-white/70 py-12 px-3">{art[i]}</div></div>
        <div className="flex justify-center my-4"><IconBtn n="speaker" label="Listen" tone="amber" size={72} pulse onClick={() => say(speakTxt, lang)} /></div>
        <div className="flex items-center justify-between">
          <IconBtn n="left" label="Previous" tone="secondary" disabled={i === 0} onClick={() => go("onboard", "ABC"[i - 1])} />
          <Dots n={3} i={i} />
          <IconBtn n="right" label="Next" onClick={() => (i < 2 ? go("onboard", "ABC"[i + 1]) : go("scan", "permission"))} />
        </div>
      </div>
    </Phone>
  );
}

export function SlotCard({ slot, compact = false }: { slot: Slot; compact?: boolean }) {
  const { taken, time, go, lang } = useApp();
  const ids = SCHED[slot];
  const states = ids.map((id) => doseState(slot, id, taken, time));
  const st = !ids.length ? "none" : states.includes("missed") ? "missed" : states.every((s) => s === "taken") ? "taken" : "upcoming";
  const style: Record<string, string> = { none: "border-2 border-dashed border-[#194C3D]/25 bg-transparent", taken: "bg-[#E3F3EA] border-2 border-[#3FA568]", missed: "bg-[#FBE9E9] border-2 border-[#C94B4B]", upcoming: "bg-white border-2 border-[#F5CF79] shadow-[0_6px_14px_rgba(25,76,61,.1)]" };
  return (
    <button aria-label={slot} onClick={() => { if (ids.length) { if (st === "missed") go("reminder", "missed", slot); else go("story", ids[0], slot); } }}
      className={`rounded-3xl p-3 flex flex-col items-center gap-2 min-h-[148px] relative ${style[st]}`}>
      <div className="relative w-full h-14 rounded-2xl overflow-hidden"><Scene t={sceneOf(slot)} className="w-full h-full" /></div>
      <div className="flex -space-x-2 min-h-[34px]">{ids.length ? ids.map((id) => <span key={id} className="w-9 h-9 rounded-full bg-white grid place-items-center ring-2" style={{ ["--tw-ring-color" as string]: med(id).color }}><Sym k={med(id).sym} s={24} /></span>) : <span className="text-[#194C3D]/40 mt-1"><Ic n="dash" s={30} /></span>}</div>
      <div className="absolute -top-2 -right-2"><StateBadge state={st} s={34} /></div>
    </button>
  );
}

export function Home() {
  const { time, taken, go, lang } = useApp();
  const nd = nextDose(taken, time);
  const sc = nd ? sceneOf(nd.slot) : sceneOf(time);
  const m = nd ? med(nd.id) : null;
  const bg = { morning: "#F9E5B4", afternoon: "#DAEAF5", night: "#E4DEF2" }[sceneOf(time)];
  const act: [string, string, () => void, string][] = [["camera", "Scan", () => go("scan", "permission"), "#F5CF79"], ["cabinet", "Cabinet", () => go("cabinet"), "#B9DCC8"], ["plant", "Journey", () => go("journey", "live"), "#D9D5F0"], ["mic", "Voice", () => go("voice", "idle"), "#DAEAF5"]];
  return (
    <Phone bg="#F7F5EE">
      <div className="absolute inset-x-0 top-0 h-[300px]" style={{ background: bg }} />
      <div className="relative h-full overflow-y-auto pb-[110px] px-4 pt-6">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2"><Companion s={52} wave={false} /><TimeIcon t={time} s={40} /></div>
          <IconBtn n="help" label="Help" tone="ghost" size={52} onClick={() => go("voice", "idle")} />
        </div>
        {m && nd ? (
          <div className="rounded-[34px] overflow-hidden bg-white shadow-[0_14px_30px_rgba(25,76,61,.18)] anim-up">
            <div className="relative h-[130px]"><Scene t={sc} className="absolute inset-0 w-full h-full" />
              <div className="absolute right-3 top-3 w-14 h-14 rounded-full bg-white grid place-items-center shadow anim-pulse"><Sym k={m.sym} s={38} /></div>
              {nd.slot === "clock" && <div className="absolute left-3 top-3 anim-pop"><ClockFace h={4} m={30} s={56} /></div>}</div>
            <div className="p-4 flex items-center gap-3">
              <div className="rounded-3xl bg-[#F7F5EE] p-2 shrink-0 border-[3px]" style={{ borderColor: m.color }}><Pack m={m} s={118} /></div>
              <div className="flex-1 flex flex-col items-center gap-2"><Dose m={m} s={52} /><FoodSeq m={m} s={42} /></div>
            </div>
            <div className="px-4 pb-4 flex gap-3">
              <button aria-label="Listen" onClick={() => say(T(lang, "next"), lang)} className="flex-1 h-[64px] rounded-2xl bg-[#194C3D] text-white grid place-items-center active:scale-95"><Ic n="speaker" s={34} /></button>
              <button aria-label="Animated guide" onClick={() => go("story", m.id, nd.slot)} className="flex-1 h-[64px] rounded-2xl bg-[#F5CF79] text-[#194C3D] grid place-items-center active:scale-95"><span className="flex items-center gap-2"><Companion s={34} wave={false} /><Ic n="play" s={30} /></span></button>
            </div>
          </div>
        ) : (
          <div className="rounded-[34px] bg-white p-8 grid place-items-center gap-3 anim-up"><Companion s={140} cheer /><div className="text-[#3FA568] anim-pop"><Ic n="check" s={80} w={3.4} /></div></div>
        )}
        <div className="grid grid-cols-3 gap-3 mt-5">{(["morning", "afternoon", "night"] as Slot[]).map((s) => <SlotCard key={s} slot={s} />)}</div>
        <div className="grid grid-cols-4 gap-3 mt-5">
          {act.map(([ic, l, f, c]) => <button key={l} aria-label={l} onClick={f} className="aspect-square rounded-3xl grid place-items-center active:scale-95 shadow-[0_6px_14px_rgba(25,76,61,.1)]" style={{ background: c }}><Ic n={ic} s={38} /></button>)}
        </div>
      </div>
      <NavBar active="home" />
    </Phone>
  );
}

export function Schedule() {
  const { taken, time, go, lang } = useApp();
  return (
    <Phone>
      <div className="h-full overflow-y-auto pb-[110px] px-4 pt-6">
        <div className="flex justify-between items-center mb-4"><Companion s={50} wave={false} /><IconBtn n="plant" label="Journey" tone="sage" size={52} onClick={() => go("journey", "live")} /></div>
        <div className="relative pl-6">
          <div className="absolute left-[9px] top-4 bottom-4 w-1.5 rounded bg-[#194C3D]/15" />
          {SLOTS.map((slot) => {
            const ids = SCHED[slot];
            return (
              <div key={slot} className="relative mb-5">
                <span className="absolute -left-[22px] top-8 w-5 h-5 rounded-full bg-[#194C3D] ring-4 ring-[#F7F5EE]" />
                <div className="rounded-3xl overflow-hidden bg-white shadow-[0_6px_16px_rgba(25,76,61,.1)]">
                  <div className="relative h-[72px]"><Scene t={sceneOf(slot)} className="absolute inset-0 w-full h-full" />
                    <div className="absolute left-3 top-2 bg-white/80 rounded-2xl p-1"><TimeIcon t={slot} s={48} /></div>
                    <div className="absolute right-3 top-3"><IconBtn n="speaker" label="Listen" size={48} onClick={() => say(T(lang, slot === "clock" ? "tc" : slot === "morning" ? "tm" : slot === "afternoon" ? "ta" : "tn"), lang)} /></div></div>
                  {ids.length === 0 && <div className="p-4 grid place-items-center text-[#194C3D]/40"><Ic n="dash" s={36} /></div>}
                  {ids.map((id) => {
                    const m = med(id), st = doseState(slot, id, taken, time);
                    return (
                      <button key={id} aria-label="Medicine" onClick={() => go(st === "missed" ? "reminder" : "story", st === "missed" ? "missed" : id, slot)} className="w-full flex items-center gap-2 p-3 border-t border-[#194C3D]/10 text-left">
                        <Pack m={m} s={72} /><div className="flex-1 flex flex-col items-center gap-1"><Dose m={m} s={34} /><FoodSeq m={m} s={30} /></div>
                        <StateBadge state={st} s={44} />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <NavBar active="schedule" />
    </Phone>
  );
}

export function Cabinet() {
  const { go, lang, lookupResult } = useApp();
  return (
    <Phone>
      <div className="h-full overflow-y-auto pb-[110px] px-4 pt-6">
        <div className="flex justify-between items-center mb-4"><Companion s={50} wave={false} /><IconBtn n="speaker" label="Listen" tone="amber" size={56} pulse onClick={() => say(T(lang, "cabinet"), lang)} /></div>
        <button className="w-full rounded-2xl bg-[#B9DCC8] p-3 mb-3 font-semibold text-sm flex items-center justify-center gap-2" onClick={() => go("lookup")}><Ic n="zoom" s={22} />{lookupResult ? `Review ${lookupResult.medicines.length} live medicine candidates` : "Live medicine / packet lookup"}</button>
        <p className="text-xs mb-2 opacity-70">Illustrative demo cabinet (not live prescription data)</p>
        <div className="grid grid-cols-2 gap-4">
          {MEDS.map((m) => {
            const slots = SLOTS.filter((s) => SCHED[s].includes(m.id));
            return (
              <button key={m.id} aria-label="Medicine" onClick={() => go("medicine", m.id)} className="rounded-[28px] bg-white p-3 flex flex-col items-center gap-2 shadow-[0_8px_18px_rgba(25,76,61,.12)] active:scale-95 relative overflow-hidden">
                <div className="absolute inset-x-0 top-0 h-2" style={{ background: m.color }} />
                <div className="w-full rounded-2xl bg-[#F7F5EE] grid place-items-center py-2 mt-1"><Pack m={m} s={112} /></div>
                <div className="flex items-center justify-between w-full">
                  <span className="w-12 h-12 rounded-full grid place-items-center" style={{ background: m.color + "33" }}><Sym k={m.sym} s={34} /></span>
                  <span className="w-12 h-12 rounded-full bg-[#194C3D] text-white grid place-items-center"><Ic n="speaker" s={24} /></span>
                </div>
                <div className="flex gap-1 min-h-[30px]">{slots.length ? slots.map((s) => <TimeIcon key={s} t={s} s={30} />) : <span className="text-[#194C3D]/30"><Ic n="dash" s={26} /></span>}</div>
              </button>
            );
          })}
        </div>
      </div>
      <NavBar active="cabinet" />
    </Phone>
  );
}

export function MedicineDetail() {
  const { v, go, lang, time } = useApp();
  const m = med(v && med(v) ? v : "a");
  const slots = SLOTS.filter((s) => SCHED[s].includes(m.id));
  return (
    <Phone bg="#F7F5EE">
      <div className="absolute inset-x-0 top-0 h-[290px]" style={{ background: m.color + "40" }} />
      <div className="relative h-full overflow-y-auto pb-[110px] px-4 pt-6">
        <div className="flex justify-between mb-2"><IconBtn n="left" label="Back" tone="ghost" size={52} onClick={() => go("cabinet")} /><IconBtn n="speaker" label="Listen" size={52} onClick={() => say(narrate(lang, m, slots[0] || "morning"), lang)} /></div>
        <div className="grid place-items-center relative">
          <div className="rounded-[36px] bg-white p-4 shadow-[0_14px_30px_rgba(25,76,61,.16)] border-4" style={{ borderColor: m.color }}><Pack m={m} s={210} /></div>
          <div className="absolute -right-0 top-2 w-20 h-20 rounded-full bg-white shadow grid place-items-center anim-pulse"><Sym k={m.sym} s={58} /></div>
        </div>
        <div className="mt-5 rounded-3xl bg-white p-4 flex items-center justify-around shadow-[0_6px_16px_rgba(25,76,61,.1)]">
          <Dose m={m} s={58} /><FoodSeq m={m} s={50} />
        </div>
        <div className="mt-4 flex justify-center gap-4">{slots.length ? slots.map((s) => <div key={s} className="rounded-2xl p-2" style={{ background: { morning: "#F9E5B4", afternoon: "#DAEAF5", clock: "#DAEAF5", night: "#E4DEF2" }[s] }}><TimeIcon t={s} s={52} /></div>) : <span className="text-[#194C3D]/30 p-3"><Ic n="dash" s={40} /></span>}</div>
        <div className="mt-5 flex justify-center"><button aria-label="Animated guide" onClick={() => go("story", m.id, slots[0] || "morning")} className="h-[72px] px-10 rounded-3xl bg-[#F5CF79] flex items-center gap-3 active:scale-95 shadow"><Companion s={46} wave={false} /><Ic n="play" s={38} /></button></div>
      </div>
      <NavBar active="cabinet" />
    </Phone>
  );
}
