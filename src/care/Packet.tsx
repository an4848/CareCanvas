import { changedPhoto, identityOf } from "./PhotoPicker";
import { useEffect, useState } from "react";
import { photo } from "./api";
import { Ic } from "../art";
import { type Drug } from "./model";
import { useCare } from "./common";
import type { ImageCandidate } from "../lookupTypes";
const broken = new Map<string, number>();
type Search = { images: ImageCandidate[]; reason: string };
const requests = new Map<string, { until: number; task: Promise<Search> }>();
function load(key: string) {
  const old = requests.get(key);
  if (old && old.until > Date.now()) return old.task;
  if (requests.size >= 300) requests.delete(requests.keys().next().value!);
  const task = fetch("/api/medicines/images", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: key,
    signal: AbortSignal.timeout(55000),
  })
    .then(async (r) => {
      if (!r.ok) throw Error();
      const result = await r.json();
      if (result.medicineId !== JSON.parse(key).medicineId || !Array.isArray(result.images))
        throw Error();
      const images = result.images.filter(
        (i: ImageCandidate) =>
          i.status === "unverified_candidate" && i.image_url.startsWith("https://"),
      ) as ImageCandidate[];
      return {
        images,
        reason:
          result.reason === "check_identity"
            ? "Check strength units and form"
            : result.reason === "provider_error"
              ? "Search unavailable"
              : "Check spelling, strength and form",
      };
    })
    .catch(() => ({ images: [] as ImageCandidate[], reason: "Search unavailable" }));
  const entry = { until: Date.now() + 86400000, task };
  requests.set(key, entry);
  task.then(({ images }) => {
    if (!images.length) entry.until = Date.now() + 60000;
  });
  return task;
}
export function Packet({
  m,
  size = 120,
  stage = false,
  onReady,
}: {
  m: Drug;
  size?: number;
  stage?: boolean;
  onReady?: () => void;
}) {
  const { db, t, r } = useCare();
  const rx = db.rx.find(
    (x) => x.status === "Approved" && x.pid === m.pid && x.items.some((a) => a.id === m.id),
  );
  const key = rx
    ? JSON.stringify({
        status: rx.status,
        rxId: rx.id,
        medicineId: m.id,
        name: m.name.trim(),
        strength: m.dose.trim(),
        form: m.form === "liquid" && /\bsyrup\b/i.test(m.source) ? "syrup" : m.form,
      })
    : "";
  const [attempt, retry] = useState(0);
  const [custom, show] = useState<{ key: string; url: string }>();
  const canAttach = !!key && (r.page === "review" || r.page === "manage") && r.role !== "patient";
  const photoKey = "packet/" + m.id;
  const identity = identityOf(m);
  useEffect(() => {
    function update(e: Event) {
      if ((e as CustomEvent).detail === m.id) retry((x) => x + 1);
    }
    function sync(e: StorageEvent) {
      if (e.key === "packet-change") retry((x) => x + 1);
    }
    window.addEventListener("packet-change", update);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("packet-change", update);
      window.removeEventListener("storage", sync);
    };
  }, [m.id]);
  async function attach(file: File) {
    if (!canAttach || !file) return;
    try {
      if (file.size > 8388608 || !["image/png", "image/jpeg"].includes(file.type)) throw Error();
      const decoded = await createImageBitmap(file);
      decoded.close();
      await photo(photoKey, new File([file], identity, { type: file.type }));
      changedPhoto(m.id);
    } catch {
      alert(t("Choose image") + " · PNG / JPG ≤ 8 MB");
    }
  }
  const upload = canAttach ? (
    <label className="pick text-sm" style={{ width: "100%", padding: "6px" }}>
      {t("Packet photo")}
      <input
        type="file"
        accept="image/png,image/jpeg"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void attach(file);
          e.target.value = "";
        }}
      />
    </label>
  ) : null;
  const [state, set] = useState<{
    key: string;
    images: ImageCandidate[];
    index: number;
    reason: string;
  }>();
  useEffect(() => {
    let active = true;
    let url = "";
    show(undefined);
    if (key)
      void (async () => {
        const saved = await photo(photoKey).catch(() => undefined);
        if (!active) return;
        if (saved && saved.name === identity) {
          if (saved.type === "text/uri-list") {
            const link = await saved.text();
            if (active && link.startsWith("https://")) {
              show({ key, url: link });
              return;
            }
          } else {
            url = URL.createObjectURL(saved);
            show({ key, url });
            return;
          }
        }
        const { images, reason } = await load(key);
        if (active)
          set({
            key,
            images: images.filter((i) => (broken.get(i.image_url) || 0) < Date.now()),
            index: 0,
            reason: images.length ? "Image blocked" : reason,
          });
      })();
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [key, attempt]);
  const saved = custom?.key === key ? custom.url : "";
  const image = state?.key === key ? state.images[state.index] : undefined;
  const loading = !!key && !saved && state?.key !== key;
  const src = saved || image?.image_url;
  const [loaded, mark] = useState("");
  useEffect(() => {
    if (!loading && (!src || loaded === src)) onReady?.();
  }, [loading, src, loaded, onReady]);
  useEffect(() => {
    if (!src || loaded === src) return;
    const timeout = setTimeout(() => failed(), 6000);
    return () => clearTimeout(timeout);
  }, [src, loaded]);
  function failed() {
    if (saved) {
      show(undefined);
      set({ key, images: [], index: 0, reason: "Image blocked" });
    } else if (image && state) {
      broken.set(image.image_url, Date.now() + 300000);
      set({ ...state, index: state.index + 1 });
    }
  }
  const visual = src ? (
    <img
      key={src}
      src={src}
      alt={m.name + " " + m.dose}
      referrerPolicy="no-referrer"
      onLoad={() => mark(src)}
      onError={failed}
      style={{ width: "100%", height: "100%", objectFit: "contain" }}
    />
  ) : loading ? (
    <span role="status" className="skeleton grid place-items-center w-full h-full text-sm">
      {t("Finding image…")}
    </span>
  ) : (
    <span className="grid justify-items-center gap-2 text-center p-2">
      <Ic n="image" s={stage ? 48 : 32} />
      {stage && (
        <>
          <b className="text-2xl">{m.name}</b>
          <span>{m.dose}</span>
        </>
      )}
    </span>
  );
  if (stage) return <div className="packetStage anim-up">{visual}</div>;
  return (
    <span className="packetTile" style={{ width: size }}>
      <span className="packetImage">{visual}</span>
      {saved ? (
        <>
          {t("Packet photo")}
          {canAttach && (
            <button
              type="button"
              onClick={async () => {
                await photo(photoKey, undefined, true);
                changedPhoto(m.id);
              }}
            >
              {t("Use automatic photo")}
            </button>
          )}
        </>
      ) : (
        <>
          <span className="text-sm leading-tight">
            {!loading &&
              t(
                image
                  ? "Reference only"
                  : r.role === "patient"
                    ? "Photo needs review"
                    : state?.reason || "Photo needs review",
              )}
          </span>
          {!loading && !image && canAttach && state && (
            <button
              type="button"
              onClick={() => {
                requests.delete(key);
                for (const item of state.images) broken.delete(item.image_url);
                set(undefined);
                retry(attempt + 1);
              }}
            >
              {t("Retry")}
            </button>
          )}
          {image && r.page === "review" && r.role !== "patient" && image.source_url && (
            <a
              href={image.source_url}
              target="_blank"
              rel="noreferrer"
              className="underline text-sm"
            >
              {t("Unverified source")}
            </a>
          )}
        </>
      )}
      {upload}
    </span>
  );
}
