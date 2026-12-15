import { prepareNarration } from "./narration";
import { PhotoPicker } from "./PhotoPicker";
import { Camera } from "./Camera";
import { useState, useEffect, useRef } from "react";
import { StageArt } from "../patient2";
import { Ic } from "../art";
import { type Rx, periods, emptyReview, asDraft, forEditor, prescription, review, type ReviewItem } from "./model";
import { useCare, Check, Badge, stamp } from "./common";
import { Packet } from "./Packet";
import { amount } from "./prefill";
import { DrugFields } from "./Manage";
import { photo, scan, extract, type Draft } from "./api";
function Picture({ x }: { x: Rx }) {
  const [url, set] = useState("");
  useEffect(() => {
    let active = true,
      link = "";
    if (x.image)
      photo(x.image)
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
  }, [x.image]);
  return x.image ? (
    <img src={url || undefined} alt={x.raw} />
  ) : (
    <div className="paper">
      <b>℞</b>
      {x.original.map((m) => (
        <p key={m.id}>
          {m.name} · {m.dose}
        </p>
      ))}
      <i>CareCanvas</i>
    </div>
  );
}
export function Inbox() {
  const { db, c, r, p, t, go, save } = useCare(),
    doctor = r.role === "pharmacist";
  const [filter, f] = useState("All");
  const [selected, select] = useState("");
  const people = db.patients.filter((y) => doctor || y.links.includes(c?.id));
  const rows = db.rx
    .filter((x) =>
      p
        ? x.pid === p.id
        : doctor || db.patients.some((y) => y.id === x.pid && y.links.includes(c?.id)),
    )
    .filter((x) => p || !selected || x.pid === selected)
    .reverse()
    .sort((a, b) => b.at - a.at);
  const list = rows.filter(
    (x) =>
      filter === "All" ||
      (filter === "Pending"
        ? x.status === "Uploaded" || x.status.startsWith("Waiting")
        : filter === "Under review"
          ? ["Changes made", "Under review"].includes(x.status)
          : filter === x.status),
  );
  if (!doctor && !p && !c)
    return <button onClick={() => go("profiles", { id: "rx" })}>{t("Choose a profile")}</button>;
  return (
    <>
      <h1>{t(doctor ? "Prescription review" : "Prescriptions")}</h1>
      {p && <h2>{p.name}</h2>}
      {!p && (
        <div className="row wrap">
          {people.map((y) => (
            <button
              key={y.id}
              aria-pressed={selected === y.id}
              onClick={() => select(selected === y.id ? "" : y.id)}
            >
              {y.name}
            </button>
          ))}
        </div>
      )}
      {!doctor && (
        <button className="primary" onClick={() => go("upload")}>
          ＋ {t("Upload Prescription")}
        </button>
      )}
      <div className="row wrap filters">
        {["All", "Pending", "Under review", "Approved", "Rejected"].map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => f(k)}>
            {t(k)}
          </button>
        ))}
      </div>
      {!list.length && t("No prescriptions")}
      {list.map((x) => (
        <button
          key={x.id}
          className="panel open"
          onClick={() => {
            if ((doctor || c) && x.status === "Uploaded")
              return go("upload", { pid: x.pid, id: x.id });
            if ((doctor || c) && x.status.startsWith("Waiting"))
              save((b) => {
                const index = b.rx.findIndex((y) => y.id === x.id);
                if (b.rx[index]?.status.startsWith("Waiting"))
                  b.rx[index] = review(
                    x,
                    "Under review",
                    c?.name || t("Pharmacist / Doctor"),
                    x.items,
                  );
              });
            go("review", { id: x.id, pid: x.pid });
          }}
        >
          <div className="thumb">
            <Picture x={x} />
          </div>
          <span>
            <b>{db.patients.find((y) => y.id === x.pid)?.name}</b>
            <small>{stamp(x.at)}</small>
            <Badge state={x.status} />
          </span>
          <Ic n="right" />
        </button>
      ))}
    </>
  );
}
export function Upload() {
  const { db, p, c, t, save, go, back, r } = useCare(),
    patients = db.patients.filter((x) => (p ? x.id === p.id : x.links.includes(c.id)));
  const [pid, choose] = useState(patients[0]?.id),
    [file, pick] = useState<File>(),
    [url, preview] = useState(""),
    [ok, agree] = useState(false),
    [draft, read] = useState<Draft>(),
    [text, edit] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(false),
    [checked, verify] = useState(false);
  const queued = db.rx.find((x) => x.pid === p?.id && x.id === r.id && x.status === "Uploaded");
  useEffect(() => {
    if (!queued) return;
    let active = true;
    photo(queued.image)
      .then((f) => {
        if (active) {
          if (f) pick(f);
          else fail(true);
        }
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [queued?.image]);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => {
    const u = file ? URL.createObjectURL(file) : "";
    preview(u);
    return () => {
      URL.revokeObjectURL(u);
      ctrl.current?.abort();
    };
  }, [file]);
  async function submit() {
    if (!file || busy || !ok) return;
    const controller = new AbortController();
    ctrl.current = controller;
    wait(true);
    fail(false);
    try {
      if (!draft) {
        const a = await scan(file, controller.signal);
        read(a);
        edit(a.raw_text);
      } else {
        const items = await extract(
          pid,
          draft,
          text,
          controller.signal,
          patients.find((y) => y.id === pid)!.times,
        );
        const x = prescription(
          pid,
          queued?.image || draft.prescription_id,
          draft.raw_text + (draft.raw_text !== text ? "\n→\n" + text : ""),
          items,
          c?.name || t("Pharmacist / Doctor"),
        );
        if (queued) {
          x.id = queued.id;
          x.at = queued.at;
          x.events = [...queued.events, ...x.events.slice(1)];
        } else await photo(x.image, file);
        if (controller.signal.aborted) return;
        if (
          !save((b) => {
            if (!queued) {
              b.rx.push(x);
              return;
            }
            const index = b.rx.findIndex(
              (a) => a.id === queued.id && a.status === "Uploaded" && a.pid === pid,
            );
            if (index < 0 || (c && !b.patients.some((a) => a.id === pid && a.links.includes(c.id))))
              throw Error();
            b.rx[index] = x;
          })
        )
          return;
        go("review", { pid, id: x.id });
      }
    } catch {
      if (!controller.signal.aborted) fail(true);
    } finally {
      wait(false);
    }
  }
  function reset() {
    ctrl.current?.abort();
    pick(undefined);
    read(undefined);
    agree(false);
    verify(false);
    fail(false);
  }
  return (
    <>
      <h1>{t("Upload Prescription")}</h1>
      {r.id && !queued ? (
        <button onClick={back}>{t("Back")}</button>
      ) : !pid ? (
        t("Add patient")
      ) : (
        <>
          <label>
            {t("Patient")}
            <select disabled={busy} value={pid} onChange={(e) => choose(e.target.value)}>
              {patients.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          {!file && queued ? (
            <p role="status">
              {t(
                error
                  ? "Could not process. Check the image, API keys and servers, then retry."
                  : "Processing…",
              )}
            </p>
          ) : !file ? (
            <>
              <div className="show">
                <StageArt i={0} />
              </div>
              <Camera pick={pick} />
              <label className="pick">
                <Ic n="image" />
                {t("Choose image")}
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => pick(e.target.files?.[0])}
                />
              </label>
            </>
          ) : (
            <>
              {busy ? (
                <div className="show">
                  <StageArt i={draft ? 2 : 1} />
                </div>
              ) : (
                <img className="preview" src={url || undefined} alt={t("Prescription")} />
              )}
              {file.size > 8388608 || !["image/jpeg", "image/png"].includes(file.type) ? (
                <p>JPG / PNG · ≤ 8 MB</p>
              ) : (
                <>
                  <Check
                    label={t(
                      "I agree to send the image to Gemini and use online medicine lookup.",
                    )}
                    value={ok}
                    set={agree}
                  />
                  {draft && (
                    <>
                      <label>
                        {t("Check the transcript")}
                        <textarea
                          rows={6}
                          value={text}
                          onChange={(e) => {
                            edit(e.target.value);
                            verify(false);
                          }}
                        />
                      </label>
                      <Check label={t("I checked the transcript")} value={checked} set={verify} />
                    </>
                  )}
                  {error && (
                    <p role="alert" className="warning">
                      {t("Could not process. Check the image, API keys and servers, then retry.")}
                    </p>
                  )}
                  <button
                    className="primary"
                    disabled={busy || !ok || (!!draft && (!checked || !text.trim()))}
                    onClick={submit}
                  >
                    {t(
                      busy
                        ? "Processing…"
                        : error
                          ? "Retry"
                          : draft
                            ? "Submit for review"
                            : "Upload",
                    )}
                  </button>
                </>
              )}
              {!queued && <button onClick={reset}>{t("Choose again")}</button>}
            </>
          )}
        </>
      )}
      {queued && !busy && (
        <button
          className="danger"
          onClick={() => {
            if (!confirm(t("Delete prescription?"))) return;
            if (
              save((b) => {
                b.rx = b.rx.filter(
                  (y) => y.id !== queued.id || y.pid !== pid || y.status !== "Uploaded",
                );
              })
            )
              back();
          }}
        >
          {t("Delete prescription")}
        </button>
      )}
      <button onClick={back}>{t("Cancel")}</button>
    </>
  );
}
export function Review() {
  const { db, r, p, c, t, save, back, go } = useCare(),
    x = db.rx.find((y) => y.id === r.id)!;
  const [items, set] = useState(() => x.items.map(forEditor)),
    [reason, explain] = useState(""),
    [reject, toggle] = useState(false);
  const can =
    (r.role === "pharmacist" || (c && p.links.includes(c.id))) &&
    !["Approved", "Rejected"].includes(x.status);
  const summary = (m: ReviewItem) =>
    [
      m.name, m.dose, [m.quantity,m.form && t(m.form)].filter(Boolean).join(" "),
      m.food && t(m.food), m.frequency,
      m.slots?.map((i) => t(periods[i])).join(", "),
      [m.start, m.startTime].filter(Boolean).join(" "),
      m.interval, m.days && m.days + " " + t("days"), m.instructions,
    ].filter(Boolean).join(" · ");
  const [deleting, setDeleting] = useState(false);
  function deletePrescription(removeDoses: boolean) {
    let deleted = false;
    save((b) => {
      const existing = b.rx.find((y) => y.id === x.id && y.pid === p.id);
      if (!existing || existing.events.length !== x.events.length) return;
      if (c && !b.patients.find((patient) => patient.id === p.id)?.links.includes(c.id)) return;
      const ids = new Set(existing.items.map((m) => m.id));
      if (removeDoses && existing.status === "Approved") {
        for (const m of b.meds) if (m.pid === p.id && ids.has(m.id)) m.active = false;
      }
      b.rx = b.rx.filter((y) => y.id !== existing.id);
      deleted = true;
    });
    if (deleted) back();
    else showIssue(stale);
  }
  const [zoom, expand] = useState(false);
  const [by, sign] = useState(c?.name || "");
  const [issue, showIssue] = useState("");
  const [confirming, ask] = useState(false);
  const version = useRef(x.events.length);
  const lang = db.prefs.lang;
  const stale = [
    "This review changed. Reopen it from Prescriptions.",
    "समीक्षा बदल गई है। पर्चे से इसे फिर खोलें।",
    "ஆய்வு மாறிவிட்டது. மருந்துச் சீட்டிலிருந்து மீண்டும் திறக்கவும்.",
  ][lang];
  function resetPrompt() {
    ask(false);
    showIssue("");
  }
  function submitReview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!can) return;
    const form = e.currentTarget;
    const fields = form.querySelectorAll("fieldset");
    function flag(message: string, field?: HTMLElement | null) {
      ask(false);
      showIssue(message);
      if (field) {
        field.focus({ preventScroll: true });
        field.scrollIntoView({ block: "center" });
        if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement)
          field.reportValidity();
      }
    }
    if (!reject && !items.length) return flag(t("Add medicine"));
    if (!reject)
      for (const [index, m] of items.entries()) {
        const group = fields[index];
        const prefix = (m.name.trim() || t("Medicine name") + " " + (index + 1)) + " · ";
        const invalid = group.querySelector<HTMLElement>("input:invalid, select:invalid");
        if (invalid)
          return flag(
            prefix + (invalid.closest("label")?.firstChild?.textContent || t("Review details")),
            invalid,
          );
        if (!Number.isFinite(amount(m.quantity)) || amount(m.quantity) <= 0)
          return flag(
            prefix + t("Quantity") + " > 0",
            group.querySelector<HTMLInputElement>("input[placeholder]"),
          );
        if (!m.slots.length)
          return flag(
            prefix + t("Select timing"),
            group.querySelector<HTMLInputElement>('input[type="checkbox"]'),
          );
      }
    if (!form.reportValidity()) return;
    if (reject) {
      if (reason.trim()) action("Rejected");
      return;
    }
    if (c && !confirming) {
      showIssue("");
      ask(true);
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[data-confirm]")?.focus());
      return;
    }
    if (c || confirm(t("Approve and add to schedule?"))) action("Approved");
  }
  function action(state: string) {
    if (!can) return;
    const drafts = items.map(asDraft);
    const changed = JSON.stringify(drafts) !== JSON.stringify(x.original);
    // Symbols are app decoration. Assign one only when activating the schedule.
    const scheduledItems = items.map((m,i) => m.style < 0 ? {...m,style:i%5} : m);
    const updated = review(
      x,
      state === "Save" ? (changed ? "Changes made" : "Under review") : state,
      by.trim() || t("Pharmacist / Doctor"),
      state === "Approved" ? scheduledItems : drafts,
      reason,
    );
    let committed = false;
    const saved = save((b) => {
      const index = b.rx.findIndex((y) => y.id === x.id);
      if (
        index < 0 ||
        b.rx[index].events.length !== version.current ||
        ["Approved", "Rejected"].includes(b.rx[index].status) ||
        (c && !b.patients.find((y) => y.id === x.pid)?.links.includes(c.id))
      ) {
        ask(false);
        showIssue(stale);
        return;
      }
      committed = true;
      b.rx[index] = updated;
      if (state === "Approved") b.meds.push(...scheduledItems);
    });
    if (!committed || !saved) return;
    if (state === "Approved" && db.prefs.enabled) void prepareNarration(scheduledItems, db.prefs.voice);
    if (state === "Save") {
      back();
    } else {
      ask(false);
      requestAnimationFrame(() => window.scrollTo(0, 0));
    }
  }
  return (
    <>
      <h1>{p.name}</h1>
      <Badge state={x.status} />
      {deleting ? (
        <section>
          <h2>{t("Delete prescription?")}</h2>
          <p>{t("This removes the image and review history.")}</p>
          <div className="row wrap">
            <button type="button" className="danger" onClick={() => deletePrescription(false)}>
              {t(x.status === "Approved" ? "Delete and keep medicines" : "Delete")}
            </button>
            {x.status === "Approved" && c && (
              <button type="button" className="danger" onClick={() => deletePrescription(true)}>
                {t("Delete and stop linked reminders")}
              </button>
            )}
            <button type="button" onClick={() => setDeleting(false)}>
              {t("Cancel")}
            </button>
          </div>
        </section>
      ) : (
        <button type="button" className="danger" onClick={() => setDeleting(true)}>
          {t("Delete prescription")}
        </button>
      )}
      {x.status.startsWith("Waiting") && <p>{t("Medicines appear only after approval.")}</p>}
      <div className="reviewGrid">
        <div>
          {x.image && (
            <button type="button" onClick={() => expand(!zoom)}>
              <Ic n="zoom" />
              {zoom ? "1×" : "2×"}
            </button>
          )}
          <div className="original" style={{ maxWidth: "100%" }}>
            <div style={{ width: zoom ? "200%" : "100%" }}>
              <Picture x={x} />
            </div>
          </div>
          <p className="raw">{x.raw}</p>
        </div>
        <form onChange={resetPrompt} noValidate onSubmit={submitReview}>
          <h2>{t("Original")}</h2>
          {x.original.map((m) => (
            <p key={m.id}>
              {m.source || summary(m)}
              {can &&
                m.sources?.map((url, i) => (
                  <a
                    key={i}
                    className="block underline"
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Unverified source")} {i + 1}
                  </a>
                ))}
            </p>
          ))}
          {can ? (
            <>
              <h2>{t("Review details")}</h2>
              {!reject && (
                <>
                  {items.map((m, i) => (
                    <section key={m.id}>
                      {issue &&
                        issue.startsWith(
                          (m.name.trim() || t("Medicine name") + " " + (i + 1)) + " · ",
                        ) && <p className="warning">{issue}</p>}
                      <DrugFields
                        m={m}
                        set={(v) => set(items.map((a) => (a.id === v.id ? v : a)))}
                      />
                      <button
                        type="button"
                        className="danger"
                        onClick={() => set(items.filter((y) => y.id !== m.id))}
                      >
                        {t("Remove")}
                      </button>
                    </section>
                  ))}
                  <button type="button" onClick={() => set([...items, emptyReview(p.id)])}>
                    ＋ {t("Add medicine")}
                  </button>
                </>
              )}
              {!c && (
                <label>
                  {t("Reviewer name")}
                  <input
                    required
                    pattern=".*\S.*"
                    value={by}
                    onChange={(e) => sign(e.target.value)}
                  />
                </label>
              )}
              <label>
                {t(reject ? "Rejection reason" : "Correction reason")}
                <textarea
                  value={reason}
                  required={reject}
                  onChange={(e) => explain(e.target.value)}
                />
              </label>
              {issue && (
                <p role="alert" className="warning">
                  {issue}
                </p>
              )}
              {confirming && (
                <section role="status">
                  <b>{t("Approve and add to schedule?")}</b>
                  <p>{p.name}</p>
                  {items.map((m) => (
                    <p key={m.id}>{summary(m)}</p>
                  ))}
                </section>
              )}
              <div className="row wrap">
                {confirming ? (
                  <>
                    <button type="submit" className="primary" data-confirm>
                      {["Confirm approval", "मंज़ूरी की पुष्टि करें", "ஒப்புதலை உறுதிப்படுத்து"][lang]}
                    </button>
                    <button type="button" onClick={resetPrompt}>
                      {t("Cancel")}
                    </button>
                  </>
                ) : reject ? (
                  <button className="danger" disabled={!reason.trim()}>
                    {t("Confirm rejection")}
                  </button>
                ) : (
                  <>
                    <button type="submit" className="primary">
                      {t("Approve")}
                    </button>
                    <button type="button" onClick={() => action("Save")}>
                      {t("Save changes")}
                    </button>
                  </>
                )}
                {!confirming && (
                  <button
                    type="button"
                    onClick={() => {
                      resetPrompt();
                      toggle(!reject);
                    }}
                  >
                    {t(reject ? "Cancel" : "Reject")}
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <h2>{t("Details")}</h2>
              {x.items.map((m) => {
                const active = db.meds.find((y) => y.pid === m.pid && y.id === m.id) ?? forEditor(m);
                return (
                  <section key={m.id}>
                    <div className="row wrap">
                      {x.status === "Approved" && <Packet m={active} size={152} />}
                      <p style={{ flex: "1 1 145px" }}>{summary(active)}</p>
                    </div>
                    {x.status === "Approved" && <PhotoPicker m={active} />}
                  </section>
                );
              })}
            </>
          )}
        </form>
      </div>
      <h2>{t("Review history")}</h2>
      {x.events.map((e, i) => (
        <details key={i}>
          <summary>
            {t(e.status)} · {e.by} · {stamp(e.at)}
          </summary>
          <p>{e.reason}</p>
          {e.items.map((m) => (
            <p key={m.id}>{summary(m)}</p>
          ))}
        </details>
      ))}
      <button onClick={() => go("inbox")}>{t("Prescriptions")}</button>
    </>
  );
}
