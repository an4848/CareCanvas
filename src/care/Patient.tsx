import { useState, useEffect, useCallback } from "react";
import { Packet } from "./Packet";
import { amount, displayAmount } from "./prefill";
import { Ic, Person, Sym, Scene, Companion, Meal, Dose } from "../art";
import { StoryFrame } from "../patient2";
import {
  type Profile,
  type Drug,
  art,
  periods,
  minute,
  nowMin,
  date,
  status,
  scheduled,
  log,
} from "./model";
import { useCare, describe, Icon, windowLabel, Logo } from "./common";
import { translate } from "./languages";
import { photo } from "./api";
export const scenes = ["morning", "afternoon", "evening", "night"] as const;
export function Face({ patient }: { patient: Profile }) {
  const { db } = useCare();
  const [url, set] = useState("");
  useEffect(() => {
    let active = true,
      link = "";
    photo("profile/" + patient.id)
      .then((file) => {
        if (active && file) {
          link = URL.createObjectURL(file);
          set(link);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      URL.revokeObjectURL(link);
    };
  }, [patient.id]);
  const carer = db.carers.some((x) => x.id === patient.id);
  const index = (carer ? db.carers : db.patients).findIndex((x) => x.id === patient.id) % 5;
  return (
    <span
      className="portrait"
      style={{ background: ["#ffdfaa", "#c4e3fa", "#eddcfa", "#c4eed5", "#ffd4ca"][index] }}
    >
      {url ? (
        <img alt="" src={url} onError={() => set("")} />
      ) : (
        <>
          <Person kind={carer ? "caregiver" : "patient"} s={220} />
          <Sym k={["flower", "butterfly", "star", "leaf", "circle"][index]} />
        </>
      )}
    </span>
  );
}

export function Patient() {
  const { db, p, d, go, t, say } = useCare(),
    v = (s: string) => translate(db.prefs.voice, s);
  const active = p.times.findIndex(([a, b]) => nowMin(d) >= minute(a) && nowMin(d) < minute(b));
  const carers = db.carers
    .filter((c) => p.links.includes(c.id))
    .sort((a, b) => Number(b.id === p.primary) - Number(a.id === p.primary));
  const [absent, missing] = useState(false);
  function call(n: string, num?: string) {
    const label = t(n === "phone" ? "Call caregiver" : "Call pharmacy");
    return num ? (
      <a className={"icon " + n} aria-label={label} href={"tel:" + num}>
        <Ic n={n} s={38} />
      </a>
    ) : (
      <Icon
        n={n}
        label={label}
        click={() => {
          missing(true);
          say(v("Contact not added yet"));
        }}
      />
    );
  }
  return (
    <>
      <div className="actions identity">
        <button aria-label={p.name} onClick={() => go("portrait")}>
          <Face patient={p} />
          <b className="personName">{p.name}</b>
        </button>
        <Icon
          n="speaker"
          label={t("Listen")}
          click={() =>
            say(
              periods
                .map((x, s) =>
                  [
                    v(x),
                    windowLabel(p, s),
                    ...scheduled(db, p, d, s).map((m) => m.name + " " + v(status(db, p, m, s, d))),
                  ].join(", "),
                )
                .join(". "),
            )
          }
        />

        {call("cross", p.hospital)}
      </div>
      <div className="helpFaces">
        {carers.map((c) => {
          const content = (
            <>
              <span className="callPhoto">
                <Face patient={c} />
                <i>
                  <Ic n="phone" s={23} />
                </i>
              </span>
              <b className="personName">{c.name}</b>
            </>
          );
          const label = t("Call caregiver") + " " + c.name;
          return c.phone ? (
            <a key={c.id} aria-label={label} href={"tel:" + c.phone}>
              {content}
            </a>
          ) : (
            <button
              key={c.id}
              aria-label={label}
              onClick={() => {
                missing(true);
                say(v("Contact not added yet"));
              }}
            >
              {content}
            </button>
          );
        })}
      </div>
      {absent && (
        <button
          className="wide warning"
          aria-label={t("Contact not added yet")}
          onClick={() => missing(false)}
        >
          <Ic n="phone" s={46} />
          <Ic n="x" s={44} />
        </button>
      )}
      <div className="dayGrid">
        {periods.map((name, s) => {
          const states = scheduled(db, p, d, s).map((m) => status(db, p, m, s, d)),
            done = states.filter((x) => x.startsWith("Taken")).length;
          return (
            <button
              key={s}
              aria-label={t(name)}
              aria-description={
                windowLabel(p, s) +
                " " +
                (states.length ? states.map(t).join(", ") : t("No medicines"))
              }
              aria-current={active === s ? "time" : undefined}
              className={"dayTile " + (active === s ? "current" : "")}
              onClick={() => go("period", { s })}
            >
              <Scene t={scenes[s]} />
              <span className="signals">
                {!states.length ? (
                  <Signal state="empty" />
                ) : done === states.length ? (
                  <Signal state="Taken" />
                ) : (
                  states.map((state, i) => <Signal state={state} key={i} />)
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
export function Signal({ state }: { state: string }) {
  const { t } = useCare();
  const good = state.startsWith("Taken") || state === "Approved",
    bad = state === "Missed" || state === "Rejected";
  return (
    <span
      role="img"
      aria-label={t(state === "empty" ? "No medicines" : state)}
      className={
        "signal " + (good ? "finished" : bad ? "warning" : state === "Due now" ? "due" : "")
      }
    >
      <Ic
        n={
          good
            ? "check"
            : state === "Rejected"
              ? "x"
              : bad
                ? "warn"
                : state === "Due now"
                  ? "bell"
                  : state === "empty"
                    ? "dash"
                    : "clock"
        }
        s={34}
      />
    </span>
  );
}
function Quantity({ m }: { m: Drug }) {
  const q = amount(m.quantity);
  const { t } = useCare();
  const simple =
    q > 0 &&
    q <= 6 &&
    Number.isInteger(q * 2) &&
    (m.form === "tablet" || (m.form === "capsule" && Number.isInteger(q)));
  return (
    <span className="quantity" role="img" aria-label={displayAmount(m.quantity) + " " + t(m.form)}>
      {!simple ? (
        <Ic n="speaker" s={54} />
      ) : m.form === "capsule" ? (
        <Dose m={art(m)} s={56} />
      ) : (
        Array.from({ length: Math.ceil(q) }, (_, i) => (
          <svg key={i} viewBox="0 0 60 60" width="56" height="56" aria-hidden>
            {i + 1 <= q ? (
              <>
                <circle cx="30" cy="30" r="25" fill="#fffdf4" stroke="#205244" strokeWidth="4" />
                <path d="M19 41L41 19" stroke="#8daea0" strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle
                  cx="30"
                  cy="30"
                  r="25"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <path d="M12.32 47.68A25 25 0 0 1 47.68 12.32Z" fill="currentColor" />
              </>
            )}
          </svg>
        ))
      )}
    </span>
  );
}
function Sequence({ m }: { m: Drug }) {
  return (
    <span className="sequence">
      {m.food === "after" && (
        <>
          <Meal s={56} />
          <Ic n="right" s={32} />
        </>
      )}
      <Quantity m={m} />
      {m.food === "before" && (
        <>
          <Ic n="right" s={32} />
          <Meal s={56} />
        </>
      )}
    </span>
  );
}
export function Animation({
  medicine: m,
  slot,
  complete,
}: {
  medicine: Drug;
  slot: number;
  complete: boolean;
}) {
  const { t } = useCare(),
    [frame, set] = useState(0),
    [play, toggle] = useState(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [ready, markReady] = useState(false);
  const packetReady = useCallback(() => markReady(true), []);
  const fractional = !Number.isInteger(amount(m.quantity));
  const frames = [
    "recognise",
    "time",
    ...(m.food !== "none" ? ["food"] : []),
    "dose",
    ...(fractional || m.form === "liquid" ? [] : ["take"]),
  ];
  useEffect(() => {
    if (!play || complete) return;
    if (frame === 0 && !ready) return;
    const id = setTimeout(
      () => {
        if (frame === frames.length - 1) toggle(false);
        else set(frame + 1);
      },
      frame === 0 ? 3600 : 2300,
    );
    return () => clearTimeout(id);
  }, [play, frame, complete, ready]);
  return (
    <div className={"show " + (!play ? "paused" : "")} aria-label={m.name}>
      {!complete && frame === 0 ? (
        <Packet stage m={m} onReady={packetReady} />
      ) : (
        <div className="frame" key={frame}>
          {!complete && frames[frame] === "dose" ? (
            <div className="bigDose anim-pop">
              <Quantity m={m} />
            </div>
          ) : !complete &&
            frames[frame] === "food" &&
            (fractional || m.form === "liquid" || amount(m.quantity) > 2) ? (
            <div className="bigDose anim-pop">
              <Sequence m={m} />
            </div>
          ) : (
            <StoryFrame
              kind={complete ? "done" : frames[frame]}
              m={art(m)}
              slot={scenes[slot]}
              onYes={() => {}}
              onNo={() => {}}
            />
          )}
        </div>
      )}
      {!complete && (
        <div className="controls row">
          <Icon
            n={play ? "pause" : "play"}
            label={t(play ? "Pause" : "Play")}
            click={() => {
              if (!play && frame === frames.length - 1) {
                markReady(false);
                set(0);
              }
              toggle(!play);
            }}
          />
          <Icon
            n="replay"
            label={t("Replay")}
            click={() => {
              if (frame !== 0) markReady(false);
              set(0);
              toggle(true);
            }}
          />
        </div>
      )}
    </div>
  );
}
export function Period() {
  const { db, p, d, r, save, t, say } = useCare(),
    s = r.s!,
    all = scheduled(db, p, d, s),
    v = (x: string) => translate(db.prefs.voice, x);
  const [id, select] = useState(""),
    [win, celebrate] = useState(false),
    m = all.find((x) => x.id === id);
  const done = (x: Drug) => status(db, p, x, s, d).startsWith("Taken");
  function listen(x: Drug) {
    const state = status(db, p, x, s, d);
    say(
      [
        v(periods[s]),
        windowLabel(p, s),
        v(state),
        state === "Due now" ? v("Scheduled dose") : "",
        describe(x, v, true),
      ]
        .filter(Boolean)
        .join(". "),
    );
  }
  useEffect(() => {
    if (win) {
      const timer = setTimeout(() => celebrate(false), 2700);
      return () => clearTimeout(timer);
    }
  }, [win]);
  const [ask, confirmAction] = useState("");
  function record(x: Drug) {
    const undo = done(x),
      at = new Date(),
      key = [p.id, date(at), s].join("/");
    const prompt = undo
      ? "Undo confirmation?"
      : status(db, p, x, s, at) !== "Due now"
        ? "Outside the scheduled time. Record as already taken?"
        : "";
    if (prompt && prompt !== ask) {
      confirmAction(prompt);
      say(v(prompt));
      return;
    }
    confirmAction("");
    const finish =
      !undo && all.every((y) => y.id === x.id || done(y)) && !db.celebrated.includes(key);
    const [a, b] = p.times[s].map(minute);
    if (
      !save((next) => {
        next.logs.push(
          log(
            p,
            x,
            s,
            at,
            undo
              ? "Undone"
              : nowMin(at) <
                  (x.start === date(at) && x.startTime ? Math.max(a, minute(x.startTime)) : a)
                ? "Taken early"
                : nowMin(at) >= b
                  ? "Taken late"
                  : "Taken on time",
          ),
        );
        if (finish) next.celebrated.push(key);
      })
    )
      return;
    if (finish) {
      celebrate(true);
      say(v("Well done! All medicines completed."));
    }
  }
  return (
    <>
      <div className="actions periodTop">
        <Scene t={scenes[s]} />
        <Icon
          n="speaker"
          label={t("Listen")}
          click={() =>
            m
              ? listen(m)
              : say(
                  all.length
                    ? v(periods[s]) +
                        ". " +
                        windowLabel(p, s) +
                        ". " +
                        all
                          .map((x) => describe(x, v, true) + " " + v(status(db, p, x, s, d)))
                          .join(". ")
                    : v("No medicines"),
                )
          }
        />
      </div>
      {m ? (
        <>
          <h2 className="medicineName">{m.name}</h2>
          <Animation key={m.id} medicine={m} slot={s} complete={done(m)} />
          {ask ? (
            <div className="actions confirmAction">
              <Icon n="x" label={t("Cancel")} click={() => confirmAction("")} />
              <Icon n="warn" label={t(ask)} click={() => say(v(ask))} />
              <button className="primary" aria-label={t("Confirm")} onClick={() => record(m)}>
                <Ic n="check" s={46} />
              </button>
            </div>
          ) : (
            <div className="actions">
              <button
                className={done(m) ? "" : "primary"}
                aria-label={t(done(m) ? "Undo" : "Mark as taken") + " " + m.name}
                onClick={() => record(m)}
              >
                <Ic n={done(m) ? "replay" : "check"} s={48} />
              </button>
              <Icon n="speaker" label={t("Listen") + " " + m.name} click={() => listen(m)} />
            </div>
          )}
        </>
      ) : (
        !all.length && (
          <div className="show" aria-label={t("No medicines")}>
            <Companion s={180} />
            <Signal state="empty" />
          </div>
        )
      )}
      {all.map((x) => (
        <button
          key={x.id}
          className="medicineRow"
          aria-label={x.name}
          aria-description={describe(x, t) + " " + t(status(db, p, x, s, d))}
          aria-pressed={id === x.id}
          onClick={() => {
            confirmAction("");
            select(x.id);
            window.scrollTo(0, 0);
            listen(x);
          }}
        >
          <Packet m={x} />
          <span className="details">
            <b className="medicineName">{x.name}</b>
            <Sequence m={x} />
            <Signal state={status(db, p, x, s, d)} />
          </span>
        </button>
      ))}
      {win && (
        <div className="win" role="status" aria-label={t("Well done! All medicines completed.")}>
          <Logo />

          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              style={{
                [i % 2 ? "right" : "left"]: 0,
                top: 15 + (i % 7) * 8 + "%",
                background: ["#f4ae53", "#71b796", "#b097d9"][i % 3],
                animationDelay: (i % 5) * 0.1 + "s",
                animationName: i % 2 ? "fromRight" : "fromLeft",
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
