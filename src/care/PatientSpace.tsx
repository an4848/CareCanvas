import { useState, useEffect } from "react";
import { Ic, Person, Scene } from "../art";
import { Camera } from "./Camera";
import { Face, Patient, Period, scenes, Signal } from "./Patient";
import { Icon, useCare, speech, stamp } from "./common";
import { translate } from "./languages";
import { photo } from "./api";
import { periods, prescription, uid } from "./model";

export function PatientSpace({ invalid }: { invalid: boolean }) {
  const { db, r, p, home, go, back, t, say } = useCare();
  const alerts = db.notices.filter((x) => x.recipient === p?.id).reverse();
  const [error, fail] = useState("");
  useEffect(() => {
    const storage = () => fail("Storage full"),
      voice = () => fail("Voice unavailable");
    window.addEventListener("patient-storage-error", storage);
    window.addEventListener("patient-speech-error", voice);
    return () => {
      window.removeEventListener("patient-storage-error", storage);
      window.removeEventListener("patient-speech-error", voice);
    };
  }, []);
  const v = (s: string) => translate(db.prefs.voice, s);
  return (
    <div className={"care visual " + db.prefs.theme}>
      <header>
        <div className="row">
          <Icon n="left" label={t("Back")} click={back} />
          <button className="brand" aria-label={t("Welcome")} onClick={home}>
            <Ic n="home" s={36} />
          </button>
          {p && (
            <div className="bell">
              <Icon
                n="bell"
                label={t("Alerts")}
                click={() => (r.page === "alerts" ? back() : go("alerts"))}
              />
              {!!alerts.length && <i />}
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
            click={() =>
              r.page === "inbox" || r.id === "rx"
                ? back()
                : p
                  ? go("inbox")
                  : go("profiles", { id: "rx" })
            }
          />
        </div>
      </header>
      <main tabIndex={-1} className="enter">
        {error && (
          <button className="warning wide" aria-label={t(error)} onClick={() => fail("")}>
            <Ic n={error === "Storage full" ? "warn" : "speaker"} s={42} />
            <Ic n="x" s={38} />
          </button>
        )}
        {invalid ? (
          <Icon n="home" label={t("Welcome")} click={home} />
        ) : r.page === "profiles" ? (
          <div className="faces">
            {db.patients.map((x) => (
              <div key={x.id} className="faceCard">
                <button
                  aria-label={x.name}
                  onClick={() => go(r.id === "rx" ? "inbox" : "patient", { pid: x.id })}
                >
                  <Face patient={x} />
                  <b className="personName">{x.name}</b>
                </button>
                <div className="actions">
                  <Icon n="speaker" label={t("Listen") + " " + x.name} click={() => say(x.name)} />
                  {r.id !== "rx" && (
                    <Icon
                      n="camera"
                      label={t("Edit") + " " + x.name}
                      click={() => go("portrait", { pid: x.id })}
                    />
                  )}
                </div>
              </div>
            ))}
            {!db.patients.length && (
              <button aria-label={t("Caregiver")} onClick={home}>
                <Person kind="caregiver" s={160} />
              </button>
            )}
          </div>
        ) : r.page === "settings" ? (
          <Preferences />
        ) : r.page === "alerts" ? (
          <>
            {!alerts.length && (
              <button
                className="wide"
                aria-label={t("No alerts")}
                onClick={() => say(v("No alerts"))}
              >
                <Ic n="bell" s={72} />
                <Ic n="check" s={60} />
              </button>
            )}
            {alerts.map((x) => (
              <button
                key={x.id}
                className="visualRow"
                aria-label={x.name + " " + stamp(x.at)}
                onClick={() =>
                  say([x.name, v(periods[x.slot]), stamp(x.at), v(x.status)].join(". "))
                }
              >
                <Scene t={scenes[x.slot]} />
                <Signal state={x.status} />
                <Ic n="speaker" s={42} />
              </button>
            ))}
          </>
        ) : r.page === "portrait" || r.page === "upload" ? (
          <PickPhoto selfie={r.page === "portrait"} />
        ) : r.page === "inbox" ? (
          <Documents />
        ) : r.page === "period" ? (
          <Period />
        ) : (
          <Patient />
        )}
      </main>
    </div>
  );
}

export function CarePhoto() {
  const { c } = useCare();
  return (
    <div className="visual">
      <h2>{c.name}</h2>
      <PickPhoto selfie />
    </div>
  );
}
function PickPhoto({ selfie }: { selfie: boolean }) {
  const { p: patient, c, r, db, back, t, save, say } = useCare();
  const p = r.page === "carePhoto" ? c : patient;
  const [file, pick] = useState<File>(),
    [url, set] = useState(""),
    [error, fail] = useState(false),
    [busy, wait] = useState(false),
    [remove, reset] = useState(false);
  useEffect(() => {
    const link = file ? URL.createObjectURL(file) : "";
    set(link);
    return () => URL.revokeObjectURL(link);
  }, [file]);
  const key = "profile/" + p.id;
  async function choose(f: File) {
    wait(true);
    fail(false);
    try {
      if (!f.type.startsWith("image/") || f.size > 25000000) throw Error();
      const image = new Image(),
        u = URL.createObjectURL(f);
      try {
        image.src = u;
        await image.decode();
      } finally {
        URL.revokeObjectURL(u);
      }
      if (!selfie && ["image/jpeg", "image/png"].includes(f.type) && f.size <= 8388608) {
        pick(f);
        return;
      }
      const canvas = document.createElement("canvas"),
        scale = Math.min(1, (selfie ? 720 : 2400) / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.9),
      );
      if (!blob || blob.size > 8388608) throw Error();
      pick(new File([blob], selfie ? "profile.jpg" : "prescription.jpg", { type: "image/jpeg" }));
    } catch {
      fail(true);
      say(translate(db.prefs.voice, "Choose again"));
    } finally {
      wait(false);
    }
  }
  async function commit() {
    if (busy) return;
    wait(true);
    try {
      if (selfie) await photo(key, file, remove);
      else if (file) {
        const x = prescription(p.id, uid(), "", [], p.name);
        x.status = "Uploaded";
        x.events = x.events.slice(0, 1);
        await photo(x.image, file);
        if (
          !save((b) => {
            if (!b.patients.some((a) => a.id === p.id)) throw Error();
            b.rx.push(x);
          })
        ) {
          await photo(x.image, undefined, true);
          return;
        }
      }
      back();
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="captureBox">
      {error && (
        <span role="alert" aria-label={t("Choose again")}>
          <Ic n="warn" s={60} />
        </span>
      )}
      {busy ? (
        <Ic n="clock" s={74} />
      ) : file || remove ? (
        <>
          {remove ? (
            <Ic n="warn" s={90} />
          ) : (
            <img alt="" className={selfie ? "portrait" : "preview"} src={url || undefined} />
          )}
          <div className="actions">
            <Icon
              n="x"
              label={t("Cancel")}
              click={() => {
                pick(undefined);
                reset(false);
              }}
            />
            <button className="primary" aria-label={t("Save")} onClick={commit}>
              <Ic n="check" s={52} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="subject">
            {selfie ? (
              <>
                <Face patient={p} />
                <b className="personName">{p.name}</b>
              </>
            ) : (
              <Ic n="doc" s={128} />
            )}
          </div>
          <Camera pick={choose} selfie={selfie} />
          <label className="pick">
            <Ic n="image" />
            <input
              type="file"
              aria-label={t("Choose image")}
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void choose(f);
                e.target.value = "";
              }}
            />
          </label>
          {selfie && <Icon n="replay" label={t("Remove")} click={() => reset(true)} />}
        </>
      )}
    </div>
  );
}

function Documents() {
  const { p, db, go, say, t, save } = useCare();
  const [selected, select] = useState(""),
    [deleting, ask] = useState(false);
  const v = (s: string) => translate(db.prefs.voice, s);
  const rows = db.rx.filter((x) => x.pid === p.id).reverse();
  return (
    <>
      <div className="rxFaces">
        {db.patients.map((x) => (
          <button
            key={x.id}
            aria-label={x.name}
            aria-pressed={p.id === x.id}
            onClick={() => p.id !== x.id && go("inbox", { pid: x.id })}
          >
            <Face patient={x} />
            <b className="personName">{x.name}</b>
          </button>
        ))}
      </div>
      <div className="actions identity">
        <Icon n="home" label={p.name + " " + t("Today")} click={() => go("patient")} />
        <button
          className="primary"
          aria-label={t("Upload Prescription")}
          onClick={() => go("upload")}
        >
          <Ic n="doc" s={56} />
          <Ic n="camera" s={52} />
        </button>
      </div>
      {rows.map((x) => {
        const label = t(x.status) + " " + stamp(x.at);
        const prompt =
          x.status === "Approved" ? "Delete and keep medicines" : "Delete prescription?";
        return (
          <div key={x.id}>
            <button
              className="visualRow"
              aria-label={label}
              aria-expanded={selected === x.id}
              onClick={() => {
                select(selected === x.id ? "" : x.id);
                ask(false);
                say(
                  [
                    p.name,
                    stamp(x.at),
                    v(x.status),
                    ...(x.status === "Approved" ? x.items.map((m) => m.name) : []),
                  ].join(". "),
                );
              }}
            >
              <Ic n="doc" s={66} />
              <Signal state={x.status} />
              <Ic n="speaker" s={42} />
            </button>
            {selected === x.id && (
              <div className="actions">
                <Icon
                  n="x"
                  label={t("Cancel")}
                  click={() => {
                    select("");
                    ask(false);
                  }}
                />
                {deleting ? (
                  <>
                    <Icon n="warn" label={t(prompt)} click={() => say(v(prompt))} />
                    <button
                      className="danger"
                      aria-label={t("Delete")}
                      onClick={() => {
                        save((b) => {
                          b.rx = b.rx.filter(
                            (a) =>
                              a.id !== x.id ||
                              a.pid !== p.id ||
                              a.events.length !== x.events.length,
                          );
                        });
                        ask(false);
                        select("");
                      }}
                    >
                      <Ic n="check" s={48} />
                    </button>
                  </>
                ) : (
                  <button
                    className="danger"
                    aria-label={t("Delete prescription")}
                    onClick={() => {
                      ask(true);
                      say(v(prompt) + ". " + v("This removes the image and review history."));
                    }}
                  >
                    <svg
                      width="42"
                      height="42"
                      viewBox="0 0 24 24"
                      aria-hidden
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <path d="M3 6H21 M9 6V3H15V6 M5 6L6 21H18L19 6 M10 10V17 M14 10V17" />
                    </svg>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

function Preferences() {
  const { db, t, save, p, go } = useCare(),
    a = db.prefs;
  function change(patch: Partial<typeof a>) {
    const prefs = { ...a, ...patch };
    save((x) => {
      x.prefs = prefs;
    });
    if (patch.voice !== undefined || patch.speed || patch.enabled)
      speech({ ...db, prefs }, translate(prefs.voice, "Welcome"), true, true);
  }
  return (
    <div className="visualPrefs">
      {p && (
        <button aria-label={t("Edit") + " " + p.name} onClick={() => go("portrait")}>
          <Face patient={p} />
          <b className="personName">{p.name}</b>
          <Ic n="camera" s={48} />
        </button>
      )}
      <div className="actions">
        {["Light", "Dark"].map((theme, i) => (
          <button
            key={theme}
            aria-label={t(theme)}
            aria-pressed={theme === a.theme}
            onClick={() => change({ theme })}
          >
            <Ic n={i ? "moon" : "sun"} s={54} />
          </button>
        ))}
      </div>
      <div className="actions">
        {["enabled", "patientAlerts"].map((k, i) => {
          const prop = k as "enabled" | "patientAlerts";
          return (
            <button
              key={k}
              aria-label={t(i ? "Patient alerts" : "Voice")}
              aria-pressed={a[prop]}
              onClick={() => change({ [prop]: !a[prop] })}
            >
              <Ic n={i ? "bell" : "speaker"} s={46} />
              <Ic n={a[prop] ? "check" : "x"} s={32} />
            </button>
          );
        })}
      </div>
      <div className="actions">
        {[0.75, 1, 1.25].map((speed, i) => (
          <button
            key={i}
            aria-label={t(["Slow", "Normal", "Fast"][i])}
            aria-pressed={a.speed === speed}
            onClick={() => change({ speed })}
          >
            <Ic n={["norm", "slow", "fast"][i]} s={50} />
          </button>
        ))}
      </div>
      <button
        aria-label={t("Voice language")}
        onClick={() => change({ voice: (a.voice + 1) % 3, enabled: true })}
      >
        <Ic n="speaker" s={48} />
        <Ic n="rotate" s={46} />
      </button>
    </div>
  );
}
