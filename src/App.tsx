import { playNarration, stopNarration } from "./care/audio";
import { useState, useEffect } from "react";
import { photo } from "./care/api";
import Studio from "./Studio";
import { Ic, Person } from "./art";
import { read, key, notify, type DB } from "./care/model";
import { Context, Icon, Logo, speech, type Route, Check, stamp, useCare } from "./care/common";
import { translate } from "./care/languages";
import { Profiles, Editor, Dashboard, Management, DrugEditor, Schedule } from "./care/Manage";
import { Patient, Period } from "./care/Patient";
import { Inbox, Upload, Review } from "./care/Review";
import "./care/style.css";
import { PatientSpace, CarePhoto } from "./care/PatientSpace";
import "./care/visual.css";
const screens = {
  roles: Roles,
  carePhoto: CarePhoto,
  settings: Settings,
  profiles: Profiles,
  edit: Editor,
  dashboard: Dashboard,
  manage: Management,
  drug: DrugEditor,
  schedule: Schedule,
  patient: Patient,
  period: Period,
  inbox: Inbox,
  upload: Upload,
  review: Review,
  alerts: Alerts,
};
export default function App() {
  return location.search.includes("studio") ? <Studio /> : <Care />;
}
function Care() {
  const [db, set] = useState(read),
    [d, clock] = useState(new Date()),
    [stack, nav] = useState<Route[]>(() => location.search.includes("voicecheck") ? [{page:"roles"},{page:"settings"}] : [{page:"roles"}]),
    [intro, start] = useState(true);
  const r = stack.at(-1)!,
    p = db.patients.find((x) => x.id === r.pid)!,
    c = db.carers.find((x) => x.id === r.cid)!;
  const t = (s: string) => translate(db.prefs.lang, s);
  const home = () => nav([{ page: "roles" }]);
  function go(page: string, opts = {}) {
    nav([
      ...(r.page === "upload" && page === "review" ? stack.slice(0, -1) : stack),
      { ...r, id: undefined, page, ...opts },
    ]);
  }
  function back() {
    if (stack.length > 1) nav(stack.slice(0, -1));
  }
  function save(fn: (draft: DB) => void) {
    const next = localStorage.getItem(key) ? read() : structuredClone(db);
    fn(next);
    notify(next, new Date());
    try {
      localStorage.setItem(key, JSON.stringify(next));
      if (next.prefs.enabled !== db.prefs.enabled || next.prefs.voice !== db.prefs.voice || next.prefs.speed !== db.prefs.speed) {
        stopNarration();
        window.speechSynthesis?.cancel();
      }
      set(next);
      for (const patient of [...db.patients, ...db.carers])
        if (![...next.patients, ...next.carers].some((y) => y.id === patient.id))
          void photo("profile/" + patient.id, undefined, true).catch(() => {});
      for (const x of db.rx) {
        if (next.rx.some((y) => y.id === x.id)) continue;
        if (x.image) void photo(x.image, undefined, true).catch(() => {});
        for (const item of x.items)
          void photo("packet/" + item.id, undefined, true).catch(() => {});
      }
    } catch {
      if (r.role === "patient") window.dispatchEvent(new Event("patient-storage-error"));
      else alert(t("Storage full"));
      return false;
    }
    return true;
  }
  useEffect(() => {
    const timer = setTimeout(() => start(false), 3000),
      tick = setInterval(() => clock(new Date()), 10000);
    function sync(e: StorageEvent) {
      if (e.key === key) { stopNarration(); window.speechSynthesis?.cancel(); set(read()); }
    }
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(timer);
      clearInterval(tick);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    const next = structuredClone(db);
    notify(next, d);
    if (
      !localStorage.getItem(key) ||
      next.logs.length !== db.logs.length ||
      next.notices.length !== db.notices.length
    )
      save(() => {});
  }, [d]);
  useEffect(() => {
    window.scrollTo(0, 0);
    stopNarration();
    window.speechSynthesis?.cancel();
    document.querySelector("main")?.focus({ preventScroll: true });
  }, [stack, intro]);
  document.documentElement.lang = ["en", "hi", "ta"][db.prefs.lang];
  if (intro)
    return (
      <div className={"care splash " + db.prefs.theme}>
        <Logo />
        <h1>CareCanvas</h1>
      </div>
    );
  const alerts = db.notices.filter((n) => n.recipient === (c || p)?.id);
  const Screen = screens[r.page as keyof typeof screens];
  const invalid =
    (r.page === "review" && !db.rx.some((x) => x.id === r.id)) ||
    (r.pid && !p) ||
    (r.cid && !c) ||
    (p && c && !p.links.includes(c.id));
  return (
    <Context.Provider
      value={{
        db,
        p,
        c,
        d,
        r,
        save,
        go,
        home,
        back,
        t,
        say: (m) => speech(db, m, false, r.role === "patient"),
      }}
    >
      {r.role === "patient" ? (
        <PatientSpace key={stack.length + r.page} invalid={!!invalid} />
      ) : (
        <div className={"care " + db.prefs.theme}>
          <header>
            <div className="row">
              <button className="brand" onClick={home}>
                <Logo />
                CareCanvas
              </button>
              <div className="row">
                {(p || c) && (
                  <div className="bell">
                    <Icon
                      n="bell"
                      label={t("Alerts")}
                      click={() => r.page !== "alerts" && go("alerts")}
                    />
                    {alerts.length > 0 && <span role="status">{alerts.length}</span>}
                  </div>
                )}
                <Icon
                  n="settings"
                  label={t("Settings")}
                  click={() => (r.page === "settings" ? back() : go("settings"))}
                />
                <Icon
                  n="doc"
                  label={t("Prescriptions")}
                  click={() => {
                    if (!r.role) go("roles", { id: "rx" });
                    else if (r.page !== "inbox") go("inbox");
                    else back();
                  }}
                />
              </div>
            </div>
          </header>
          <main tabIndex={-1} key={stack.length + r.page} className={"enter " + r.page}>
            {stack.length > 1 && (
              <button className="back" onClick={back}>
                <Ic n="left" s={20} />
                {t("Back")}
              </button>
            )}
            {invalid ? <button onClick={home}>{t("Choose a profile")}</button> : <Screen />}
          </main>
        </div>
      )}
    </Context.Provider>
  );
}
function Roles() {
  const { go, r, t } = useCare();
  return (
    <section className="rolesInner">
      <h1>{t(r.id === "rx" ? "Prescriptions" : "Welcome")}</h1>
      <p>{t("Choose your role to continue")}</p>
      {(["patient", "caregiver", "pharmacist"] as const).map((role, i) => (
        <button
          key={role}
          className={"role tint" + i}
          onClick={() => go(i === 2 ? "inbox" : "profiles", { role, id: r.id })}
        >
          <Person kind={role} s={105} />
          <span>
            <b>{t(["Patient", "Caregiver", "Pharmacist / Doctor"][i])}</b>
            <small>
              {t(
                ["See my daily medicines", "Manage care for my family", "Review prescriptions"][i],
              )}
            </small>
          </span>
          <Ic n="right" />
        </button>
      ))}
    </section>
  );
}
function Settings() {
  const { db, save, t } = useCare(),
    a = db.prefs;
  const [result, setResult] = useState('Voice V4 · Ready to test');
  useEffect(() => {
    const update = (event: Event) => setResult((event as CustomEvent<string>).detail);
    window.addEventListener('voice-result',update);
    return () => window.removeEventListener('voice-result',update);
  }, []);
  const change = (changes: Partial<typeof a>) => save((x) => Object.assign(x.prefs, changes));
  return (
    <>
      <h1>{t("Settings")}</h1>
      <section>
        <h2>{t("Theme")}</h2>
        <div className="row">
          {["Light", "Dark"].map((theme) => (
            <button key={theme} aria-pressed={theme === a.theme} onClick={() => change({ theme })}>
              {t(theme)}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>{t("Language")}</h2>
        {(["lang", "voice"] as const).map((k) => (
          <label key={k}>
            {t(k === "lang" ? "Display language" : "Voice language")}
            <select value={a[k]} onChange={(e) => change({ [k]: +e.target.value })}>
              {["English", "हिन्दी", "தமிழ்"].map((v, i) => (
                <option key={i} value={i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
      </section>
      <section>
        <h2>{t("Voice")}</h2>
        <Check
          value={a.enabled}
          label={t("Spoken instructions")}
          set={(enabled) => {
            change({ enabled });
            stopNarration();
            window.speechSynthesis?.cancel();
          }}
        />
        <label>
          {t("Speech speed")} · {a.speed}×
          <input
            type="range"
            min=".5"
            max="1.5"
            step=".1"
            value={a.speed}
            onChange={(e) => change({ speed: +e.target.value })}
          />
        </label>
        <button onClick={() => speech(db, translate(a.voice, "Welcome") + " CareCanvas", true)}>
          {t("Test voice")}
        </button>
        <button onClick={() => {
          const language = ['en','hi','ta'][a.voice];
          void playNarration({kind:'example',language},a.speed,()=>read().prefs.voice===a.voice,
            ()=>setResult(previous=>previous+' · Example unavailable'));
        }}>Test medicine wording</button>
        <p role="status" style={{fontWeight:700,overflowWrap:"anywhere",whiteSpace:"normal"}}>{result}</p>
      </section>
      <section>
        <h2>{t("General")}</h2>
        <Check
          label={t("Patient alerts")}
          value={a.patientAlerts}
          set={(patientAlerts) => change({ patientAlerts })}
        />
        <Check
          label={t("Caregiver alerts")}
          value={a.careAlerts}
          set={(careAlerts) => change({ careAlerts })}
        />
        <p>CareCanvas · {t("Local demo • Alerts only while open")}</p>
      </section>
      <footer className="text-center opacity-70 py-5">Made by 4loafs</footer>
    </>
  );
}
function Alerts() {
  const { db, p, c, t } = useCare(),
    all = db.notices.filter((n) => n.recipient === (c || p).id).reverse();
  return (
    <>
      <h1>{t("Alerts")}</h1>
      {!all.length && t("No alerts")}
      {all.map((n) => (
        <section key={n.id}>
          {db.patients.find((x) => x.id === n.pid)?.name} · {n.name} · {t(n.status)}
          <small>
            {n.time} · {stamp(n.at)}
          </small>
        </section>
      ))}
    </>
  );
}
