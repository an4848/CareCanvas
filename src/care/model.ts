import { MEDS, type Med } from "../data";
export const periods = ["Breakfast", "Lunch", "Snack", "Dinner"];
export const defaults = [
  ["07:00", "09:00"],
  ["11:00", "13:00"],
  ["15:00", "17:00"],
  ["19:00", "21:00"],
];
export const uid = () => crypto.randomUUID();
export const date = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const minute = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
export const nowMin = (d: Date) => d.getHours() * 60 + d.getMinutes();
export type Profile = {
  id: string;
  name: string;
  age: string;
  phone: string;
  allergies: string;
  notes: string;
  relation: string;
  primary: string;
  hospital: string;
  links: string[];
  times: string[][];
  grace: number;
};
export function profile(
  name = "",
  age = "",
  phone = "",
  allergies = "",
  links: string[] = [],
): Profile {
  return {
    id: uid(),
    name,
    age,
    phone,
    allergies,
    notes: "",
    relation: "",
    primary: links[0] || "",
    hospital: "",
    links,
    times: defaults,
    grace: 30,
  };
}
export function medicine(pid: string, name = "", dose = "", slots: number[] = [], style = 0) {
  return {
    id: uid(),
    pid,
    name,
    dose,
    slots,
    style,
    quantity: "1",
    frequency: "",
    interval: "",
    startTime: "",
    form: "tablet" as Med["form"],
    food: "none" as Med["food"],
    instructions: "",
    days: "30",
    start: date(),
    active: true,
    source: "",
    sources: [] as string[],
  };
}
export type Drug = ReturnType<typeof medicine>;
export const art = (m: Drug): Med => ({
  ...MEDS[m.style],
  id: m.id,
  form: m.form,
  food: m.food,
  n: m.form === "liquid" ? 1 : Number(m.quantity),
});
export const lastDay = (m: Drug) => {
  const d = new Date(m.start + "T12:00");
  d.setDate(d.getDate() + Number(m.days) - 1);
  return date(d);
};
// Pending prescriptions may lack any clinical field. Keep empty strings
// and checkbox arrays confined to the React editing boundary.
const reviewKeys = ['name','dose','quantity','frequency','interval','startTime','form',
  'food','instructions','days','start','slots','style'] as const;
type ReviewKey = typeof reviewKeys[number];
export type ReviewItem = Omit<Drug,ReviewKey> & {[K in ReviewKey]: Drug[K] | null};
export function asDraft(m: Drug): ReviewItem {
  const out: ReviewItem = {...m};
  for (const k of reviewKeys) {
    const v = m[k];
    if (v == null || (typeof v === 'string' && !v.trim()) ||
        (Array.isArray(v) && !v.length) || (k === 'style' && v === -1)) Object.assign(out,{[k]:null});
  }
  return out;
}
export function forEditor(m: ReviewItem): Drug {
  const out = {...m};
  for (const k of reviewKeys) {
    if (out[k] == null) Object.assign(out,{[k]:k === 'slots' ? [] : k === 'style' ? -1 : ''});
  }
  return out as Drug;
}
export function emptyReview(pid: string): Drug {
  const row: ReviewItem = medicine(pid);
  for (const key of reviewKeys) Object.assign(row,{[key]:null});
  return forEditor(row);
}
export type Event = { status: string; at: number; by: string; reason: string; items: ReviewItem[] };
export type Rx = {
  id: string;
  pid: string;
  image: string;
  raw: string;
  original: ReviewItem[];
  items: ReviewItem[];
  events: Event[];
  status: string;
  at: number;
};
export function review(
  r: Rx,
  status: string,
  by: string,
  items: ReviewItem[],
  reason = "",
  at = Date.now(),
): Rx {
  return { ...r, status, items, events: [...r.events, { status, at, by, reason, items }] };
}
export function prescription(
  pid: string,
  image: string,
  raw: string,
  items: ReviewItem[],
  by: string,
  at = Date.now(),
): Rx {
  return review(
    review(
      { id: uid(), pid, image, raw, original: items, items, events: [], status: "", at },
      "Uploaded",
      by,
      items,
      "",
      at,
    ),
    "Waiting for human approval",
    by,
    items,
    "",
    at,
  );
}
export type Log = {
  id: string;
  pid: string;
  mid: string;
  name: string;
  day: string;
  slot: number;
  time: string;
  at: number;
  status: string;
};
export type Notice = Log & { recipient: string };
export function seed() {
  const a = profile("Maya Rao", "36", "0000000001"),
    b = profile("Kiran Das", "41", "0000000002");
  const p = profile("Meera Rao", "68", "0000000003", "Penicillin", [a.id, b.id]),
    q = profile("Arun Das", "72", "0000000004", "Latex", [a.id]),
    z = profile("Leela Iyer", "65", "0000000005", "Peanuts", [b.id]);
  const meds: Drug[] = [p, q, z].flatMap((x) =>
    ["Calcium", "Vitamin B12", "Vitamin C", "Vitamin D3", "Magnesium"].map((n, i) => ({
      ...medicine(
        x.id,
        n,
        ["500 mg", "500 mcg", "250 mg", "400 IU", "100 mg"][i],
        [[0], [0], [1], [2], [3]][i],
        i,
      ),
      food: i === 0 ? ("after" as const) : ("none" as const),
      form: i === 1 ? ("capsule" as const) : ("tablet" as const),
    })),
  );
  const at = Date.now() - 86400000;
  const sample = (m: Drug) => prescription(m.pid, "", "", [m], "Demo", at);
  const rx = [
    sample(medicine(p.id, "Zinc", "10 mg", [1], 2)),
    review(sample(meds[0]), "Approved", "Demo", [meds[0]], "", at),
  ];
  const logs: Log[] = [];
  const db = {
    periodVersion: 2,
    patients: [p, q, z],
    carers: [a, b],
    meds,
    logs,
    rx,
    notices: [] as Notice[],
    celebrated: [] as string[],
    prefs: {
      theme: "Light",
      lang: 0,
      voice: 0,
      enabled: true,
      speed: 1,
      patientAlerts: true,
      careAlerts: true,
    },
  };
  const d = new Date();
  if (nowMin(d) >= 435) logs.push(log(p, meds[0], 0, new Date(date() + "T07:15"), "Taken on time"));
  logs.push(
    log(p, meds[4], 3, new Date(date(new Date(at)) + "T21:35"), "Missed"),
    log(p, meds[0], 0, new Date(date(new Date(at)) + "T08:00"), "Taken on time"),
  );
  return db;
}
export type DB = ReturnType<typeof seed>;
export function log(p: Profile, m: Drug, slot: number, d: Date, status: string): Log {
  return {
    id: uid(),
    pid: p.id,
    mid: m.id,
    name: m.name,
    day: date(d),
    slot,
    time: p.times[slot].join(" – "),
    at: +d,
    status,
  };
}
export function scheduled(db: DB, p: Profile, d: Date, s?: number) {
  return db.meds.filter(
    (m) =>
      m.active &&
      m.pid === p.id &&
      m.start <= date(d) &&
      (s === undefined || !m.startTime || m.start !== date(d) || m.startTime < p.times[s][1]) &&
      lastDay(m) >= date(d) &&
      (s === undefined || m.slots.includes(s)),
  );
}
export function status(db: DB, p: Profile, m: Drug, s: number, d: Date) {
  const last = [...db.logs]
    .reverse()
    .find((l) => l.day === date(d) && l.mid === m.id && l.slot === s);
  if (last?.status.startsWith("Taken")) return last.status;
  const [a, b] = p.times[s].map(minute),
    t = nowMin(d);
  const first = m.start === date(d) && m.startTime ? Math.max(a, minute(m.startTime)) : a;
  return t < first ? "Upcoming" : t < b ? "Due now" : t < b + p.grace ? "Grace period" : "Missed";
}
export function doses(db: DB, p: Profile, d: Date) {
  return periods.flatMap((_, s) =>
    scheduled(db, p, d, s).map((m) => ({ m, s, state: status(db, p, m, s, d) })),
  );
}
export function notify(db: DB, d: Date) {
  for (const p of db.patients)
    for (const { m, s, state } of doses(db, p, d)) {
      if (state !== "Missed") continue;
      const same = (l: Log) => l.mid === m.id && l.day === date(d) && l.slot === s;
      const entry = log(p, m, s, d, state);
      if (!db.logs.some((l) => same(l) && l.status === "Missed")) db.logs.push(entry);
      for (const recipient of [
        ...(db.prefs.patientAlerts ? [p.id] : []),
        ...(db.prefs.careAlerts ? p.links : []),
      ])
        if (!db.notices.some((n) => same(n) && n.recipient === recipient))
          db.notices.push({ ...entry, id: uid(), recipient });
    }
}
export const key = "carecanvas-local-1";
export function read(): DB {
  const v = localStorage.getItem(key);
  if (!v) return seed();
  const db: DB = JSON.parse(v);
  if (!db.periodVersion) {
    const legacy = [
      ["07:00", "09:00"],
      ["12:00", "14:00"],
      ["17:00", "18:30"],
      ["19:00", "21:00"],
    ];
    for (const p of db.patients)
      if (JSON.stringify(p.times) === JSON.stringify(legacy)) p.times = structuredClone(defaults);
    db.periodVersion = 2;
  }
  return db;
}
export function remove(db: DB, id: string) {
  db.patients = db.patients.filter((p) => p.id !== id);
  db.carers = db.carers.filter((p) => p.id !== id);
  for (const p of db.patients) {
    p.links = p.links.filter((i) => i !== id);
    if (p.primary === id) p.primary = p.links[0] || "";
  }
  db.rx = db.rx.filter((x) => x.pid !== id);
  db.logs = db.logs.filter((x) => x.pid !== id);
  db.meds = db.meds.filter((x) => x.pid !== id);
  db.notices = db.notices.filter((x) => x.pid !== id && x.recipient !== id);
}
