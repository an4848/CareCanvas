import { useState, useEffect, useCallback } from "react";
import { Packet } from "./Packet";
import { amount, displayAmount } from "./prefill";
import { Ic, Scene, Companion } from "../art";
import { StoryFrame } from "../patient2";
import { type Drug, art, periods, minute, nowMin, date, status, scheduled, log } from "./model";
import { useCare, describe, Icon, Badge, windowLabel, Logo } from "./common";
import { translate } from "./languages";
const scenes = ["morning", "afternoon", "evening", "night"] as const;
export function Patient() {
  const { db, p, d, go, t, say } = useCare(),
    v = (s: string) => translate(db.prefs.voice, s);
  const active = p.times.findIndex(([a, b]) => nowMin(d) >= minute(a) && nowMin(d) < minute(b));
  const phone = db.carers.find((x) => x.id === p.primary)?.phone;
  function call(n: string, num?: string) {
    const label = t(n === "phone" ? "Call caregiver" : "Call pharmacy");
    return num ? (
      <a className={"icon " + n} title={label} aria-label={label} href={"tel:" + num}>
        <Ic n={n} />
      </a>
    ) : (
      <Icon n={n} label={label} click={() => alert(t("Contact not added yet"))} />
    );
  }
  return (
    <>
      <div className="row between">
        <h1>{p.name}</h1>
        <div className="row">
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
                      ...scheduled(db, p, d, s).map(
                        (m) => m.name + " " + v(status(db, p, m, s, d)),
                      ),
                    ].join(", "),
                  )
                  .join(". "),
              )
            }
          />
          {call("phone", phone)}
          {call("cross", p.hospital)}
        </div>
      </div>
      <p>
        {t("Today")} ·{" "}
        {d.toLocaleDateString(document.documentElement.lang + "-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
      </p>
      <div className="tiles">
        {periods.map((name, s) => {
          const states = scheduled(db, p, d, s).map((m) => status(db, p, m, s, d)),
            done = states.filter((x) => x.startsWith("Taken")).length;
          return (
            <button
              key={s}
              className={"tile " + (active === s ? "current" : active >= 0 ? "dim" : "")}
              onClick={() => go("period", { s })}
            >
              <Scene t={scenes[s]} />
              <span className="tileInfo">
                <b>{t(name)}</b>
                <small>{windowLabel(p, s)}</small>
                {states.length ? (
                  <Badge state={states.find((x) => !x.startsWith("Taken")) || "Taken"} />
                ) : (
                  <small>{t("No medicines")}</small>
                )}
                {!!states.length && (
                  <small>
                    {done}/{states.length}
                  </small>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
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
    ...(!fractional && m.food !== "none" && +m.quantity <= 2 ? ["food"] : []),
    ...(fractional || +m.quantity <= 2 || m.form === "liquid" ? ["dose"] : []),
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
          {fractional && !complete && frames[frame] === "dose" ? (
            <div className="grid h-full place-content-center text-center">
              <b className="text-8xl">{displayAmount(m.quantity)}</b>
              <strong className="text-4xl">{t(m.form)}</strong>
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
  function record(x: Drug) {
    const undo = done(x),
      at = new Date(),
      key = [p.id, date(at), s].join("/");
    if (undo && !confirm(t("Undo confirmation?"))) return;
    if (
      !undo &&
      status(db, p, x, s, at) !== "Due now" &&
      !confirm(t("Outside the scheduled time. Record as already taken?"))
    )
      return;
    const finish =
      !undo && all.every((y) => y.id === x.id || done(y)) && !db.celebrated.includes(key);
    const [a, b] = p.times[s].map(minute);
    save((next) => {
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
    });
    if (finish) {
      celebrate(true);
      say(v("Well done! All medicines completed."));
    }
  }
  return (
    <>
      <div className="row">
        <Icon
          n="speaker"
          label={t("Listen")}
          click={() =>
            m
              ? listen(m)
              : say(
                  all.length
                    ? all
                        .map((x) => describe(x, v, true) + " " + v(status(db, p, x, s, d)))
                        .join(". ")
                    : v("No medicines"),
                )
          }
        />
        <div>
          <h1>{t(periods[s])}</h1>
          <small>{windowLabel(p, s)}</small>
        </div>
      </div>
      {m ? (
        <>
          <Animation key={m.id} medicine={m} slot={s} complete={done(m)} />
          <button className="primary wide" onClick={() => record(m)}>
            {done(m) ? t("Undo") : "✓ " + t("Mark as taken")} · {m.name}
          </button>
        </>
      ) : (
        <div className="show">
          <Companion s={150} />
          <b>{t(all.length ? "Select a medicine" : "No medicines")}</b>
        </div>
      )}
      {all.map((x) => (
        <button
          key={x.id}
          className="open panel"
          aria-pressed={id === x.id}
          onClick={() => {
            select(x.id);
            listen(x);
          }}
        >
          <Packet m={x} />
          <span>
            <b>{x.name}</b>
            <small>{describe(x, t).slice(x.name.length + 3)}</small>
            <Badge state={status(db, p, x, s, d)} />
          </span>
        </button>
      ))}
      {win && (
        <div className="win" role="status">
          <Logo />
          <b>{t("Well done! All medicines completed.")}</b>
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
