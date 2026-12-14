import React, { useState } from "react";
import { Ic, Sym, Pack, Dose, FoodSeq, Scene, TimeIcon, Companion, Paper, StateBadge, Wave, Plant, Meal } from "./art";
import { useApp, MEDS, med, SLOTS, SCHED, sceneOf, type Lang } from "./data";
import { IconBtn, Dots } from "./ui";

const Card = ({ title, children, className = "", icon }: { title: string; children: React.ReactNode; className?: string; icon?: string }) => (
  <section className={`bg-white rounded-3xl p-5 shadow-[0_4px_16px_rgba(25,76,61,.08)] border border-[#194C3D]/8 ${className}`}>
    <h3 className="font-semibold text-[#194C3D] flex items-center gap-2 mb-3">{icon && <Ic n={icon} s={20} />}{title}</h3>{children}
  </section>
);
const Btn = ({ children, tone = "primary", onClick, disabled, className = "" }: { children: React.ReactNode; tone?: "primary" | "secondary" | "danger" | "amber"; onClick?: () => void; disabled?: boolean; className?: string }) => (
  <button onClick={onClick} disabled={disabled} className={`min-h-[48px] px-5 rounded-2xl font-medium flex items-center justify-center gap-2 transition active:scale-[.98] disabled:opacity-40 disabled:cursor-not-allowed ${{ primary: "bg-[#194C3D] text-white", secondary: "bg-white border-2 border-[#194C3D]/20 text-[#194C3D]", danger: "bg-white border-2 border-[#C94B4B] text-[#C94B4B]", amber: "bg-[#F5CF79] text-[#194C3D]" }[tone]} ${className}`}>{children}</button>
);
const Toggle = ({ on, set, label }: { on: boolean; set: (b: boolean) => void; label: string }) => (
  <button role="switch" aria-checked={on} onClick={() => set(!on)} className="flex items-center justify-between w-full min-h-[48px] text-left"><span>{label}</span><span className={`w-14 h-8 rounded-full p-1 transition ${on ? "bg-[#3FA568]" : "bg-[#194C3D]/20"}`}><span className={`block w-6 h-6 rounded-full bg-white transition ${on ? "translate-x-6" : ""}`} /></span></button>
);
const Pill = ({ children, c }: { children: React.ReactNode; c: string }) => <span className="text-xs font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1" style={{ background: c + "26", color: c === "#F5CF79" ? "#8A6A12" : c }}>{children}</span>;

/* ---------- Caregiver ---------- */
export function Caregiver() {
  const { v, go, lang, setLang, taken, time } = useApp();
  const mobile = v === "mobile";
  const [pt, setPt] = useState(0);
  const [rem, setRem] = useState({ sound: true, vib: true, family: false });
  const [uploaded, setUploaded] = useState(false);
  const pts = [{ n: "Kamala Devi", r: "Mother, 68", l: "Hindi" }, { n: "Ravi Kumar", r: "Father, 74", l: "Marathi" }];
  const hist: [string, string, string][] = [["Today 08:05", "Flower tablets, Leaf capsule", "taken"], ["Yesterday 20:10", "Flower tablets, Star tablet", "taken"], ["Yesterday 16:30", "Butterfly liquid", "missed"], ["Yesterday 08:12", "Flower tablets, Leaf capsule", "taken"]];
  const body = (
    <div className={`grid gap-4 ${mobile ? "" : "grid-cols-3"}`}>
      <div className={`${mobile ? "" : "col-span-2"} flex flex-col gap-4`}>
        <div className="rounded-3xl p-5 bg-[#FBE9E9] border border-[#C94B4B]/40 flex items-start gap-3"><StateBadge state="missed" s={44} /><div className="flex-1"><b className="text-[#C94B4B]">Missed-dose alert</b><p className="text-sm mt-1">Butterfly liquid (4:30 pm) was not recorded yesterday. Do not advise extra doses. Please contact the pharmacist.</p></div><Btn tone="danger" className="!px-3 text-sm">Contact pharmacist</Btn></div>
        <Card title={`Today's schedule · ${pts[pt].n}`} icon="clock">
          {SLOTS.map((s) => (
            <div key={s} className="flex items-center gap-3 py-2 border-t first:border-0 border-[#194C3D]/10">
              <TimeIcon t={s} s={36} /><div className="w-28 text-sm font-medium capitalize">{s === "clock" ? "4:30 pm" : s}</div>
              <div className="flex-1 flex gap-2 flex-wrap">{SCHED[s].length ? SCHED[s].map((id) => <span key={id} className="flex items-center gap-1.5 bg-[#F7F5EE] rounded-full pl-1 pr-3 py-1 text-sm"><Sym k={med(id).sym} s={24} />{med(id).form === "liquid" ? "2 doses" : `${med(id).n} ${med(id).form}`}</span>) : <span className="text-sm text-[#194C3D]/50">No medication</span>}</div>
              {SCHED[s].length > 0 && <Pill c={s === "morning" ? "#3FA568" : s === "clock" ? "#C94B4B" : "#F5CF79"}>{s === "morning" ? "Recorded" : s === "clock" ? "Missed" : "Upcoming"}</Pill>}
            </div>
          ))}
        </Card>
        <Card title="Medication history" icon="replay">{hist.map(([t, d, s]) => <div key={t} className="flex items-center gap-3 py-2 border-t first:border-0 border-[#194C3D]/10 text-sm"><StateBadge state={s} s={28} /><span className="w-36 text-[#194C3D]/60">{t}</span><span className="flex-1">{d}</span></div>)}</Card>
      </div>
      <div className="flex flex-col gap-4">
        <Card title="Recorded adherence (7 days)" icon="plant"><div className="flex items-end gap-2 h-24">{[4, 4, 3, 4, 4, 2, 3].map((h, i) => <div key={i} className="flex-1 rounded-t-lg" style={{ height: h * 22, background: h === 4 ? "#3FA568" : "#F5CF79" }} />)}</div><p className="text-xs text-[#194C3D]/60 mt-2">Shows recorded doses only. It is not a measure of recovery.</p></Card>
        <Card title="Preview of patient plan" icon="image">
          <div className="rounded-2xl bg-[#F7F5EE] p-3 flex flex-col gap-2">{SLOTS.filter((s) => SCHED[s].length).map((s) => <div key={s} className="flex items-center gap-2 bg-white rounded-xl p-2"><TimeIcon t={s} s={32} />{SCHED[s].map((id) => <span key={id} className="flex items-center gap-1"><Sym k={med(id).sym} s={26} /><Dose m={med(id)} s={22} /></span>)}</div>)}</div>
          <p className="text-xs mt-2 text-[#194C3D]/60 flex gap-1 items-center"><Ic n="shield" s={14} /> Instructions are locked. Only the pharmacist can change them.</p>
          <Btn tone="secondary" className="w-full mt-3" onClick={() => go("schedule")}>Open patient view</Btn>
        </Card>
        <Card title="Reminder settings" icon="bell"><Toggle label="Gentle sound" on={rem.sound} set={(b) => setRem({ ...rem, sound: b })} /><Toggle label="Vibration" on={rem.vib} set={(b) => setRem({ ...rem, vib: b })} /><Toggle label="Alert me on missed dose" on={rem.family} set={(b) => setRem({ ...rem, family: b })} /></Card>
        <Card title="Spoken language" icon="speaker"><div className="grid grid-cols-2 gap-2">{([["en", "English"], ["hi", "Hindi"], ["mr", "Marathi"], ["ta", "Tamil"]] as [Lang, string][]).map(([l, n]) => <button key={l} onClick={() => setLang(l)} className={`min-h-[48px] rounded-2xl border-2 ${lang === l ? "bg-[#194C3D] text-white border-[#194C3D]" : "border-[#194C3D]/15"}`}>{n}</button>)}</div></Card>
        <Card title="Assisted prescription upload" icon="camera">{uploaded ? <div className="flex items-center gap-3 text-sm"><Paper s={56} /><div className="flex-1"><b>Uploaded for pharmacist review</b><br /><span className="text-[#194C3D]/60">You cannot edit medicines. The pharmacist will verify.</span></div></div> : <Btn tone="amber" className="w-full" onClick={() => { setUploaded(true); go("scan", "live"); }}><Ic n="camera" s={20} />Scan or upload prescription</Btn>}</Card>
      </div>
    </div>
  );
  const head = (
    <div className="flex items-center gap-3 flex-wrap mb-4">
      <Companion s={48} wave={false} /><div className="flex-1"><h1 className="text-xl font-semibold">Caregiver</h1><p className="text-sm text-[#194C3D]/60">Supporting your family safely</p></div>
      <div className="flex gap-2">{pts.map((p, i) => <button key={p.n} onClick={() => setPt(i)} className={`min-h-[48px] px-4 rounded-2xl text-left ${pt === i ? "bg-[#194C3D] text-white" : "bg-white"}`}><div className="text-sm font-medium">{p.n}</div><div className="text-xs opacity-70">{p.r} · {p.l}</div></button>)}</div>
    </div>
  );
  return mobile ? (
    <div className="w-[390px] h-[844px] rounded-[44px] overflow-y-auto border-[8px] border-[#194C3D] bg-[#F7F5EE] p-4 shadow-2xl">{head}{body}</div>
  ) : <div className="w-full max-w-[1200px] mx-auto bg-[#F7F5EE] rounded-3xl p-8 shadow-2xl">{head}{body}</div>;
}

/* ---------- Pharmacist ---------- */
const NAV: [string, string][] = [["home", "Overview"], ["clock", "Pending reviews"], ["check", "Approved"], ["help", "Clarification"], ["heart", "Patient records"], ["cabinet", "Packaging library"]];
const queue = [["Kamala Devi", "Hindi", "Today 09:12", "Pending", "#F5CF79"], ["Ravi Kumar", "Marathi", "Today 08:40", "Needs clarification", "#C94B4B"], ["Meena S.", "Tamil", "Yesterday", "Approved", "#3FA568"], ["John D.", "English", "Yesterday", "Approved", "#3FA568"]];
export function Pharmacist() {
  const { v, go, approved, setApproved } = useApp();
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [name, setName] = useState<string | null>(null);
  const [strength, setStrength] = useState("500 mg ?");
  const [strOk, setStrOk] = useState(false);
  const [dur, setDur] = useState("");
  const [instr, setInstr] = useState("");
  const [pack, setPack] = useState<string | null>(null);
  const [sym, setSym] = useState<string | null>(null);
  const [reject, setReject] = useState(false);
  const cands = [["Amlodipine 5 mg tablet", "92%"], ["Amlodipine 10 mg tablet", "61%"], ["Amiodarone 200 mg tablet", "24%"]];
  const need = [name, strOk, dur.trim(), instr, pack, sym];
  const ready = need.every(Boolean);
  const m = MEDS[0];
  const chosenM = { ...m, sym: sym || m.sym, color: MEDS.find((x) => x.sym === sym)?.color || m.color };
  const St = ({ s }: { s: "ok" | "sug" | "miss" | "unc" }) => ({ ok: <Pill c="#3FA568"><Ic n="check" s={12} />Verified</Pill>, sug: <Pill c="#F5CF79">Suggested</Pill>, miss: <Pill c="#C94B4B">Missing</Pill>, unc: <Pill c="#7B5EA7">Uncertain</Pill> }[s]);
  const border = { ok: "#3FA568", sug: "#F5CF79", miss: "#C94B4B", unc: "#8B6FD6" };
  const F = ({ label, s, children }: { label: string; s: "ok" | "sug" | "miss" | "unc"; children: React.ReactNode }) => (
    <div className="rounded-2xl p-3 border-l-[6px] bg-white shadow-sm" style={{ borderColor: border[s] }}><div className="flex justify-between items-center mb-1.5"><label className="text-xs font-semibold uppercase tracking-wide text-[#194C3D]/60">{label}</label><St s={s} /></div>{children}</div>
  );
  const input = "w-full min-h-[48px] rounded-xl border-2 border-[#194C3D]/15 px-3 bg-[#F7F5EE] focus:outline-none focus:border-[#194C3D]";
  return (
    <div className="w-full max-w-[1440px] mx-auto bg-[#F7F5EE] rounded-3xl shadow-2xl flex overflow-hidden min-h-[860px]">
      <aside className="w-[240px] bg-[#194C3D] text-white p-5 flex flex-col gap-1 shrink-0">
        <div className="flex items-center gap-2 mb-6"><Companion s={44} wave={false} /><div><b>Pharmacist</b><div className="text-xs text-white/60">Verification desk</div></div></div>
        {NAV.map(([ic, l], i) => <button key={l} onClick={() => go("pharmacist", i === 1 ? "review" : "overview")} className={`min-h-[48px] px-3 rounded-xl flex items-center gap-3 text-left ${(v === "review" ? i === 1 : i === 0) ? "bg-white/15" : "text-white/75 hover:bg-white/10"}`}><Ic n={ic} s={20} />{l}</button>)}
        <div className="mt-auto rounded-2xl bg-white/10 p-3 text-xs text-white/80 flex gap-2"><Ic n="shield" s={18} />Every plan is signed by you. Patients only see approved instructions.</div>
      </aside>
      <main className="flex-1 p-8 min-w-0">
        <ol className="flex flex-wrap gap-1.5 text-[11px] mb-6 items-center">{["Image", "OCR model (demo)", "Gemini extraction", "Database match", "Pharmacist verification", "Adaption simplify", "ElevenLabs voice", "Zero-text plan"].map((s, i) => <li key={s} className="flex items-center gap-1.5"><span className={`px-2.5 py-1 rounded-full ${i === 4 ? "bg-[#F5CF79] font-semibold" : i < 4 ? "bg-[#B9DCC8]" : "bg-[#194C3D]/10"}`}>{s}</span>{i < 7 && <Ic n="right" s={12} />}</li>)}</ol>
        {v !== "review" ? (
          <>
            <h1 className="text-2xl font-semibold mb-1">Good morning</h1><p className="text-[#194C3D]/60 mb-6">All data shown is demonstration data. OCR integration is pending model evaluation.</p>
            <div className="grid grid-cols-5 gap-4 mb-6">{[["Pending reviews", "1", "#F5CF79"], ["Approved", approved ? "3" : "2", "#3FA568"], ["Need clarification", "1", "#C94B4B"], ["Patient records", "48", "#8B6FD6"], ["Packaging linked", "112", "#4A90D9"]].map(([l, n, c]) => <div key={l} className="bg-white rounded-3xl p-4 shadow-sm border-t-[6px]" style={{ borderColor: c }}><div className="text-3xl font-semibold">{n}</div><div className="text-sm text-[#194C3D]/60">{l}</div></div>)}</div>
            <Card title="Prescription queue" icon="clock">
              {queue.map(([n, l, t, s, c], i) => <div key={n} className="flex items-center gap-4 py-3 border-t first:border-0 border-[#194C3D]/10"><Paper s={44} /><div className="flex-1"><b>{n}</b><div className="text-sm text-[#194C3D]/60">{l} · {t}</div></div><Pill c={i === 0 && approved ? "#3FA568" : c}>{i === 0 && approved ? "Approved" : s}</Pill><Btn tone={i < 2 ? "primary" : "secondary"} onClick={() => go("pharmacist", "review")}>{i < 2 ? "Review" : "Open"}</Btn></div>)}
            </Card>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 mb-5"><div className="flex-1"><h1 className="text-2xl font-semibold">Review prescription · Kamala Devi</h1><p className="text-sm text-[#194C3D]/60">Demonstration prescription. Handwriting recognition shown here is a fixture, not model output.</p></div>{approved ? <Pill c="#3FA568"><Ic n="check" s={12} />Approved and released</Pill> : <Pill c="#F5CF79">Awaiting your decision</Pill>}</div>
            <div className="grid grid-cols-[400px_1fr] gap-6">
              <div className="flex flex-col gap-3">
                <div className="bg-[#2b2b28] rounded-3xl h-[520px] overflow-hidden grid place-items-center relative">
                  <div className="relative transition-transform" style={{ transform: `scale(${zoom}) rotate(${rot}deg)` }}>
                    <Paper s={440} />
                    <span className="absolute left-[44px] top-[74px] w-[210px] h-[36px] border-2 border-[#3FA568] bg-[#3FA568]/20 rounded" />
                    <span className="absolute left-[44px] top-[160px] w-[250px] h-[36px] border-2 border-[#3FA568] bg-[#3FA568]/20 rounded" />
                    <span className="absolute left-[44px] top-[214px] w-[160px] h-[36px] border-2 border-dashed border-[#F4B63F] bg-[#F5CF79]/30 rounded" />
                    <span className="absolute left-[44px] top-[310px] w-[230px] h-[36px] border-2 border-dashed border-[#8B6FD6] bg-[#8B6FD6]/20 rounded" />
                  </div>
                </div>
                <div className="flex gap-2 items-center"><IconBtn n="zoom" label="Zoom in" tone="secondary" size={48} onClick={() => setZoom(Math.min(1.8, zoom + 0.2))} /><IconBtn n="dash" label="Zoom out" tone="secondary" size={48} onClick={() => setZoom(Math.max(0.6, zoom - 0.2))} /><IconBtn n="rotate" label="Rotate" tone="secondary" size={48} onClick={() => setRot(rot + 90)} />
                  <div className="ml-auto flex gap-3 text-xs"><span className="flex items-center gap-1"><i className="w-3 h-3 border-2 border-[#3FA568] bg-[#3FA568]/30" />Detected</span><span className="flex items-center gap-1"><i className="w-3 h-3 border-2 border-dashed border-[#F4B63F]" />Uncertain</span></div></div>
                <Card title="OCR text (demo fixture)"><pre className="text-xs bg-[#F7F5EE] rounded-xl p-3 whitespace-pre-wrap font-mono">{"Tab. Amlod?pine 5/10 mg\n1 tab  mane + nocte  x ?\nafter / before food ??"}</pre></Card>
              </div>
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <F label="Medicine name" s={name ? "ok" : "sug"}><div className="flex flex-col gap-1.5">{cands.map(([c, p]) => <button key={c} onClick={() => setName(c)} aria-pressed={name === c} className={`min-h-[48px] rounded-xl border-2 px-3 flex items-center justify-between text-sm ${name === c ? "border-[#3FA568] bg-[#E3F3EA]" : "border-[#194C3D]/15"}`}><span>{c}</span><span className="text-xs text-[#194C3D]/60">{name === c ? "Selected" : `match ${p}`}</span></button>)}</div></F>
                  <div className="flex flex-col gap-3">
                    <F label="Generic name" s={name ? "ok" : "sug"}><input className={input} readOnly value={name ? "Amlodipine besylate" : "Select a medicine match"} /></F>
                    <F label="Strength" s={strOk ? "ok" : "unc"}><div className="flex gap-2"><input className={input} value={strength} onChange={(e) => { setStrength(e.target.value); setStrOk(false); }} /><Btn tone="secondary" onClick={() => setStrOk(!strength.includes("?") && strength.trim() !== "")} className="!px-3">Confirm</Btn></div></F>
                  </div>
                  <F label="Dosage" s="ok"><input className={input} readOnly value="1 tablet" /></F>
                  <F label="Frequency" s="ok"><input className={input} readOnly value="Morning and night (twice daily)" /></F>
                  <F label="Duration" s={dur.trim() ? "ok" : "miss"}><input className={input} placeholder="Required: enter days" value={dur} onChange={(e) => setDur(e.target.value)} /></F>
                  <F label="Administration" s={instr ? "ok" : "unc"}><div className="flex gap-2">{["Before food", "After food"].map((o) => <button key={o} onClick={() => setInstr(o)} aria-pressed={instr === o} className={`flex-1 min-h-[48px] rounded-xl border-2 text-sm ${instr === o ? "border-[#3FA568] bg-[#E3F3EA]" : "border-[#194C3D]/15"}`}>{o}</button>)}</div></F>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <F label="Verified packaging photo" s={pack ? "ok" : "miss"}><div className="flex gap-2">{MEDS.slice(0, 3).map((x) => <button key={x.id} onClick={() => setPack(x.id)} aria-pressed={pack === x.id} className={`rounded-xl p-1 border-2 bg-[#F7F5EE] ${pack === x.id ? "border-[#3FA568]" : "border-transparent"}`}><Pack m={x} s={64} /></button>)}</div><p className="text-[11px] text-[#194C3D]/60 mt-1">Demonstration packaging images</p></F>
                  <F label="Identification symbol sticker" s={sym ? "ok" : "miss"}><div className="flex gap-2">{MEDS.map((x) => <button key={x.sym} aria-label={x.sym} onClick={() => setSym(x.sym)} aria-pressed={sym === x.sym} className={`w-12 h-12 rounded-full grid place-items-center border-2 ${sym === x.sym ? "border-[#3FA568] bg-[#E3F3EA]" : "border-[#194C3D]/15"}`}><Sym k={x.sym} s={30} /></button>)}</div></F>
                </div>
                <Card title="Patient plan preview (zero text)" icon="image"><div className="flex items-center gap-6"><TimeIcon t="morning" s={52} /><Pack m={chosenM} s={90} /><Dose m={{ ...chosenM, food: "after" }} s={44} /><FoodSeq m={{ ...chosenM, food: instr === "Before food" ? "before" : "after" }} s={44} /><TimeIcon t="night" s={52} /></div></Card>
                <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
                  <div className="flex-1 text-sm flex gap-2 items-start"><span className="text-[#194C3D]"><Ic n="shield" s={22} /></span>{ready ? "All essential fields resolved. Approval will be recorded under your name." : `${need.filter((x) => !x).length} essential item(s) unresolved. Approval is disabled until resolved.`}</div>
                  <Btn tone="danger" onClick={() => setReject(true)}>Reject</Btn>
                  <Btn disabled={!ready || approved} onClick={() => setApproved(true)}><Ic n="check" s={18} />{approved ? "Approved" : "Approve plan"}</Btn>
                </div>
                {approved && <div className="rounded-2xl bg-[#E3F3EA] border border-[#3FA568] p-4 flex items-center gap-3"><Ic n="check" s={24} c="#3FA568" /><span className="flex-1 text-sm">Plan approved. Patient plan released for instruction simplification and voice generation.</span><Btn tone="amber" onClick={() => go("process", "success")}>See patient view</Btn></div>}
              </div>
            </div>
            {reject && <div className="fixed inset-0 bg-black/40 grid place-items-center z-50"><div role="dialog" className="bg-white rounded-3xl p-6 w-[420px] shadow-2xl"><div className="flex gap-3 items-center mb-2"><StateBadge state="missed" s={40} /><b className="text-lg">Reject this prescription?</b></div><p className="text-sm text-[#194C3D]/70 mb-5">The patient will be told, with a helper illustration, that more help is needed. No plan will be shown.</p><div className="flex gap-3 justify-end"><Btn tone="secondary" onClick={() => setReject(false)}>Cancel</Btn><Btn tone="danger" onClick={() => { setReject(false); go("pharmacist", "overview"); }}>Reject</Btn></div></div></div>}
          </>
        )}
      </main>
    </div>
  );
}

/* ---------- Design system ---------- */
export function System() {
  const { go } = useApp();
  const colors: [string, string][] = [["Forest", "#194C3D"], ["Ivory", "#F7F5EE"], ["Sage", "#B9DCC8"], ["Amber", "#F5CF79"], ["Lavender", "#D9D5F0"], ["Morning", "#F9E5B4"], ["Afternoon", "#DAEAF5"], ["Night", "#E4DEF2"], ["Caution", "#C94B4B"], ["White", "#FFFFFF"]];
  const [dlg, setDlg] = useState(false);
  return (
    <div className="w-full max-w-[1200px] mx-auto bg-[#F7F5EE] rounded-3xl p-8 shadow-2xl grid gap-5">
      <h1 className="text-2xl font-semibold">Design system</h1>
      <Card title="Colour tokens"><div className="grid grid-cols-5 gap-3">{colors.map(([n, c]) => <div key={n}><div className="h-16 rounded-2xl border border-black/10" style={{ background: c }} /><div className="text-xs mt-1 font-medium">{n}</div><div className="text-xs text-black/50">{c}</div></div>)}</div></Card>
      <div className="grid grid-cols-2 gap-5">
        <Card title="Icon buttons and audio controls"><div className="flex flex-wrap gap-3 items-center">{["primary", "secondary", "amber", "caution", "green", "sage"].map((t) => <IconBtn key={t} n="check" tone={t} label={t} />)}<IconBtn n="speaker" label="Listen" size={80} pulse /><IconBtn n="play" label="Play" tone="amber" /><IconBtn n="pause" label="Pause" tone="secondary" /><IconBtn n="replay" label="Replay" tone="secondary" /></div></Card>
        <Card title="Audio waveform and progress"><Wave active n={30} h={56} /><div className="mt-3 flex items-center justify-between"><Dots n={7} i={3} /><div className="flex gap-1 items-end">{[0, 1, 2, 3, 4].map((k) => <span key={k} className={`w-3 rounded-full ${k < 3 ? "bg-[#3FA568]" : "bg-[#194C3D]/15"}`} style={{ height: 10 + k * 5 }} />)}</div></div></Card>
      </div>
      <Card title="Time-of-day cards"><div className="grid grid-cols-4 gap-3">{SLOTS.map((s) => <div key={s} className="rounded-3xl overflow-hidden h-28 relative"><Scene t={sceneOf(s)} className="absolute inset-0 w-full h-full" /><div className="absolute left-2 top-2 bg-white/80 rounded-xl p-1"><TimeIcon t={s} s={36} /></div></div>)}</div></Card>
      <Card title="Medicine identification cards and symbols"><div className="flex gap-5 flex-wrap items-end">{MEDS.map((m) => <div key={m.id} className="flex flex-col items-center gap-2 p-3 rounded-3xl bg-[#F7F5EE] border-4" style={{ borderColor: m.color }}><Pack m={m} s={100} /><Sym k={m.sym} s={44} /></div>)}</div></Card>
      <div className="grid grid-cols-2 gap-5">
        <Card title="Dosage pictograms (tablet, capsule, liquid)"><div className="flex gap-6 items-center flex-wrap"><Dose m={MEDS[0]} s={52} /><Dose m={{ ...MEDS[1], n: 2 }} s={52} /><Dose m={MEDS[2]} s={52} /><Dose m={{ ...MEDS[2], n: 3 }} s={52} /></div></Card>
        <Card title="Food sequences (before, after)"><div className="flex gap-8 items-center"><FoodSeq m={MEDS[1]} s={52} /><FoodSeq m={MEDS[0]} s={52} /></div></Card>
      </div>
      <Card title="State variants (upcoming, taken, none, missed, attention)"><div className="flex gap-5 items-center">{["upcoming", "taken", "none", "missed", "attention"].map((s) => <StateBadge key={s} state={s} s={64} />)}</div></Card>
      <div className="grid grid-cols-3 gap-5">
        <Card title="Scanner overlay"><div className="relative h-40 bg-[#3b3a35] rounded-2xl overflow-hidden grid place-items-center"><Paper s={130} />{["top-2 left-2 border-t-4 border-l-4", "top-2 right-2 border-t-4 border-r-4", "bottom-2 left-2 border-b-4 border-l-4", "bottom-2 right-2 border-b-4 border-r-4"].map((c) => <i key={c} className={`absolute w-8 h-8 border-[#F5CF79] ${c}`} />)}<div className="absolute inset-x-4 h-10 border-b-2 border-[#B9DCC8] bg-gradient-to-b from-transparent to-[#B9DCC8]/50 anim-scan" /></div></Card>
        <Card title="Loading and empty states"><div className="skeleton h-12 rounded-2xl mb-3" /><div className="grid place-items-center h-20 rounded-2xl border-2 border-dashed border-[#194C3D]/20 text-[#194C3D]/40"><Ic n="dash" s={36} /></div></Card>
        <Card title="Dialog and warning"><Btn tone="secondary" onClick={() => setDlg(true)}>Open dialog</Btn><div className="mt-3 rounded-2xl bg-[#FBE9E9] border border-[#C94B4B] p-3 flex gap-2 text-sm text-[#C94B4B]"><Ic n="warn" s={20} />Warning state</div></Card>
      </div>
      <Card title="Verification field states"><div className="flex gap-3 flex-wrap text-sm">{[["Verified", "#3FA568"], ["Suggested", "#F5CF79"], ["Missing", "#C94B4B"], ["Uncertain", "#8B6FD6"]].map(([l, c]) => <div key={l} className="border-l-[6px] rounded-xl bg-white shadow-sm px-4 py-3 min-w-[160px]" style={{ borderColor: c }}><Pill c={c}>{l}</Pill><div className="mt-1">Field value</div></div>)}</div></Card>
      <Card title="Animated companion and plant stages"><div className="flex items-end gap-6"><Companion s={100} />{[0, 1, 2, 3, 4].map((s) => <Plant key={s} stage={s} s={72} />)}</div></Card>
      {dlg && <div className="fixed inset-0 bg-black/40 grid place-items-center z-50" onClick={() => setDlg(false)}><div role="dialog" className="bg-white rounded-3xl p-6 w-[360px] text-center"><Companion s={90} /><div className="flex justify-center gap-4 mt-4"><IconBtn n="x" label="No" tone="secondary" onClick={() => setDlg(false)} /><IconBtn n="check" label="Yes" tone="green" onClick={() => setDlg(false)} /></div></div></div>}
    </div>
  );
}
