import React, { useEffect, useState } from "react";
import { Ctx, SLOTS, SCHED, type Lang, type Slot } from "./data";
import { Welcome, Language, Onboarding, Home, Schedule, Cabinet, MedicineDetail } from "./patient1";
import { Scanner, Processing, Story, Reminder, Journey, Voice } from "./patient2";
import { Caregiver, Pharmacist, System } from "./pro";
import { MedicineLookup } from "./lookup";
import type { LookupResult } from "./lookupTypes";

const SECTIONS: { id: string; label: string; screen: string; variants?: [string, string][] }[] = [
  { id: "sys", label: "Design system", screen: "system" },
  { id: "welcome", label: "Welcome", screen: "welcome" },
  { id: "lang", label: "Language selection", screen: "language" },
  { id: "onb", label: "Patient onboarding", screen: "onboard", variants: [["A", "Photograph"], ["B", "Pharmacist"], ["C", "Follow guide"]] },
  { id: "home", label: "Patient dashboard", screen: "home", variants: [["morning", "Morning"], ["afternoon", "Afternoon"], ["night", "Night"]] },
  { id: "scan", label: "Prescription scanning", screen: "scan", variants: ["permission", "live", "gallery", "preview", "crop", "poorlight", "blur", "unreadable", "failed", "success"].map((x) => [x, x] as [string, string]) },
  { id: "proc", label: "Processing", screen: "process", variants: [["running", "Running"], ["pending", "Pending review"], ["success", "Approved"], ["failed", "Failed"]] },
  { id: "lookup", label: "Live medicine lookup", screen: "lookup" },
  { id: "cab", label: "Medicine cabinet", screen: "cabinet" },
  { id: "med", label: "Medicine detail", screen: "medicine", variants: [["a", "Flower"], ["b", "Leaf"], ["c", "Butterfly"], ["d", "Star"]] },
  { id: "story", label: "Medication stories", screen: "story", variants: [["a", "Tablets, after food"], ["b", "Capsule, before food"], ["c", "Liquid"], ["d", "Tablet, any time"]] },
  { id: "sched", label: "Schedule", screen: "schedule" },
  { id: "rem", label: "Reminders", screen: "reminder", variants: [["full", "Full screen"], ["compact", "Compact"], ["completed", "Completed"], ["missed", "Missed"], ["attention", "Attention"]] },
  { id: "jour", label: "Medication journey", screen: "journey", variants: [["live", "Live"], ["seed", "Seed"], ["sprout", "Sprout"], ["small", "Small"], ["growing", "Growing"], ["bloom", "Bloom"]] },
  { id: "voice", label: "Voice assistance", screen: "voice", variants: ["idle", "loading", "playing", "paused", "completed", "failed"].map((x) => [x, x] as [string, string]) },
  { id: "care", label: "Caregiver dashboard", screen: "caregiver", variants: [["desktop", "Desktop"], ["mobile", "Mobile"]] },
  { id: "pharm", label: "Pharmacist dashboard", screen: "pharmacist", variants: [["overview", "Overview"], ["review", "Review workspace"]] },
];
const PRO = ["caregiver", "pharmacist", "system"];
const defV: Record<string, string> = { onboard: "A", home: "morning", scan: "permission", process: "running", medicine: "a", story: "a", reminder: "full", journey: "live", voice: "idle", caregiver: "desktop", pharmacist: "overview" };

export default function App() {
  const [screen, setScreen] = useState("welcome");
  const [v, setV] = useState("");
  const [lang, setLang] = useState<Lang>("en");
  const [time, setTime] = useState<Slot>("morning");
  const [slot, setSlot] = useState<Slot>("morning");
  const [medId, setMedId] = useState("a");
  const [taken, setTaken] = useState<Record<string, boolean>>({});
  const [approved, setApproved] = useState(false);
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);
  const [reduced, setReduced] = useState(false);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const f = () => setScale(Math.min(1, (window.innerHeight - 24) / 860));
    f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f);
  }, []);
  const go = (s: string, nv?: string, sl?: Slot) => {
    const val = nv === undefined || nv === "" ? (screen === s ? v : defV[s] ?? "") : nv;
    if (s === "home" && (SLOTS as string[]).includes(val)) setTime(val as Slot);
    if (s === "story" || s === "medicine" || s === "reminder") {
      if (s !== "reminder") setMedId(s === "story" ? val : val || "a");
      if (sl) setSlot(sl);
      else if (s === "story") setSlot(SLOTS.find((x) => SCHED[x].includes(val)) || "morning");
      if (s === "reminder" && sl) setMedId(SCHED[sl][0] || "a");
    }
    setScreen(s); setV(val);
  };
  const ctx = { lookupResult, setLookupResult, lang, setLang, go, v, time, slot, medId, taken, take: (k: string) => setTaken((t) => ({ ...t, [k]: true })), approved, setApproved, reduced };
  const view: Record<string, React.ReactNode> = { lookup: <MedicineLookup />, welcome: <Welcome />, language: <Language />, onboard: <Onboarding />, home: <Home />, schedule: <Schedule />, cabinet: <Cabinet />, medicine: <MedicineDetail />, scan: <Scanner />, process: <Processing />, story: <Story />, reminder: <Reminder />, journey: <Journey />, voice: <Voice />, caregiver: <Caregiver />, pharmacist: <Pharmacist />, system: <System /> };
  const sec = SECTIONS.find((s) => s.screen === screen) || SECTIONS.find((s) => (screen === "schedule" ? s.id === "sched" : false));
  const pro = PRO.includes(screen) && !(screen === "caregiver" && v === "mobile");
  return (
    <Ctx.Provider value={ctx}>
      <div className={`h-screen flex ${reduced ? "rm" : ""}`}>
        <aside className="hidden md:flex w-[250px] shrink-0 flex-col bg-[#194C3D] text-white p-4 overflow-y-auto gap-1">
          <div className="font-semibold text-lg mb-1">Medication Companion</div>
          <div className="text-xs text-white/60 mb-3">Prototype navigator (not part of the patient UI)</div>
          {SECTIONS.map((s) => (
            <div key={s.id}>
              <button onClick={() => go(s.screen, defV[s.screen] ?? "")} className={`w-full text-left px-3 min-h-[40px] rounded-xl text-sm ${sec?.id === s.id ? "bg-white/20 font-semibold" : "hover:bg-white/10 text-white/80"}`}>{s.label}</button>
              {sec?.id === s.id && s.variants && <div className="flex flex-wrap gap-1 px-2 py-2">{s.variants.map(([id, l]) => <button key={id} onClick={() => go(s.screen, id)} className={`text-xs px-2.5 py-1.5 rounded-full ${v === id ? "bg-[#F5CF79] text-[#194C3D]" : "bg-white/10"}`}>{l}</button>)}</div>}
            </div>
          ))}
          <div className="mt-3 pt-3 border-t border-white/15 flex flex-col gap-2 text-xs">
            <button onClick={() => setApproved(!approved)} className="px-3 min-h-[40px] rounded-xl bg-white/10 text-left">Pharmacist approval: {approved ? "approved" : "pending"}</button>
            <button onClick={() => setReduced(!reduced)} className="px-3 min-h-[40px] rounded-xl bg-white/10 text-left">Reduced motion: {reduced ? "on" : "off"}</button>
            <button onClick={() => { setTaken({}); setApproved(false); setLookupResult(null); go("welcome"); }} className="px-3 min-h-[40px] rounded-xl bg-white/10 text-left">Reset prototype</button>
            <p className="text-white/50 leading-snug">Original schedule and approval screens use demo data. Live medicine lookup uses Gemini and optional online packet image search. OCR and ElevenLabs are not connected.</p>
          </div>
        </aside>
        <main className={`flex-1 overflow-auto p-3 ${pro ? "" : "grid place-items-center"}`}>
          {pro ? view[screen] : <div style={{ transform: `scale(${scale})`, transformOrigin: "center", height: 844 * scale + 16 * scale }} className="grid place-items-center"><div style={{ width: 406 }} className="grid place-items-center">{view[screen]}</div></div>}
        </main>
      </div>
    </Ctx.Provider>
  );
}
