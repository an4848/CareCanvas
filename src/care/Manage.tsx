import { Face } from "./Patient";
import { PhotoPicker } from "./PhotoPicker";
import { useState } from "react";
import { Packet } from "./Packet";
import { valid } from "./prefill";
import { Ic, Sym } from "../art";
import { MEDS } from "../data";
import {
  profile,
  medicine,
  periods,
  minute,
  doses,
  nowMin,
  remove,
  type Drug,
  type Profile,
  lastDay,
} from "./model";
import {
  useCare,
  Field,
  Check,
  Summary,
  Icon,
  Badge,
  describe,
  windowLabel,
  stamp,
} from "./common";
export function Profiles() {
  const { r, db, go, t } = useCare(),
    is = r.role === "patient";
  return (
    <>
      <h1>{t(is ? "Patients" : "Caregivers")}</h1>
      <p>{t("Choose a profile")}</p>
      {(is ? db.patients : db.carers).map((x) => (
        <div key={x.id} className="row panel">
          <button
            className="open"
            onClick={() =>
              go(
                r.id === "rx" ? "inbox" : is ? "patient" : "dashboard",
                is ? { pid: x.id } : { cid: x.id },
              )
            }
          >
            <span className="smallFace">
              <Face patient={x} />
            </span>
            <span>
              <Summary patient={x} />
            </span>
          </button>
          <Icon n="edit" label={t("Edit") + " " + x.name} click={() => go("edit", { id: x.id })} />
        </div>
      ))}
      <button className="primary" onClick={() => go("edit")}>
        ＋ {t(is ? "Add patient" : "Add caregiver")}
      </button>
    </>
  );
}
export function Editor() {
  const { db, r, c, save, t, back, home } = useCare(),
    is = r.role === "patient" || (!!c && r.id !== c.id);
  const list = is ? db.patients : db.carers,
    old = list.find((x) => x.id === r.id);
  const [x, set] = useState<Profile>(() => old || profile("", "", "", "", is && c ? [c.id] : []));
  const [links, assign] = useState(
    is ? x.links : db.patients.filter((p) => p.links.includes(x.id)).map((p) => p.id),
  );
  const change = (a: Partial<Profile>) => set({ ...x, ...a });
  function apply(e: React.FormEvent) {
    e.preventDefault();
    save((d) => {
      const all = is ? d.patients : d.carers;
      const item = { ...x, name: x.name.trim() };
      if (is) {
        item.links = links;
        item.primary = links.includes(x.primary) ? x.primary : links[0] || "";
      } else
        for (const p of d.patients) {
          p.links = p.links.filter((i) => i !== x.id);
          if (links.includes(p.id)) p.links.push(x.id);
          if (!p.links.includes(p.primary)) p.primary = p.links[0] || "";
        }
      if (old) all[all.findIndex((y) => y.id === x.id)] = item;
      else all.push(item);
      d.notices = d.notices.filter(
        (n) =>
          n.recipient === n.pid ||
          d.patients.find((p) => p.id === n.pid)?.links.includes(n.recipient),
      );
    });
    if (is && c && !links.includes(c.id) && old) home();
    else back();
  }
  return (
    <form onSubmit={apply}>
      <h1>{t(old ? "Edit" : is ? "Add patient" : "Add caregiver")}</h1>
      <Field label="Full name" value={x.name} set={(name) => change({ name })} />
      <div className="pair">
        <Field
          label="Age"
          type="number"
          min={0}
          max={125}
          value={x.age}
          set={(age) => change({ age })}
        />
        <Field label="Phone" type="tel" value={x.phone} set={(phone) => change({ phone })} />
      </div>
      {is ? (
        <>
          <Field
            label="Allergies"
            optional
            value={x.allergies}
            set={(allergies) => change({ allergies })}
          />
          <Field
            label="Medical notes"
            optional
            value={x.notes}
            set={(notes) => change({ notes })}
          />
          <Field
            label="Pharmacy or hospital phone"
            optional
            type="tel"
            value={x.hospital}
            set={(hospital) => change({ hospital })}
          />
        </>
      ) : (
        <Field
          label="Relationship"
          optional
          value={x.relation}
          set={(relation) => change({ relation })}
        />
      )}
      <h2>{t(is ? "Assigned caregivers" : "Assigned patients")}</h2>
      {(is ? db.carers : db.patients).map((y) => (
        <Check
          key={y.id}
          label={y.name}
          value={links.includes(y.id)}
          set={(v) => assign(v ? [...links, y.id] : links.filter((i) => i !== y.id))}
        />
      ))}
      {is && links.length > 0 && (
        <label>
          {t("Primary caregiver")}
          <select
            value={links.includes(x.primary) ? x.primary : links[0]}
            onChange={(e) => change({ primary: e.target.value })}
          >
            {links.map((i) => (
              <option value={i} key={i}>
                {db.carers.find((y) => y.id === i)?.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="row">
        <button className="primary">{t("Save")}</button>
        {old && (
          <button
            type="button"
            className="danger"
            onClick={() => {
              if (confirm(t("Delete this profile and its records?"))) {
                save((d) => remove(d, x.id));
                if (c) home();
                else back();
              }
            }}
          >
            {t("Delete")}
          </button>
        )}
      </div>
    </form>
  );
}
export function Dashboard() {
  const { db, c, d, go, t } = useCare();
  return (
    <>
      <h1>
        {t("Hello")}, {c.name}!
      </h1>
      <button
        className="carePortrait"
        aria-label={t("Edit") + " " + c.name}
        onClick={() => go("carePhoto")}
      >
        <Face patient={c} />
        <Ic n="camera" s={42} />
      </button>
      <div className="row wrap">
        <button onClick={() => go("edit")}>＋ {t("Add patient")}</button>
        <button onClick={() => go("inbox")}>{t("Prescriptions")}</button>
      </div>
      <h2>{t("Assigned patients")}</h2>
      {db.patients
        .filter((p) => p.links.includes(c.id))
        .map((p) => {
          const all = doses(db, p, d),
            miss = all.filter((x) => x.state === "Missed").length;
          return (
            <button key={p.id} className="open panel" onClick={() => go("manage", { pid: p.id })}>
              <span className="avatar">{p.name[0]}</span>
              <span>
                <Summary patient={p} />
                <small>
                  {all.filter((x) => x.state.startsWith("Taken")).length}/{all.length} {t("Taken")}{" "}
                  · {miss} {t("Missed")}
                </small>
              </span>
              <Ic n="right" />
            </button>
          );
        })}
      <button onClick={() => go("edit", { id: c.id })}>
        {t("Assigned patients")} · {t("Edit")}
      </button>
    </>
  );
}
export function Management() {
  const { db, p, d, go, t, save } = useCare(),
    miss = doses(db, p, d).filter((x) => x.state === "Missed");
  return (
    <>
      <h1>{p.name}</h1>
      <p>
        {t("Age")} {p.age} · {p.phone}
      </p>
      <p>
        {t("Allergies")} · {p.allergies || "—"} {p.notes}
      </p>
      <p>
        {t("Caregivers")} ·{" "}
        {p.links
          .map((i) => db.carers.find((x) => x.id === i)?.name + (p.primary === i ? " ★" : ""))
          .join(", ")}
      </p>
      <div className="row wrap">
        <button onClick={() => go("edit", { id: p.id })}>{t("Edit")}</button>
        <button onClick={() => go("schedule")}>{t("Schedule")}</button>
        <button onClick={() => go("inbox")}>{t("Prescriptions")}</button>
      </div>
      <h2>{t("Missed medicines")}</h2>
      {!miss.length
        ? t("All on track")
        : miss.map(({ m, s }) => (
            <div className="warning" key={m.id + s}>
              <b>{m.name}</b> · {t(periods[s])} · {windowLabel(p, s)}
              <small>
                {t("Missed")} · {nowMin(d) - minute(p.times[s][1])} {t("minutes past end")}
              </small>
            </div>
          ))}
      <div className="row wrap between">
        <h2>{t("Medicines")}</h2>
        <button onClick={() => go("drug")}>＋ {t("Add medicine")}</button>
      </div>
      <div className="rail">
        {db.meds
          .filter((m) => m.pid === p.id && m.active)
          .map((m) => (
            <section key={m.id}>
              <Packet m={m} size={128} />
              <b>{describe(m, t)}</b>
              <PhotoPicker key={JSON.stringify([m.name, m.dose, m.form])} m={m} />
              {m.slots.map((s) => (
                <small key={s}>
                  {t(periods[s])} · {windowLabel(p, s)}{" "}
                  {t(doses(db, p, d).find((x) => x.m.id === m.id && x.s === s)?.state || "")}
                </small>
              ))}
              <small>
                {m.start} {m.startTime} – {lastDay(m)}
                {m.interval && " · " + m.interval}
              </small>
              <div className="row">
                <button onClick={() => go("drug", { id: m.id })}>{t("Edit")}</button>
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm(t("Remove medicine?")))
                      save((b) => (b.meds.find((y) => y.id === m.id)!.active = false));
                  }}
                >
                  {t("Remove")}
                </button>
              </div>
            </section>
          ))}
      </div>
      <h2>{t("Medication history")}</h2>
      {db.logs
        .filter((l) => l.pid === p.id)
        .reverse()
        .map((l) => (
          <div key={l.id} className="line">
            <Badge state={l.status} /> {l.name} · {t(periods[l.slot])}
            <small>
              {stamp(l.at)} · {l.time}
            </small>
          </div>
        ))}
    </>
  );
}
export function Schedule() {
  const { p, save, back, t } = useCare(),
    [times, set] = useState(p.times),
    [grace, g] = useState(String(p.grace));
  const valid = times.every(
    ([a, b], i) => a < b && (!i || times[i - 1][1] <= a) && minute(b) + Number(grace) <= 1440,
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) {
          save((db) =>
            Object.assign(
              db.patients.find((x) => x.id === p.id)!,
              { times, grace: Number(grace) },
            ),
          );
          back();
        }
      }}
    >
      <h1>{t("Schedule")}</h1>
      {times.map((pair, i) => (
        <div key={i}>
          <h2>{t(periods[i])}</h2>
          <div className="pair">
            {pair.map((v, j) => (
              <Field
                key={j}
                label={j ? "End" : "Start"}
                type="time"
                value={v}
                set={(value) => {
                  const next = structuredClone(times);
                  next[i][j] = value;
                  set(next);
                }}
              />
            ))}
          </div>
        </div>
      ))}
      <Field label="Grace period (minutes)" type="number" min={0} max={720} value={grace} set={g} />
      {!valid && <p role="alert">{t("Keep periods in order and finish grace by midnight.")}</p>}
      <button disabled={!valid} className="primary">
        {t("Save")}
      </button>
    </form>
  );
}
export function DrugFields({ m, set }: { m: Drug; set: (v: Drug) => void }) {
  const { t } = useCare(),
    patch = (a: Partial<Drug>) => set({ ...m, ...a });
  return (
    <fieldset>
      <Field label="Medicine name" value={m.name} set={(name) => patch({ name })} />
      <div className="pair">
        <Field label="Dose / strength" value={m.dose} set={(dose) => patch({ dose })} />
        <Field
          label="Quantity"
          placeholder="½ / 0.5 / 1"
          value={m.quantity}
          set={(quantity) => patch({ quantity })}
        />
      </div>
      <button type="button" onClick={() => patch({ quantity: "½" })}>
        ½ · {t("Half")}
      </button>
      <div className="pair">
        {(["form", "food"] as const).map((k) => (
          <label key={k}>
            {t(k === "form" ? "Form" : "Food")}
            <select required value={m[k]} onChange={(e) => patch({ [k]: e.target.value })}>
              <option value="">—</option>
              {(k === "form" ? ["tablet", "capsule", "liquid"] : ["none", "before", "after"]).map(
                (x) => (
                  <option key={x} value={x}>
                    {t(x)}
                  </option>
                ),
              )}
            </select>
          </label>
        ))}
      </div>
      <Field
        label="Instructions"
        optional
        value={m.instructions}
        set={(instructions) => patch({ instructions })}
      />
      <div className="pair">
        <Field label="Start date" type="date" value={m.start} set={(start) => patch({ start })} />
        <Field
          label="Duration (days)"
          type="number"
          min={1}
          max={3650}
          value={m.days}
          set={(days) => patch({ days })}
        />
      </div>
      <b>{t("Select timing")}</b>
      <div className="pair">
        {periods.map((v, s) => (
          <Check
            key={v}
            label={t(v)}
            value={m.slots.includes(s)}
            set={(a) =>
              patch({ slots: a ? [...m.slots, s].sort() : m.slots.filter((i) => i !== s) })
            }
          />
        ))}
      </div>
      <div className="pair">
        <Field label="Frequency" optional value={m.frequency ?? ""}
          set={(frequency) => patch({ frequency })} />
        <Field
          label="Interval"
          optional
          value={m.interval || ""}
          set={(interval) => patch({ interval })}
        />
        <Field
          label="Start time"
          optional
          type="time"
          value={m.startTime || ""}
          set={(startTime) => patch({ startTime })}
        />
      </div>
      <small>
        {t("Daily reminders use the selected periods. Check these against the prescription.")}
      </small>
      {m.slots.length > 0 && !valid(m) && <p role="alert">{t("Quantity") + " > 0"}</p>}
      {!m.slots.length && <p>{t("Select timing")}</p>}
      <div className="row wrap">
        {MEDS.map((x, i) => (
          <button
            type="button"
            key={i}
            aria-label={t("Symbol") + " " + (i + 1)}
            aria-pressed={i === m.style}
            onClick={() => patch({ style: i })}
          >
            <Sym k={x.sym} s={28} />
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export function DrugEditor() {
  const { db, p, r, t, save, back } = useCare(),
    [m, set] = useState(() => db.meds.find((x) => x.id === r.id) || medicine(p.id));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save((b) => {
          if (r.id) b.meds[b.meds.findIndex((x) => x.id === m.id)] = m;
          else b.meds.push(m);
        });
        back();
      }}
    >
      <h1>{t(r.id ? "Edit" : "Add medicine")}</h1>
      <DrugFields m={m} set={set} />
      <button className="primary" disabled={!valid(m)}>
        {t("Save")}
      </button>
    </form>
  );
}
