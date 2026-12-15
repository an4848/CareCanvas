import { playNarration, stopNarration } from "./audio";
import { createContext, useContext } from "react";
import { amount, displayAmount } from "./prefill";
import { Ic } from "../art";
import { type DB, type Profile, type Drug, periods, read } from "./model";
import { translate } from "./languages";
export type Route = {
  page: string;
  role?: string;
  pid?: string;
  cid?: string;
  id?: string;
  s?: number;
};
type Session = {
  db: DB;
  p: Profile;
  c: Profile;
  r: Route;
  d: Date;
  save: (fn: (db: DB) => void) => boolean;
  go: (page: string, options?: Partial<Route>) => void;
  back: () => void;
  home: () => void;
  t: (k: string) => string;
  say: (text: string) => void;
};
export const Context = createContext<Session>(null!);
export const useCare = () => useContext(Context);
export function Logo({ src = "/mascot.webp" }) {
  return <img className="logo" alt="" src={src} />;
}
export function Icon({ n, label, click }: { n: string; label: string; click: () => void }) {
  return (
    <button type="button" className="icon" onClick={click} title={label} aria-label={label}>
      <Ic n={n} s={25} w={2} />
    </button>
  );
}
export function Field({
  label,
  value,
  set,
  type = "text",
  optional = false,
  ...props
}: {
  label: string;
  value: string | number;
  set: (v: string) => void;
  type?: string;
  optional?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useCare();
  return (
    <label>
      {t(label)}
      <input
        required={!optional}
        type={type}
        pattern={
          type === "tel" ? "[+]?[0-9]{7,15}" : type === "text" && !optional ? ".*\\S.*" : undefined
        }
        value={value}
        onChange={(e) => set(e.target.value)}
        {...props}
      />
    </label>
  );
}
export function Check({
  label,
  value,
  set,
}: {
  label: string;
  value: boolean;
  set: (b: boolean) => void;
}) {
  return (
    <label className="row tick">
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  );
}
export function Badge({ state }: { state: string }) {
  const { t } = useCare();
  return (
    <span
      className={
        "badge " +
        (state === "Missed" || state === "Rejected"
          ? "red"
          : state.startsWith("Taken")
            ? "grey"
            : state === "Due now" || state === "Approved"
              ? "green"
              : "")
      }
    >
      {state.startsWith("Taken") ? "✓ " : state === "Missed" ? "! " : ""}
      {t(state)}
    </span>
  );
}
export function describe(m: Drug, t: (s: string) => string, spoken = false) {
  return [
    m.name,
    m.dose,
    (spoken
      ? amount(m.quantity) === 0.5
        ? t("Half")
        : String(amount(m.quantity))
      : displayAmount(m.quantity)) +
      " " +
      t(m.form),
    m.food === "none" ? "" : t(m.food),
    m.instructions,
  ]
    .filter(Boolean)
    .join(" · ");
}
export function speech(db: DB, message: string, test = false, patient = false) {
  stopNarration();
  const { voice, speed, enabled } = db.prefs;
  if (!enabled && !test) return;
  if (test) {
    const language = ['en','hi','ta'][voice];
    if (language) {
      // Existing caregiver and patient settings both use test=true. No UI changes.
      const valid = () => { const prefs = read().prefs; return prefs.voice === voice && prefs.speed === speed && prefs.enabled === enabled; };
      void playNarration({kind:'preview', language}, speed, valid, () => {
        console.warn('[CareCanvas] Voice preview fell back to browser speech');
        browserSpeech(db, message, patient);

      });
      return;
    }
  }
  const language = ['en','hi','ta'][voice];
  const fixed = ['Contact not added yet','Undo confirmation?','Outside the scheduled time. Record as already taken?','Well done! All medicines completed.','No medicines','No alerts','Choose again','Delete and keep medicines','Delete prescription?'];
  if (patient && language && fixed.some(k=>translate(voice,k) === message)) {
    void playNarration({kind:'prompt',language,text:message},speed,()=>read().prefs.enabled,()=>browserSpeech(db,message,patient));
    return;
  }
  browserSpeech(db, message, patient);
}
function browserSpeech(db: DB, message: string, patient: boolean) {
  const {voice, speed} = db.prefs;
  if (!window.speechSynthesis) {
    if (patient) window.dispatchEvent(new Event("patient-speech-error"));
    else alert(translate(db.prefs.lang, "Voice unavailable"));
    return;
  }
  const u = new SpeechSynthesisUtterance(message);
  u.lang = ["en-IN", "hi-IN", "ta-IN"][voice];
  u.rate = speed;
  const v = speechSynthesis.getVoices().find((v) => v.lang.startsWith(u.lang.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
export const stamp = (n: number) =>
  new Date(n).toLocaleString(document.documentElement.lang + "-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
export const time = (x: string) =>
  new Date("2000-01-01T" + x).toLocaleTimeString(document.documentElement.lang + "-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
export const windowLabel = (p: Profile, s: number) => p.times[s].map(time).join(" – ");
export function Summary({ patient }: { patient: Profile }) {
  const { t } = useCare();
  return (
    <>
      <b>{patient.name}</b>
      <small>
        {t("Age")} {patient.age}
      </small>
    </>
  );
}
