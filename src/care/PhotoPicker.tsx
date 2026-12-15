import { useState, useEffect, useRef } from "react";
import type { Drug } from "./model";
import { useCare } from "./common";
import { photo } from "./api";

type Choice = { title: string; source: string; urls: string[] };
export const identityOf = (m: Drug) =>
  JSON.stringify([m.name.trim().toLowerCase(), m.dose.trim().toLowerCase(), m.form]);
export function changedPhoto(id: string) {
  window.dispatchEvent(new CustomEvent("packet-change", { detail: id }));
  try {
    localStorage.setItem("packet-change", JSON.stringify([id, Date.now()]));
  } catch {}
}
function Option({ item, choose }: { item: Choice; choose: (url: string) => void }) {
  const { t } = useCare();
  const [i, step] = useState(0),
    [ready, enable] = useState(false);
  const url = item.urls[i];
  return (
    <div style={{ borderTop: "1px solid var(--line)", paddingBlock: 12 }}>
      {url ? (
        <img
          src={url}
          alt={item.title}
          referrerPolicy="no-referrer"
          style={{
            width: "100%",
            height: 148,
            objectFit: "contain",
            borderRadius: 14,
            background: "white",
          }}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth > 20) enable(true);
            else step(i + 1);
          }}
          onError={() => {
            enable(false);
            step(i + 1);
          }}
        />
      ) : (
        <p>{t("Image blocked")}</p>
      )}
      <a className="underline block my-2" target="_blank" rel="noreferrer" href={item.source}>
        {item.title}
      </a>
      {url && (
        <button type="button" disabled={!ready} onClick={() => choose(url)}>
          {t("Choose image")}
        </button>
      )}
    </div>
  );
}
export function PhotoPicker({ m }: { m: Drug }) {
  const { db, r, c, t } = useCare();
  const rx = db.rx.find(
    (x) => x.pid === m.pid && x.status === "Approved" && x.items.some((y) => y.id === m.id),
  );
  const [term, edit] = useState(m.name),
    [busy, wait] = useState(false),
    [choices, set] = useState<Choice[]>([]),
    [msg, note] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  if (
    !rx ||
    !(
      r.role === "pharmacist" ||
      (c && db.patients.find((p) => p.id === m.pid)?.links.includes(c.id))
    )
  )
    return null;
  const rxId = rx.id;
  async function search() {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    const timer = setTimeout(() => abort.abort(), 56000);
    wait(true);
    set([]);
    note("");
    try {
      const response = await fetch("/api/medicines/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          status: "Approved",
          rxId,
          medicineId: m.id,
          name: m.name,
          reviewChoices: true,
          query: term.trim(),
          refresh: !!msg,
        }),
      });
      const result = await response.json();
      if (!response.ok || result.medicineId !== m.id || !Array.isArray(result.choices))
        throw Error();
      set(result.choices);
      if (!result.choices.length)
        note(
          result.reason === "provider_error"
            ? "Search unavailable"
            : "No photos. Try the brand name or upload a packet photo.",
        );
    } catch {
      note("Search unavailable");
    } finally {
      clearTimeout(timer);
      wait(false);
    }
  }
  async function choose(url: string) {
    wait(true);
    try {
      let file: File;
      try {
        const res = await fetch(url, {
          referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(6000),
        });
        if (!res.ok) throw Error();
        const blob = await res.blob();
        if (blob.size > 8388608 || !/^image\/(png|jpeg|webp|avif)$/i.test(blob.type)) throw Error();
        const bitmap = await createImageBitmap(blob);
        bitmap.close();
        file = new File([blob], identityOf(m), { type: blob.type });
      } catch {
        if (!url.startsWith("https://")) throw Error();
        // Some sites permit image display but disallow reading image bytes.
        file = new File([url], identityOf(m), { type: "text/uri-list" });
      }
      await photo("packet/" + m.id, file);
      changedPhoto(m.id);
      set([]);
      note("Photo saved");
    } catch {
      note("Image blocked");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="my-3">
      <label>
        {t("Medicine name")}
        <input
          value={term}
          maxLength={100}
          onChange={(e) => edit(e.target.value)}
          disabled={busy}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void search();
            }
          }}
        />
      </label>
      <button type="button" disabled={busy || term.trim().length < 2} onClick={search}>
        {t(busy ? "Finding image…" : "Find packet photos")}
      </button>
      {msg && <p role="status">{t(msg)}</p>}
      {choices.length > 0 && (
        <fieldset disabled={busy}>
          <p className="warning">
            {t("Match the packet, strength and form. Selecting a photo saves it immediately.")}
          </p>
          {choices.map((item, i) => (
            <Option key={i} item={item} choose={choose} />
          ))}
        </fieldset>
      )}
    </div>
  );
}
