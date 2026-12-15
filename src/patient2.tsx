import React, { useEffect, useRef, useState } from "react";
import { Ic, Sym, Pack, Dose, FoodSeq, Scene, TimeIcon, ClockFace, Companion, Person, Paper, StateBadge, Wave, Plant, Meal } from "./art";
import { useApp, say, T, MEDS, med, sceneOf, hush, narrate, SCHED, type Med } from "./data";
import { IconBtn, Phone, NavBar, Dots } from "./ui";

const doneCount = (t: Record<string, boolean>) => 8 + Object.values(t).filter(Boolean).length;
export const plantStage = (t: Record<string, boolean>) => Math.min(4, Math.floor(doneCount(t) / 3));

/* ---------- Scanner ---------- */
export function Scanner() {
  const { v, go, lang } = useApp();
  const live = ["live", "poorlight", "blur"].includes(v);
  const issue: Record<string, [string, string, string]> = {
    poorlight: ["flash", "#F5CF79", "sun"], blur: ["rotate", "#DAEAF5", "image"], unreadable: ["help", "#D9D5F0", "image"], failed: ["warn", "#C94B4B", "replay"],
  };
  const frame = (
    <div className="relative mx-auto w-[300px] h-[400px] rounded-3xl overflow-hidden" style={{ background: v === "poorlight" ? "#2a2a2a" : "#6b5d4a", filter: v === "blur" ? "blur(3px)" : undefined }}>
      <div className="absolute inset-0 grid place-items-center" style={{ transform: v === "crop" ? "rotate(-4deg)" : undefined, opacity: v === "poorlight" ? 0.35 : 1 }}><Paper s={300} /></div>
      {v === "live" || v === "poorlight" || v === "blur" ? <div className="absolute inset-x-6 top-0 h-[60px] bg-gradient-to-b from-transparent to-[#B9DCC8]/70 border-b-4 border-[#B9DCC8] anim-scan" /> : null}
    </div>
  );
  const corners = ["top-3 left-3 border-t-8 border-l-8 rounded-tl-3xl", "top-3 right-3 border-t-8 border-r-8 rounded-tr-3xl", "bottom-3 left-3 border-b-8 border-l-8 rounded-bl-3xl", "bottom-3 right-3 border-b-8 border-r-8 rounded-br-3xl"];
  if (v === "permission")
    return (
      <Phone bg="#F9E5B4"><div className="h-full flex flex-col items-center justify-between py-12 px-6">
        <Companion s={130} /><div className="relative"><div className="w-44 h-44 rounded-[44px] bg-white grid place-items-center shadow-xl anim-pulse"><Ic n="camera" s={96} /></div><div className="absolute -right-3 -bottom-3 w-14 h-14 rounded-full bg-[#3FA568] text-white grid place-items-center"><Ic n="check" s={32} /></div></div>
        <div className="flex gap-6 items-center"><IconBtn n="x" label="Not now" tone="secondary" size={72} onClick={() => go("scan", "gallery")} /><IconBtn n="speaker" label="Listen" tone="amber" onClick={() => say(T(lang, "scan"), lang)} /><IconBtn n="check" label="Allow camera" tone="green" size={88} pulse onClick={() => go("scan", "live")} /></div>
      </div></Phone>
    );
  if (v === "gallery")
    return (
      <Phone><div className="h-full p-5 flex flex-col">
        <div className="flex justify-between"><IconBtn n="left" label="Back" tone="secondary" onClick={() => go("scan", "live")} /><IconBtn n="speaker" label="Listen" tone="amber" onClick={() => say(T(lang, "scan"), lang)} /></div>
        <div className="grid grid-cols-2 gap-4 mt-5 flex-1 content-start">{[0, 1, 2, 3].map((i) => <button key={i} aria-label="Photo" onClick={() => go("scan", "preview")} className="aspect-square rounded-3xl bg-white shadow grid place-items-center active:scale-95 border-4 border-transparent focus:border-[#3FA568]">{i === 0 ? <Paper s={120} /> : <span className="text-[#194C3D]/25"><Ic n="image" s={56} /></span>}</button>)}</div>
      </div></Phone>
    );
  if (live)
    return (
      <Phone bg="#1c1f1d"><div className="h-full flex flex-col items-center pt-8 pb-8">
        <div className="flex w-full justify-between px-5 mb-5"><IconBtn n="x" label="Close" tone="ghost" size={52} onClick={() => go("home")} /><IconBtn n="speaker" label="Listen" tone="amber" size={52} onClick={() => say(T(lang, "scan"), lang)} /></div>
        <div className="relative">{frame}{corners.map((c) => <span key={c} className={`absolute w-14 h-14 border-[#F5CF79] ${c}`} />)}
          {v !== "live" && <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-20 h-20 rounded-full grid place-items-center anim-pop shadow-xl" style={{ background: issue[v][1] }}><Ic n={issue[v][0]} s={44} /></div>}</div>
        <div className="flex-1" />
        <div className="flex items-center gap-10"><IconBtn n="image" label="Gallery" tone="ghost" size={60} onClick={() => go("scan", "gallery")} />
          <button aria-label="Capture" onClick={() => go("scan", v === "live" ? "preview" : "live")} className="w-[92px] h-[92px] rounded-full bg-white p-2 active:scale-95"><span className="block w-full h-full rounded-full bg-[#F5CF79] border-4 border-[#194C3D]" /></button>
          <IconBtn n="flash" label="Light" tone="ghost" size={60} /></div>
      </div></Phone>
    );
  if (v === "preview" || v === "crop")
    return (
      <Phone bg="#1c1f1d"><div className="h-full flex flex-col items-center pt-10 pb-8">
        <div className="relative">{frame}{v === "crop" && corners.map((c) => <span key={c} className={`absolute w-12 h-12 border-white ${c}`} />)}</div>
        <div className="flex gap-5 mt-6"><IconBtn n="crop" label="Crop" tone={v === "crop" ? "amber" : "ghost"} size={60} onClick={() => go("scan", "crop")} /><IconBtn n="rotate" label="Rotate" tone="ghost" size={60} /><IconBtn n="zoom" label="Zoom" tone="ghost" size={60} /></div>
        <div className="flex-1" />
        <div className="flex items-center gap-8"><IconBtn n="replay" label="Retake" tone="secondary" size={72} onClick={() => go("scan", "live")} /><IconBtn n="check" label="Use this photo" tone="green" size={96} pulse onClick={() => go("scan", "success")} /></div>
      </div></Phone>
    );
  if (v === "success")
    return (
      <Phone bg="#B9DCC8"><div className="h-full flex flex-col items-center justify-between py-12 px-6">
        <Companion s={130} cheer /><div className="relative anim-pop"><div className="bg-white p-4 rounded-3xl shadow-xl rotate-[-3deg]"><Paper s={200} /></div><div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-[#3FA568] text-white grid place-items-center"><Ic n="check" s={48} w={3.4} /></div></div>
        <div className="flex flex-col items-center gap-3"><button className="rounded-2xl bg-[#194C3D] text-white px-4 py-3 font-semibold text-sm" onClick={() => go("lookup")}>Live medicine lookup (enter OCR text)</button><div className="flex items-center gap-6"><IconBtn n="replay" label="Retake" tone="secondary" onClick={() => go("scan", "live")} /><IconBtn n="right" label="Continue" size={92} pulse onClick={() => go("process", "running")} /></div></div>
      </div></Phone>
    );
  const [ic, bg] = issue[v] || issue.failed;
  return (
    <Phone bg={bg + "55"}><div className="h-full flex flex-col items-center justify-between py-12 px-6 anim-up">
      <Companion s={120} wave={false} />
      <div className="relative"><div className="bg-white p-4 rounded-3xl shadow-xl opacity-90"><Paper s={170} marks={false} /></div><div className="absolute -right-5 -top-5 w-24 h-24 rounded-full grid place-items-center shadow-xl" style={{ background: v === "failed" ? "#C94B4B" : "#D9D5F0", color: v === "failed" ? "#fff" : "#194C3D" }}><Ic n={v === "failed" ? "warn" : "help"} s={52} /></div></div>
      <div className="flex items-center gap-5"><IconBtn n="help" label="Get help" tone="secondary" size={72} onClick={() => go("voice", "idle")} /><IconBtn n="replay" label="Try again" size={92} pulse onClick={() => go("scan", "live")} /></div>
    </div></Phone>
  );
}

/* ---------- Processing ---------- */
export function StageArt({ i }: { i: number }) {
  return (
    <div className="relative w-[280px] h-[280px] grid place-items-center">
      {i === 0 && <div className="relative anim-pop"><Paper s={220} /><div className="absolute -right-6 -bottom-2 w-20 h-20 rounded-full bg-[#F5CF79] grid place-items-center anim-pulse"><Ic n="camera" s={44} /></div></div>}
      {i === 1 && <div className="relative"><Paper s={230} /><div className="absolute inset-x-3 top-3 bottom-3 overflow-hidden rounded-xl"><div className="absolute inset-x-0 h-16 bg-gradient-to-b from-transparent to-[#B9DCC8] border-b-4 border-[#3FA568] anim-scan" style={{ top: 0, height: "100%", background: "linear-gradient(transparent 85%, rgba(63,165,104,.5))" }} /></div>{[[14, 48, 80], [14, 90, 62], [14, 132, 90], [14, 172, 70]].map(([x, y, w], k) => <span key={k} className="absolute rounded bg-[#F5CF79]/70 border-2 border-[#F4B63F] anim-twinkle" style={{ left: 20 + x, top: y, width: w, height: 20, animationDelay: `${k * 0.3}s` }} />)}</div>}
      {i === 2 && <div className="relative w-full h-full"><div className="absolute left-0 top-10"><Paper s={150} /></div>{MEDS.slice(0, 3).map((m, k) => <div key={m.id} className="absolute anim-up" style={{ right: 6, top: 16 + k * 84, animationDelay: `${k * 0.4}s` }}><Dose m={m} s={44} /></div>)}<div className="absolute left-[150px] top-[120px] text-[#194C3D]"><Ic n="right" s={44} /></div></div>}
      {i === 3 && <div className="relative flex items-center gap-4">{MEDS.slice(0, 3).map((m, k) => <div key={m.id} className="flex flex-col items-center gap-2 anim-float" style={{ animationDelay: `${k * 0.4}s` }}><Pack m={m} s={90} /><span className="w-10 h-10 rounded-full bg-[#3FA568] text-white grid place-items-center anim-pop" style={{ animationDelay: `${k * 0.5}s` }}><Ic n="link" s={22} /></span></div>)}</div>}
      {i === 4 && <div className="relative"><Person kind="pharmacist" s={190} /><div className="absolute -right-8 top-4 anim-float"><Paper s={100} /></div><div className="absolute -left-6 bottom-4 w-16 h-16 rounded-full bg-[#D9D5F0] grid place-items-center anim-pulse"><Ic n="zoom" s={36} /></div></div>}
      {i === 5 && <div className="anim-pop text-[#3FA568] relative"><Ic n="shield" s={200} w={1.6} /><div className="absolute inset-0 grid place-items-center text-[#3FA568]"><Ic n="check" s={90} w={3} /></div></div>}
    </div>
  );
}
const STAGE_ICONS = ["camera", "image", "cabinet", "link", "help", "shield"];
export function Processing() {
  const { v, approved, go, lang } = useApp();
  const [i, setI] = useState(0);
  useEffect(() => {
    setI(v === "success" ? 5 : v === "pending" ? 4 : v === "failed" ? 1 : 0);
    if (v !== "running") return;
    const t = setInterval(() => setI((x) => Math.min(x + 1, 4)), 2200);
    return () => clearInterval(t);
  }, [v]);
  const verified = (v === "success" || approved) && i >= 4;
  const stage = verified ? 5 : i;
  const failed = v === "failed";
  const waiting = !verified && !failed && i === 4;
  return (
    <Phone bg={failed ? "#FBE9E9" : verified ? "#B9DCC8" : waiting ? "#D9D5F0" : "#F7F5EE"}>
      <div className="h-full flex flex-col items-center justify-between py-10 px-5">
        <Companion s={100} wave={false} />
        {failed ? <div className="relative anim-pop"><Paper s={190} marks={false} /><div className="absolute -right-6 -bottom-4 w-24 h-24 rounded-full bg-[#C94B4B] text-white grid place-items-center"><Ic n="warn" s={52} /></div></div> : <StageArt i={stage} />}
        {waiting && <div className="flex gap-3 items-center"><Ic n="clock" s={36} />{[0, 1, 2].map((k) => <span key={k} className="w-3 h-3 rounded-full bg-[#194C3D] anim-twinkle" style={{ animationDelay: `${k * 0.4}s` }} />)}</div>}
        <div className="flex gap-2 items-center bg-white/70 rounded-full px-4 py-3">
          {STAGE_ICONS.map((ic, k) => <span key={k} className={`w-11 h-11 rounded-full grid place-items-center transition ${failed && k === 1 ? "bg-[#C94B4B] text-white" : k < stage ? "bg-[#3FA568] text-white" : k === stage ? "bg-[#F5CF79] anim-pulse" : "bg-[#194C3D]/10 text-[#194C3D]/40"}`}><Ic n={k < stage && !failed ? "check" : ic} s={22} /></span>)}
        </div>
        <div className="flex items-center gap-5">
          <IconBtn n="speaker" label="Listen" tone="amber" onClick={() => say(T(lang, verified ? "next" : "wait"), lang)} />
          {failed && <IconBtn n="replay" label="Try again" size={80} onClick={() => go("scan", "live")} />}
          {failed && <IconBtn n="help" label="Help" tone="secondary" onClick={() => go("voice", "idle")} />}
          {verified && <IconBtn n="right" label="Continue" size={88} pulse onClick={() => go("home", "morning")} />}
        </div>
      </div>
    </Phone>
  );
}

/* ---------- Animated medication story ---------- */
export function StoryFrame({ m, slot, kind, onYes, onNo, big }: { m: Med; slot: string; kind: string; onYes: () => void; onNo: () => void; big?: boolean }) {
  const t = slot === "evening" ? "evening" : sceneOf(slot as any);
  const { taken } = useApp() ?? {taken:{}};
  const stage = plantStage(taken);
  return (
    <div className="w-full h-full grid place-items-center">
      {kind === "recognise" && <div className="relative"><div className="rounded-[40px] bg-white p-5 shadow-xl border-4" style={{ borderColor: m.color }}><Pack m={m} s={230} /></div><div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white shadow-xl grid place-items-center anim-pulse"><Sym k={m.sym} s={80} /></div></div>}
      {kind === "time" && <div className="w-[300px] h-[300px] rounded-[48px] overflow-hidden shadow-xl relative"><Scene t={t} className="absolute inset-0 w-full h-full" />{slot === "clock" && <div className="absolute inset-0 grid place-items-center"><div className="anim-pop bg-white/90 rounded-full p-2"><ClockFace h={4} m={30} s={150} /></div></div>}</div>}
      {kind === "food" && <div className="flex flex-col items-center gap-5"><div className="rounded-[40px] bg-white p-6 shadow-xl"><Person kind="eating" s={220} /></div><FoodSeq m={m} s={64} /></div>}
      {kind === "dose" && <div className="rounded-[40px] bg-white p-8 shadow-xl anim-pop"><div className="scale-[1.9] origin-center my-8 mx-6"><Dose m={m} s={72} /></div></div>}
      {kind === "take" && <div className="relative rounded-[40px] bg-white p-6 shadow-xl w-[300px] h-[320px] grid place-items-center"><Person kind="patient" s={210} />
        <div className="absolute right-6 bottom-8 anim-mouth" style={{ width: 22, height: 22 }}><Dose m={{ ...m, n: 1, form: m.form === "liquid" ? "tablet" : m.form }} s={26} /></div>
        <div className="absolute left-5 bottom-6"><svg width="46" height="64" viewBox="0 0 46 64"><path d="M4 4h38l-4 54a4 4 0 01-4 4H12a4 4 0 01-4-4z" fill="#DAEAF5" stroke="#4A90D9" strokeWidth="3" /><path d="M7 26h32l-2 32H11z" fill="#4A90D9" opacity=".5" /></svg></div></div>}
      {kind === "confirm" && <div className="flex flex-col items-center gap-8"><Companion s={120} wave={false} /><div className="flex items-center gap-8"><IconBtn n="x" label="Not taken" tone="secondary" size={84} onClick={onNo} /><IconBtn n="check" label="Taken" tone="green" size={128} pulse onClick={onYes} /></div></div>}
      {kind === "done" && <div className="flex flex-col items-center gap-2 relative"><div className="absolute inset-0 pointer-events-none">{[[20, 30], [260, 20], [40, 200], [250, 190]].map(([x, y], i) => <span key={i} className="absolute text-[#F4B63F] anim-twinkle" style={{ left: x, top: y, animationDelay: `${i * 0.4}s` }}><Ic n="heart" s={22} /></span>)}</div><Plant stage={stage} s={170} /><div className="text-[#3FA568] anim-pop -mt-2"><Ic n="check" s={64} w={3.6} /></div></div>}
    </div>
  );
}
const KINDS = ["recognise", "time", "food", "dose", "take", "confirm", "done"];
export function Story() {
  const { medId, slot, lang, go, take, reduced, taken } = useApp();
  const m = med(medId);
  const kinds = KINDS.filter((k) => k !== "food" || m.food !== "none");
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setI(0); setPlaying(false); hush(); }, [medId, slot]);
  const k = kinds[i];
  const phrase = () => {
    const tk = slot === "clock" ? "tc" : slot === "morning" ? "tm" : slot === "afternoon" ? "ta" : "tn";
    return { recognise: T(lang, "s1"), time: T(lang, tk), food: T(lang, m.food === "before" ? "fb" : "fa"), dose: T(lang, "s4"), take: T(lang, "s5"), confirm: T(lang, "s6"), done: T(lang, "s7") }[k]!;
  };
  useEffect(() => {
    if (!playing) return;
    let active = true;
    const finish = () => {
      if (!active) return;
      if (k === "confirm" || k === "done") setPlaying(false);
      else setI(x => Math.min(x+1,kinds.length-1));
    };
    say(phrase(),lang,finish,()=>{if(active) setPlaying(false);});
    return () => { active=false; hush(); };
  }, [playing, i, lang]);
  const bg = { morning: "#F9E5B4", afternoon: "#DAEAF5", clock: "#DAEAF5", night: "#E4DEF2" }[slot];
  const key = `${m.id}-${slot}`;
  return (
    <Phone bg={bg}>
      <div className="h-full flex flex-col px-5 pt-7 pb-6">
        <div className="flex justify-between items-center"><IconBtn n="x" label="Close" tone="ghost" size={52} onClick={() => go("home")} /><Dots n={kinds.length} i={i} /><IconBtn n="speaker" label="Listen" tone="amber" size={52} onClick={() => say(phrase(), lang)} /></div>
        <div className="flex-1 mt-3 mb-3 relative" key={k}><div className="absolute inset-0 anim-up"><StoryFrame m={m} slot={slot} kind={k}
          onYes={() => { take(key); setI(kinds.length - 1); }} onNo={() => go("reminder", "attention")} /></div></div>
        <div className="flex items-center justify-between">
          <IconBtn n="left" label="Previous" tone="secondary" disabled={i === 0} onClick={() => { setPlaying(false); setI(i - 1); }} />
          <IconBtn n="replay" label="Replay" tone="secondary" size={56} onClick={() => { setI(0); setPlaying(!reduced); }} />
          <IconBtn n={playing ? "pause" : "play"} label="Play or pause" tone="amber" size={76} onClick={() => { if (playing) { setPlaying(false); hush(); } else setPlaying(true); }} />
          {k === "done" ? <IconBtn n="plant" label="Journey" tone="green" onClick={() => go("journey", "live")} /> : <IconBtn n="right" label="Next" disabled={k === "confirm" && !taken[key] && false} onClick={() => { setPlaying(false); setI(Math.min(i + 1, kinds.length - 1)); }} />}
        </div>
      </div>
    </Phone>
  );
}

/* ---------- Reminders ---------- */
export function Reminder() {
  const { v, medId, slot, go, lang, take } = useApp();
  const m = med(medId);
  const t = sceneOf(slot);
  const state = v || "full";
  const missed = state === "missed" || state === "attention";
  const bg = missed ? "#FBE9E9" : { morning: "#F9E5B4", afternoon: "#DAEAF5", night: "#E4DEF2" }[t];
  if (state === "compact")
    return (
      <Phone><div className="p-4 pt-10 opacity-100"><div className="rounded-[30px] bg-white shadow-[0_14px_30px_rgba(25,76,61,.25)] overflow-hidden anim-up">
        <div className="relative h-[70px]"><Scene t={t} className="absolute inset-0 w-full h-full" /><div className="absolute right-3 top-2 anim-pulse"><Ic n="bell" s={44} /></div></div>
        <div className="flex items-center gap-3 p-3"><Pack m={m} s={84} /><div className="flex-1 flex flex-col items-center gap-1"><Dose m={m} s={36} /></div><div className="w-14 h-14 rounded-full grid place-items-center bg-[#F7F5EE]"><Sym k={m.sym} s={40} /></div></div>
        <div className="flex gap-3 p-3 pt-0"><IconBtn n="speaker" label="Listen" size={56} onClick={() => say(T(lang, "next"), lang)} /><IconBtn n="play" label="Guide" tone="amber" size={56} onClick={() => go("story", m.id, slot)} /><div className="flex-1" /><IconBtn n="check" label="Taken" tone="green" size={56} onClick={() => { take(`${m.id}-${slot}`); go("reminder", "completed"); }} /></div>
      </div><div className="mt-6 opacity-40 pointer-events-none grid grid-cols-3 gap-3">{[0, 1, 2].map((k) => <div key={k} className="skeleton h-28 rounded-3xl" />)}</div></div></Phone>
    );
  return (
    <Phone bg={bg}>
      <div className="relative h-full flex flex-col items-center px-5 pt-10 pb-8">
        <div className="absolute inset-x-0 top-0 h-[230px]">{!missed ? <Scene t={t} className="w-full h-full" /> : <div className="w-full h-full bg-[#F4D3D3]" />}</div>
        <div className="relative w-full flex justify-between"><div className={`w-16 h-16 rounded-full grid place-items-center ${missed ? "bg-[#C94B4B] text-white" : "bg-white anim-pulse"}`}><Ic n={missed ? "warn" : state === "completed" ? "check" : "bell"} s={34} /></div><div className="flex gap-2 items-center bg-white/80 rounded-full px-3 h-12 text-[#194C3D]"><Ic n="bell" s={22} /><Ic n="speaker" s={22} /></div></div>
        <div className="relative mt-16 rounded-[36px] bg-white p-4 shadow-xl flex items-center gap-3 w-full">
          <div className="rounded-3xl bg-[#F7F5EE] p-2 border-4" style={{ borderColor: missed ? "#C94B4B" : m.color }}><Pack m={m} s={130} /></div>
          <div className="flex-1 flex flex-col items-center gap-3"><div className="w-16 h-16 rounded-full bg-[#F7F5EE] grid place-items-center anim-pulse"><Sym k={m.sym} s={46} /></div><Dose m={m} s={44} /></div>
          {state === "completed" && <div className="absolute -top-6 -right-2 w-20 h-20 rounded-full bg-[#3FA568] text-white grid place-items-center anim-pop"><Ic n="check" s={46} w={3.4} /></div>}
        </div>
        <div className="flex-1" />
        {missed ? (
          <div className="flex flex-col items-center gap-6 w-full"><Companion s={90} wave={false} />
            <div className="flex items-center gap-6"><IconBtn n="speaker" label="Listen" tone="amber" size={64} onClick={() => say(T(lang, "missed"), lang)} /><IconBtn n="help" label="Get help from a health worker" tone="caution" size={104} pulse onClick={() => say(T(lang, "help"), lang)} /></div></div>
        ) : state === "completed" ? (
          <div className="flex items-center gap-6"><IconBtn n="plant" label="Journey" tone="green" size={88} pulse onClick={() => go("journey", "live")} /></div>
        ) : (
          <div className="flex flex-col items-center gap-5 w-full">
            <div className="flex gap-5 items-center"><IconBtn n="speaker" label="Listen" size={76} onClick={() => say(T(lang, "next"), lang)} /><IconBtn n="play" label="Animated guide" tone="amber" size={76} onClick={() => go("story", m.id, slot)} /></div>
            <div className="flex gap-8 items-center"><IconBtn n="help" label="Help" tone="secondary" size={68} onClick={() => say(T(lang, "help"), lang)} /><IconBtn n="check" label="Taken" tone="green" size={104} pulse onClick={() => { take(`${m.id}-${slot}`); go("reminder", "completed"); }} /></div>
          </div>
        )}
      </div>
    </Phone>
  );
}

/* ---------- Journey ---------- */
export function Journey() {
  const { v, taken, lang, go } = useApp();
  const live = plantStage(taken);
  const forced = ["seed", "sprout", "small", "growing", "bloom"].indexOf(v);
  const stage = forced >= 0 ? forced : live;
  const days = ["d", "d", "d", "d", "d", "g", "d", "d", "d", "d", "t", "u", "u", "u"];
  const todayDone = Object.values(taken).some(Boolean);
  const rows = [days.slice(0, 5), days.slice(5, 10).reverse(), days.slice(10)];
  return (
    <Phone bg="#E8F3EC">
      <div className="h-full overflow-y-auto pb-[110px] px-4 pt-6">
        <div className="flex justify-between items-center"><IconBtn n="left" label="Back" tone="ghost" size={52} onClick={() => go("home")} /><div className="flex gap-1 items-end bg-white/70 rounded-full px-4 h-12">{[0, 1, 2, 3, 4].map((k) => <span key={k} className={`w-3 rounded-full ${k <= stage ? "bg-[#3FA568]" : "bg-[#194C3D]/15"}`} style={{ height: 10 + k * 5 }} />)}</div><IconBtn n="speaker" label="Listen" tone="amber" size={52} onClick={() => say(T(lang, "journey"), lang)} /></div>
        <div className="grid place-items-center mt-2 relative"><div className="absolute inset-x-6 bottom-0 top-10 rounded-[60px] bg-white/70" /><div className="relative" key={stage}><Plant stage={stage} s={220} /></div></div>
        <div className="mt-4 rounded-[32px] bg-white p-4 shadow-[0_8px_18px_rgba(25,76,61,.1)] flex flex-col gap-4">
          {rows.map((r, ri) => (
            <div key={ri} className={`flex items-center ${ri === 2 ? "justify-start gap-4" : "justify-between"}`}>
              {r.map((d, k) => {
                const isT = d === "t";
                const cls = d === "d" ? "bg-[#3FA568] text-white" : isT ? (todayDone ? "bg-[#3FA568] text-white" : "bg-[#F5CF79] anim-pulse ring-4 ring-[#F5CF79]/40") : d === "g" ? "bg-[#DAEAF5] text-[#194C3D]/60 border-2 border-dashed border-[#194C3D]/30" : "bg-[#194C3D]/10";
                return <span key={k} className={`w-[52px] h-[52px] rounded-full grid place-items-center ${cls}`}>{d === "d" || (isT && todayDone) ? <Ic n="check" s={26} w={3} /> : d === "g" ? <span className="w-2 h-2 rounded-full bg-[#194C3D]/40" /> : isT ? <Ic n="sun" s={26} /> : <span className="w-2.5 h-2.5 rounded-full bg-[#194C3D]/30" />}</span>;
              })}
              {ri === 2 && <span className="ml-auto text-[#F4B63F]"><Companion s={60} wave /></span>}
            </div>
          ))}
        </div>
      </div>
      <NavBar active="home" />
    </Phone>
  );
}

/* ---------- Voice ---------- */
export function Voice() {
  const { v, lang, go, medId, slot } = useApp();
  const [st, setSt] = useState(v || "idle");
  const [spd, setSpd] = useState(1);
  const timers = useRef<number[]>([]);
  useEffect(() => { setSt(v || "idle"); }, [v]);
  useEffect(() => () => { timers.current.forEach(clearTimeout); hush(); }, []);
  const play = (text: string) => {
    timers.current.forEach(clearTimeout); setSt("loading");
    setSt("playing"); say(text,lang,()=>setSt("completed"),()=>setSt("failed"));
  };
  const topics: [string, string, string][] = [["cabinet", "next", "next"], ["shield", "s1", "approved"], ["camera", "cabinet", "packaging"], ["clock", "journey", "schedule"], ["help", "help", "help"]];
  const speaking = st === "playing";
  const bg = st === "failed" ? "#FBE9E9" : "#DAEAF5";
  return (
    <Phone bg={bg}>
      <div className="h-full flex flex-col items-center px-5 pt-8 pb-[110px]">
        <div className="relative mt-2"><div className={`absolute inset-[-24px] rounded-full bg-white/60 ${speaking ? "anim-pulse" : ""}`} /><div className="relative"><Companion s={190} speaking={speaking} wave={st === "idle"} /></div>
          {st === "loading" && <div className="absolute -right-4 top-4 w-14 h-14 rounded-full bg-white grid place-items-center"><span className="w-7 h-7 rounded-full border-4 border-[#194C3D] border-t-transparent" style={{ animation: "spin 0.9s linear infinite" }} /></div>}
          {st === "failed" && <div className="absolute -right-4 top-4 w-16 h-16 rounded-full bg-[#C94B4B] text-white grid place-items-center anim-pop"><Ic n="warn" s={36} /></div>}
          {st === "completed" && <div className="absolute -right-4 top-4 w-16 h-16 rounded-full bg-[#3FA568] text-white grid place-items-center anim-pop"><Ic n="check" s={36} w={3.4} /></div>}</div>
        <div className="w-full rounded-[28px] bg-white mt-6 px-4 py-3">{st === "loading" ? <div className="skeleton h-[70px] rounded-2xl" /> : <Wave active={speaking} />}</div>
        <div className="flex items-center gap-4 mt-5">
          <IconBtn n="replay" label="Replay" tone="secondary" size={58} onClick={() => play(T(lang, "next"))} />
          <IconBtn n={speaking ? "pause" : "play"} label="Play or pause" size={88} tone={st === "failed" ? "caution" : "primary"} onClick={() => { if (speaking) { setSt("paused"); hush(); timers.current.forEach(clearTimeout); } else play(T(lang, "next")); }} />
          <IconBtn n="mic" label="Microphone" tone="secondary" size={58} />
        </div>
        <div className="flex gap-3 mt-4">{[[0.75, "slow"], [1, "norm"], [1.5, "fast"]].map(([r, ic]) => <button key={ic as string} aria-label="Speed" onClick={() => setSpd(r as number)} className={`w-[72px] h-12 rounded-full grid place-items-center ${spd === r ? "bg-[#194C3D] text-white" : "bg-white"}`}><Ic n={ic as string} s={26} /></button>)}</div>
        <div className="flex-1" />
        <div className="flex gap-3">{topics.map(([ic, k, id]) => <button key={id} aria-label={id} onClick={() => (id === "schedule" ? go("schedule") : id === "packaging" ? go("cabinet") : play(T(lang, k)))} className="w-[58px] h-[58px] rounded-2xl bg-white grid place-items-center shadow active:scale-95"><Ic n={ic} s={30} /></button>)}</div>
      </div>
      <NavBar active="voice" />
    </Phone>
  );
}
