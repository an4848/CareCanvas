import { prefill } from "./prefill";
import type { LookupResult } from "../lookupTypes";
export type Draft = { prescription_id: string; ocr_model: string; raw_text: string };
export async function scan(file: File, signal: AbortSignal): Promise<Draft> {
  const body = new FormData();
  body.append("file", file);
  body.append("fictional_demo", "true");
  const res = await fetch("/gemini-ocr", { method: "POST", body, signal });
  if (!res.ok) throw Error();
  const x = await res.json();
  if (!x.raw_text?.trim() || !x.prescription_id || !x.ocr_model) throw Error();
  return x;
}
export async function extract(
  pid: string,
  draft: Draft,
  text: string,
  signal: AbortSignal,
  times: string[][],
) {
  const extracted_text = text
    .split("\n")
    .filter((x) => x.trim())
    .map((raw_text, i) => ({
      block_id: "B" + String(i + 1).padStart(3, "0"),
      raw_text,
      confidence: null,
    }));
  const body = {
    prescription_id: draft.prescription_id,
    ocr_model: draft.ocr_model,
    status: "completed",
    extracted_text,
    defer_images: true,
  };
  const res = await fetch("/api/medicines/lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw Error();
  const out: LookupResult = await res.json();
  if (out.status !== "pending_human_review" || !out.medicines?.length) throw Error();
  return out.medicines.map((x, i) => {
    // Only use a uniquely identified line for supplemental hints.
    const matches = text
      .split("\n")
      .filter(
        (line) => x.medicine_name && line.toLowerCase().includes(x.medicine_name.toLowerCase()),
      );
    const line =
      x.raw_source_text ||
      (matches.length === 1 &&
      out.medicines.filter(
        (other) =>
          other.medicine_name &&
          matches[0].toLowerCase().includes(other.medicine_name.toLowerCase()),
      ).length === 1
        ? matches[0]
        : "");
    return prefill(pid, x, i, line, times);
  });
}
// Keep original files outside localStorage, including full resolution for review.
export function photo(id: string, file?: File, remove = false): Promise<File> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("carecanvas-images", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("rx");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("rx", file || remove ? "readwrite" : "readonly"),
        store = tx.objectStore("rx");
      const action = remove ? store.delete(id) : file ? store.put(file, id) : store.get(id);
      tx.oncomplete = () => {
        resolve(action.result as File);
        db.close();
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}
