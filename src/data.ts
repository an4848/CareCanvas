import { playNarration, stopNarration } from './care/audio';
import { createContext, useContext } from "react";
import type { LookupResult } from "./lookupTypes";
export type Lang = "en" | "hi" | "mr" | "ta";
export type Slot = "morning" | "afternoon" | "clock" | "night";
export const SLOTS: Slot[] = ["morning", "afternoon", "clock", "night"];
export const sceneOf = (s: Slot) => (s === "clock" ? "afternoon" : s) as "morning" | "afternoon" | "night";
export type Med = { id: string; sym: string; color: string; form: "tablet" | "capsule" | "liquid"; n: number; food: "before" | "after" | "none" };
export const MEDS: Med[] = [
  { id: "a", sym: "flower", color: "#F2C230", form: "tablet", n: 2, food: "after" },
  { id: "b", sym: "leaf", color: "#3FA568", form: "capsule", n: 1, food: "before" },
  { id: "c", sym: "butterfly", color: "#4A90D9", form: "liquid", n: 2, food: "after" },
  { id: "d", sym: "star", color: "#8B6FD6", form: "tablet", n: 1, food: "none" },
  { id: "e", sym: "circle", color: "#F08A24", form: "capsule", n: 2, food: "none" },
];
export const SCHED: Record<Slot, string[]> = { morning: ["a", "b"], afternoon: [], clock: ["c"], night: ["a", "d"] };
export const med = (id: string) => MEDS.find((m) => m.id === id)!;

export interface AppCtx {
  lookupResult: LookupResult | null; setLookupResult: (r: LookupResult | null) => void;
  lang: Lang; setLang: (l: Lang) => void;
  go: (s: string, v?: string, slot?: Slot) => void;
  v: string; time: Slot; slot: Slot; medId: string;
  taken: Record<string, boolean>; take: (k: string) => void;
  approved: boolean; setApproved: (b: boolean) => void; reduced: boolean;
}
export const Ctx = createContext<AppCtx>(null as unknown as AppCtx);
export const useApp = () => useContext(Ctx);

export function doseState(slot: Slot, id: string, taken: Record<string, boolean>, now: Slot) {
  if (taken[`${id}-${slot}`]) return "taken";
  return SLOTS.indexOf(slot) < SLOTS.indexOf(now) ? "missed" : "upcoming";
}
export function nextDose(taken: Record<string, boolean>, now: Slot) {
  for (const s of SLOTS.slice(SLOTS.indexOf(now)))
    for (const id of SCHED[s]) if (!taken[`${id}-${s}`]) return { slot: s, id };
  return null;
}

const BCP = { en: "en-IN", hi: "hi-IN", mr: "mr-IN", ta: "ta-IN" };
export function say(text: string, lang: Lang, onEnd?: () => void, onFail?: () => void) {
  stopNarration();
  if (lang !== 'mr' && Object.values(TXT[lang]).includes(text)) {
    void playNarration({kind:'prompt',language:lang,text},1,()=>true,()=>localSay(text,lang,onEnd,onFail),onEnd);
    return;
  }
  localSay(text,lang,onEnd,onFail);
}
function localSay(text:string,lang:Lang,onEnd?:()=>void,onFail?:()=>void) {
  try {
    const s = window.speechSynthesis;
    if (!s) { onFail?.(); return; }
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = BCP[lang];
    u.onend = () => onEnd?.();
    u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") onFail?.(); };
    s.speak(u);
  } catch { onFail?.(); }
}
export const hush = () => { stopNarration(); try { window.speechSynthesis?.cancel(); } catch { /* noop */ } };

export const TXT: Record<Lang, Record<string, string>> = {
  en: {
    hello: "Hello! I am your medicine friend. Tap the big tick to choose English.",
    welcome: "Welcome. Choose who you are. The person holding medicine is the patient.",
    patient: "Patient. Get your medicines explained with pictures and voice.",
    caregiver: "Family or caregiver. Help someone you care for.",
    pharmacist: "Pharmacist. Check and approve prescriptions.",
    scan: "Hold the prescription flat inside the corners. Keep it bright and still. Then press the big round button.",
    next: "Your next medicine is ready. Look at the symbol on the packet, then tap the guide.",
    cabinet: "These are your medicines. Match the symbol with the sticker on the packet.",
    journey: "Your plant grows each time you record a dose. You are doing well.",
    help: "Help is coming. A health worker will be told.",
    wait: "Your pharmacist is checking your prescription. Please wait.",
    s1: "This is your medicine. Look for this symbol on the packet.",
    tm: "It is morning.", ta: "It is afternoon.", tn: "It is night.", tc: "Take this at half past four in the afternoon.",
    fb: "Take the medicine before your meal.", fa: "Eat your meal first, then take the medicine.", fn: "You can take this with or without food.",
    s4: "Take exactly this much, as shown.", s5: "Take it with water.",
    s6: "When you have taken it, tap the green tick. If not, tap the cross.",
    s7: "Well done. Your dose is recorded.", missed: "This dose was missed. Do not take extra. Tap for help from a health worker.",
  },
  hi: {
    hello: "नमस्ते! मैं आपकी दवा की साथी हूँ। हिंदी चुनने के लिए बड़े निशान को दबाइए।",
    welcome: "स्वागत है। बताइए आप कौन हैं। दवा पकड़े हुए व्यक्ति मरीज़ हैं।",
    patient: "मरीज़। तस्वीरों और आवाज़ से अपनी दवाएँ समझिए।",
    caregiver: "परिवार या देखभाल करने वाले। अपने प्रियजन की मदद कीजिए।",
    pharmacist: "फ़ार्मासिस्ट। पर्चियों की जाँच और मंज़ूरी।",
    scan: "पर्ची को सपाट रखकर कोनों के अंदर लाइए। रोशनी में और स्थिर रखिए। फिर बड़ा गोल बटन दबाइए।",
    next: "आपकी अगली दवा तैयार है। पैकेट पर निशान देखिए, फिर गाइड दबाइए।",
    cabinet: "ये आपकी दवाएँ हैं। पैकेट के स्टिकर से निशान मिलाइए।",
    journey: "हर खुराक दर्ज करने पर आपका पौधा बढ़ता है। आप बहुत अच्छा कर रहे हैं।",
    help: "मदद आ रही है। स्वास्थ्यकर्मी को बताया जा रहा है।",
    wait: "आपके फ़ार्मासिस्ट पर्ची की जाँच कर रहे हैं। कृपया प्रतीक्षा कीजिए।",
    s1: "यह आपकी दवा है। पैकेट पर यह निशान देखिए।",
    tm: "यह सुबह का समय है।", ta: "यह दोपहर का समय है।", tn: "यह रात का समय है।", tc: "इसे दोपहर साढ़े चार बजे लीजिए।",
    fb: "खाने से पहले दवा लीजिए।", fa: "पहले खाना खाइए, फिर दवा लीजिए।", fn: "इसे खाने के साथ या बिना खाने के ले सकते हैं।",
    s4: "तस्वीर में जितनी दिखाई है, उतनी ही दवा लीजिए।", s5: "दवा को पानी के साथ लीजिए।",
    s6: "दवा लेने के बाद हरा निशान दबाइए। न ली हो तो क्रॉस दबाइए।",
    s7: "शाबाश। आपकी खुराक दर्ज हो गई।", missed: "यह खुराक छूट गई। अतिरिक्त दवा न लें। स्वास्थ्यकर्मी की मदद के लिए दबाइए।",
  },
  mr: {
    hello: "नमस्कार! मी तुमची औषधाची सोबती आहे. मराठी निवडण्यासाठी मोठी खूण दाबा.",
    welcome: "स्वागत आहे. तुम्ही कोण आहात ते निवडा. औषध धरलेली व्यक्ती म्हणजे रुग्ण.",
    patient: "रुग्ण. चित्रे आणि आवाजातून तुमची औषधे समजून घ्या.",
    caregiver: "कुटुंबीय किंवा काळजीवाहक. तुमच्या प्रिय व्यक्तीला मदत करा.",
    pharmacist: "औषधविक्रेते. प्रिस्क्रिप्शन तपासा आणि मंजूर करा.",
    scan: "प्रिस्क्रिप्शन सपाट धरा आणि कोपऱ्यांच्या आत आणा. उजेडात आणि स्थिर ठेवा. मग मोठे गोल बटण दाबा.",
    next: "तुमचे पुढचे औषध तयार आहे. पाकिटावरील खूण पाहा, मग मार्गदर्शक दाबा.",
    cabinet: "ही तुमची औषधे आहेत. पाकिटावरील स्टिकरशी खूण जुळवा.",
    journey: "प्रत्येक मात्रा नोंदवल्यावर तुमचे रोप वाढते. तुम्ही छान करत आहात.",
    help: "मदत येत आहे. आरोग्य कर्मचाऱ्याला कळवले जात आहे.",
    wait: "तुमचे औषधविक्रेते प्रिस्क्रिप्शन तपासत आहेत. कृपया थांबा.",
    s1: "हे तुमचे औषध आहे. पाकिटावर ही खूण पाहा.",
    tm: "ही सकाळची वेळ आहे.", ta: "ही दुपारची वेळ आहे.", tn: "ही रात्रीची वेळ आहे.", tc: "हे दुपारी साडेचार वाजता घ्या.",
    fb: "जेवणापूर्वी औषध घ्या.", fa: "आधी जेवा, मग औषध घ्या.", fn: "हे जेवणासोबत किंवा जेवणाशिवाय घेता येते.",
    s4: "चित्रात दाखवल्याइतकेच औषध घ्या.", s5: "औषध पाण्यासोबत घ्या.",
    s6: "औषध घेतल्यावर हिरवी खूण दाबा. घेतले नसेल तर क्रॉस दाबा.",
    s7: "छान! तुमची मात्रा नोंदली गेली.", missed: "ही मात्रा चुकली. जास्तीचे औषध घेऊ नका. आरोग्य कर्मचाऱ्याच्या मदतीसाठी दाबा.",
  },
  ta: {
    hello: "வணக்கம்! நான் உங்கள் மருந்து துணை. தமிழைத் தேர்ந்தெடுக்க பெரிய டிக் குறியை அழுத்துங்கள்.",
    welcome: "வரவேற்கிறோம். நீங்கள் யார் என்பதைத் தேர்ந்தெடுங்கள். மருந்து வைத்திருப்பவர் நோயாளி.",
    patient: "நோயாளி. படங்கள் மற்றும் குரல் மூலம் உங்கள் மருந்துகளைப் புரிந்துகொள்ளுங்கள்.",
    caregiver: "குடும்பத்தினர் அல்லது பராமரிப்பாளர். உங்கள் உறவினருக்கு உதவுங்கள்.",
    pharmacist: "மருந்தாளுநர். மருந்துச்சீட்டுகளைச் சரிபார்த்து அங்கீகரிக்கவும்.",
    scan: "மருந்துச்சீட்டை தட்டையாக மூலைகளுக்குள் பிடியுங்கள். வெளிச்சத்தில் அசையாமல் வைத்து, பெரிய வட்டப் பொத்தானை அழுத்துங்கள்.",
    next: "உங்கள் அடுத்த மருந்து தயார். பெட்டியில் உள்ள சின்னத்தைப் பாருங்கள், பிறகு வழிகாட்டியை அழுத்துங்கள்.",
    cabinet: "இவை உங்கள் மருந்துகள். பெட்டியில் உள்ள ஸ்டிக்கருடன் சின்னத்தை ஒப்பிடுங்கள்.",
    journey: "ஒவ்வொரு டோஸையும் பதிவு செய்யும் போது உங்கள் செடி வளர்கிறது. நன்றாகச் செய்கிறீர்கள்.",
    help: "உதவி வருகிறது. சுகாதார ஊழியருக்குத் தெரிவிக்கப்படுகிறது.",
    wait: "உங்கள் மருந்தாளுநர் மருந்துச்சீட்டைச் சரிபார்க்கிறார். தயவுசெய்து காத்திருங்கள்.",
    s1: "இது உங்கள் மருந்து. பெட்டியில் இந்தச் சின்னத்தைப் பாருங்கள்.",
    tm: "இது காலை நேரம்.", ta: "இது மதிய நேரம்.", tn: "இது இரவு நேரம்.", tc: "இதை மதியம் நாலரை மணிக்கு எடுத்துக்கொள்ளுங்கள்.",
    fb: "சாப்பிடுவதற்கு முன் மருந்து எடுங்கள்.", fa: "முதலில் சாப்பிடுங்கள், பிறகு மருந்து எடுங்கள்.", fn: "இதை உணவுடன் அல்லது உணவில்லாமல் எடுக்கலாம்.",
    s4: "படத்தில் காட்டியபடி சரியாக இவ்வளவு எடுங்கள்.", s5: "தண்ணீருடன் எடுத்துக்கொள்ளுங்கள்.",
    s6: "எடுத்த பிறகு பச்சை டிக் அழுத்துங்கள். எடுக்கவில்லை என்றால் குறுக்கு குறியை அழுத்துங்கள்.",
    s7: "நன்று. உங்கள் டோஸ் பதிவாகிவிட்டது.", missed: "இந்த டோஸ் தவறிவிட்டது. கூடுதல் மருந்து எடுக்க வேண்டாம். சுகாதார ஊழியர் உதவிக்கு அழுத்துங்கள்.",
  },
};
export const T = (l: Lang, k: string) => TXT[l][k] ?? "";
export function narrate(l: Lang, m: Med, slot: Slot) {
  const t = slot === "clock" ? "tc" : slot === "morning" ? "tm" : slot === "afternoon" ? "ta" : "tn";
  const f = m.food === "before" ? "fb" : m.food === "after" ? "fa" : "fn";
  return [T(l, "s1"), T(l, t), T(l, f), T(l, "s4"), T(l, "s5"), T(l, "s6")].join(" ");
}
