import type { MedicineCandidate } from "../lookupTypes";
import { medicine, minute, date, type Drug } from "./model";

// Accept decimals and common written fractions. Never parse a strength as a count.
export function amount(input: string): number {
  const value = input
    .trim()
    .replace(/(\d)\s*½/g, "$1 1/2")
    .replace(/½|^half$/gi, "1/2")
    .replace(/¼/g, "1/4")
    .replace(/¾/g, "3/4");
  const f = value.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
  if (f && +f[3] > 0) return Number(f[1] || 0) + Number(f[2]) / Number(f[3]);
  return /^(?:\d+\.?\d*|\.\d+)$/.test(value) ? Number(value) : NaN;
}
export function displayAmount(input: string) {
  const n = amount(input);
  return n % 1 === 0.5 ? (n > 1 ? String(Math.floor(n)) : "") + "½" : input;
}
function count(text: string) {
  const value = text.trim().toLowerCase();
  if (/^(?:once|daily|od|qd|once (?:a day|daily))$/.test(value)) return 1;
  if (/^(twice|bd|bid)\b/.test(value)) return 2;
  if (/^(thrice|tid|tds|three times)\b/.test(value)) return 3;
  if (/^(qid|qds|four times)\b/.test(value)) return 4;
  return Number(value.match(/^(\d+)(?:\s*(?:x|times?|\/day|per day|daily).*)?$/)?.[1] || 0);
}
export function valid(m: Drug) {
  const n = amount(m.quantity);
  return n > 0 && Number.isFinite(n) && m.slots.length > 0;
}
function iso(raw: string) {
  const v = raw.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  const local = raw.match(/\b(\d{1,2})[-/](\d{1,2})[-/](\d{4})\b/);
  if (!v && !local) return "";
  const [y, m, d] = v ? v.slice(1) : local!.slice(1).reverse();
  const dt = new Date(Number(y), Number(m) - 1, Number(d));
  return dt.getFullYear() === +y && dt.getMonth() === +m - 1 && dt.getDate() === +d ? date(dt) : "";
}
function clock(raw: string) {
  const match = raw.match(/\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b|\b([01]?\d|2[0-3]):([0-5]\d)\b/i);
  if (!match) return "";
  if (match[4]) return match[4].padStart(2, "0") + ":" + match[5];
  if (+match[1] < 1 || +match[1] > 12) return "";
  return (
    String((+match[1] % 12) + (/pm/i.test(match[3]) ? 12 : 0)).padStart(2, "0") +
    ":" +
    (match[2] || "00")
  );
}
export function prefill(
  pid: string,
  x: MedicineCandidate,
  index: number,
  line: string,
  times: string[][],
) {
  const m = medicine(pid, x.medicine_name || "", x.strength || "", [], index % 5);
  const form = (
    x.form ||
    line.match(/^(tab(?:let)?|cap(?:sule)?|syrup)\b/i)?.[1] ||
    ""
  ).toLowerCase();
  m.form = (
    /^tab/.test(form)
      ? "tablet"
      : /^cap/.test(form)
        ? "capsule"
        : /^(syrup|liquid|solution|suspension)$/.test(form)
          ? "liquid"
          : ""
  ) as Drug["form"];
  m.source =
    x.raw_source_text ||
    [
      x.medicine_name,
      x.strength,
      x.form,
      x.dosage,
      x.frequency,
      x.interval,
      x.timing,
      x.start_date,
      x.start_time,
      x.duration,
      x.food_instruction,
      x.instructions,
    ]
      .filter(Boolean)
      .join(" · ") ||
    line;
  const raw = [x.dosage, x.frequency, x.timing, x.instructions, line].filter(Boolean).join(" ");
  const duration = (x.duration || line).match(/\b(\d+)\s*(days?|weeks?|d|wks?)\b/i);
  m.days = duration ? String(+duration[1] * (/^w/i.test(duration[2]) ? 7 : 1)) : "";
  const food = x.food_instruction || line;
  m.food = (
    /\bbefore\b/i.test(food)
      ? "before"
      : /\bafter\b/i.test(food)
        ? "after"
        : /\b(?:anytime|without regard to food|no food restriction)\b/i.test(food)
          ? "none"
          : ""
  ) as Drug["food"];
  m.instructions = [
    !m.food ? x.food_instruction : "",
    x.instructions || line.match(/\binstructions?:\s*([^;]+)/i)?.[1],
  ]
    .filter(Boolean)
    .join(" · ");
  const start = line.match(/\bstart(?:ing)?\b[^;\n]*/i)?.[0] || "";
  m.start = iso(x.start_date || start) || (x.start_date ? "" : m.start);
  m.startTime = clock(x.start_time || start);
  m.interval = x.interval || raw.match(/\b(?:every\s+\d+\s*(?:hours?|hrs?|h)|q\d+h)\b/i)?.[0] || "";
  const freq =
    x.frequency ||
    raw.match(
      /\b(?:(?:once|twice|thrice|\d+\s*times?)\s+(?:daily|a day)|bid|bd|tds|tid|qid|daily)\b/i,
    )?.[0] ||
    "";
  const q = raw.match(
    /(?:^|[\s;,:])(\d+\s*½|½|¼|¾|half|\d+\s*\/\s*\d+|\d*\.?\d+)\s*(?:tablets?|tabs?|capsules?|caps?|ml)\b/i,
  );
  const qty = q?.[1] || x.dosage || "";
  m.quantity = Number.isFinite(amount(qty)) ? String(amount(qty)) : "";
  // Numeric three-position notation maps to breakfast/lunch/dinner. Only
  // uniform per-dose quantities can share one medicine record.
  const notation = raw.match(
    /(?:^|[\s;,])((?:0|1\/2|½|0\.5|[1-9])(?:\s*[-–]\s*(?:0|1\/2|½|0\.5|[1-9])){2,3})(?=$|[\s;,])/,
  );
  if (notation) {
    const ns = notation[1].split(/\s*[-–]\s*/).map(amount);
    const slots = ns.length === 3 ? [0, 1, 3] : [0, 1, 2, 3];
    m.slots = slots.filter((_, i) => ns[i] > 0);
    const doses = new Set(ns.filter((n) => n > 0));
    m.quantity = doses.size === 1 ? String([...doses][0]) : "";
  } else {
    const timing = x.timing || raw;
    const labels = [
      /\b(breakfast|morning)\b/i,
      /\b(lunch|afternoon|noon)\b/i,
      /\b(snacks?|evening)\b/i,
      /\b(dinner|night|bedtime)\b/i,
    ];
    m.slots = labels.flatMap((re, i) => (re.test(timing) ? [i] : []));
    if (!m.slots.length) {
      const stamps: string[] =
        (x.timing || line.replace(start, "")).match(
          /\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b|\b\d{1,2}:\d{2}\b/gi,
        ) || [];
      if (!stamps.length && count(freq) === 1 && m.startTime) stamps.push(m.startTime);
      const ids = stamps.map((s) =>
        times.findIndex(
          ([a, b]) => clock(s) && minute(a) <= minute(clock(s)) && minute(clock(s)) < minute(b),
        ),
      );
      if (ids.every((i) => i >= 0)) m.slots = [...new Set(ids)].sort();
    }
  }
  // An exact hourly cadence can suggest slots only when every time lands
  // in a configured window. Never round an unmatched time into a nearby meal.
  const hours = Number(m.interval.match(/^(?:every\s*|q)?(\d+)\s*(?:hours?|hrs?|h)$/i)?.[1]);
  const daily = hours >= 6 && 24 % hours === 0 ? 24 / hours : 0;
  if (!m.slots.length && m.startTime && daily) {
    const slots = Array.from({ length: daily }, (_, i) => {
      const at = (minute(m.startTime) + 60 * hours * i) % 1440;
      return times.findIndex(([a, b]) => at >= minute(a) && at < minute(b));
    });
    if (!slots.includes(-1) && new Set(slots).size === daily) m.slots = slots.sort();
  }

  return m;
}
