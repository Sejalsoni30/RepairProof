import type { SelectOption } from '../components/ui/SelectWithOther'
import type { Language } from '../types/repair'

interface BilingualOption {
  value: string
  en: string
  hi: string
}

export function localizeOptions(
  list: readonly BilingualOption[],
  lang: Language,
): SelectOption[] {
  return list.map((item) => ({
    value: item.value,
    label: lang === 'hi' ? item.hi : item.en,
  }))
}

export const SOFTWARE_OS_OPTIONS: readonly BilingualOption[] = [
  { value: 'Android 15', en: 'Android 15', hi: 'Android 15' },
  { value: 'Android 14 (One UI 6.1)', en: 'Android 14 (One UI 6.1 — Samsung)', hi: 'Android 14 (One UI 6.1 — Samsung)' },
  { value: 'Android 14 (HyperOS)', en: 'Android 14 (HyperOS — Redmi / Xiaomi / POCO)', hi: 'Android 14 (HyperOS — Redmi / Xiaomi / POCO)' },
  { value: 'Android 14 (OxygenOS)', en: 'Android 14 (OxygenOS — OnePlus)', hi: 'Android 14 (OxygenOS — OnePlus)' },
  { value: 'Android 14 (ColorOS)', en: 'Android 14 (ColorOS — OPPO)', hi: 'Android 14 (ColorOS — OPPO)' },
  { value: 'Android 14 (Funtouch OS)', en: 'Android 14 (Funtouch OS — Vivo / iQOO)', hi: 'Android 14 (Funtouch OS — Vivo / iQOO)' },
  { value: 'Android 14 (Realme UI)', en: 'Android 14 (Realme UI)', hi: 'Android 14 (Realme UI)' },
  { value: 'Android 14 (Nothing OS)', en: 'Android 14 (Nothing OS)', hi: 'Android 14 (Nothing OS)' },
  { value: 'Android 14 (MyUX / Hello UI)', en: 'Android 14 (Motorola)', hi: 'Android 14 (Motorola)' },
  { value: 'Android 14', en: 'Android 14 (Stock / Pixel)', hi: 'Android 14 (Stock / Pixel)' },
  { value: 'Android 13', en: 'Android 13', hi: 'Android 13' },
  { value: 'Android 12', en: 'Android 12', hi: 'Android 12' },
  { value: 'Android 11', en: 'Android 11', hi: 'Android 11' },
  { value: 'Android 10 or older', en: 'Android 10 or older', hi: 'Android 10 या पुराना' },
  { value: 'iOS 18', en: 'iOS 18 (iPhone)', hi: 'iOS 18 (iPhone)' },
  { value: 'iOS 17', en: 'iOS 17 (iPhone)', hi: 'iOS 17 (iPhone)' },
  { value: 'iOS 16', en: 'iOS 16 (iPhone)', hi: 'iOS 16 (iPhone)' },
]

export const STORAGE_OPTIONS: readonly BilingualOption[] = [
  { value: '64 GB total (Low free: < 10 GB)', en: '64 GB total (Low free: < 10 GB)', hi: '64 GB कुल (कम खाली: < 10 GB)' },
  { value: '64 GB total (10–30 GB free)', en: '64 GB total (10–30 GB free)', hi: '64 GB कुल (10–30 GB खाली)' },
  { value: '128 GB total (< 20 GB free)', en: '128 GB total (< 20 GB free)', hi: '128 GB कुल (< 20 GB खाली)' },
  { value: '128 GB total (20–60 GB free)', en: '128 GB total (20–60 GB free)', hi: '128 GB कुल (20–60 GB खाली)' },
  { value: '128 GB total (60+ GB free)', en: '128 GB total (60+ GB free)', hi: '128 GB कुल (60+ GB खाली)' },
  { value: '256 GB total (< 50 GB free)', en: '256 GB total (< 50 GB free)', hi: '256 GB कुल (< 50 GB खाली)' },
  { value: '256 GB total (50–150 GB free)', en: '256 GB total (50–150 GB free)', hi: '256 GB कुल (50–150 GB खाली)' },
  { value: '256 GB total (150+ GB free)', en: '256 GB total (150+ GB free)', hi: '256 GB कुल (150+ GB खाली)' },
  { value: '512 GB total', en: '512 GB total', hi: '512 GB कुल' },
  { value: '1 TB total', en: '1 TB total', hi: '1 TB कुल' },
  { value: 'Not checked', en: 'Not checked', hi: 'नहीं जांचा गया' },
]

export const ACCESSIBILITY_OPTIONS: readonly BilingualOption[] = [
  { value: 'None reported', en: 'None reported', hi: 'कोई नहीं' },
  { value: 'Not checked', en: 'Not checked', hi: 'नहीं जांचा गया' },
  { value: 'TalkBack enabled', en: 'TalkBack enabled', hi: 'TalkBack चालू है' },
  { value: 'Display size / Magnification', en: 'Display size / Magnification', hi: 'बड़ा टेक्स्ट / Magnification' },
  { value: 'Switch Access / Assistive touch', en: 'Switch Access / Assistive touch', hi: 'Switch Access / सहायक टच' },
  { value: 'Third-party accessibility app', en: 'Third-party accessibility app', hi: 'थर्ड-पार्टी Accessibility ऐप' },
]

export const DEVICE_ADMIN_OPTIONS: readonly BilingualOption[] = [
  { value: 'None reported', en: 'None reported', hi: 'कोई नहीं' },
  { value: 'Not checked', en: 'Not checked', hi: 'नहीं जांचा गया' },
  { value: 'Find My Device only (user-declared)', en: 'Find My Device only', hi: 'केवल Find My Device' },
  { value: 'Work / MDM profile', en: 'Work / MDM profile', hi: 'ऑफ़िस / MDM प्रोफ़ाइल' },
  { value: 'Parental control app', en: 'Parental control app', hi: 'पैरेंटल कंट्रोल ऐप' },
  { value: 'Multiple admin apps', en: 'Multiple admin apps', hi: 'एक से अधिक Admin ऐप' },
]

export const NOTIFICATION_ACCESS_OPTIONS: readonly BilingualOption[] = [
  { value: 'None reported', en: 'None reported', hi: 'कोई नहीं' },
  { value: 'Not checked', en: 'Not checked', hi: 'नहीं जांचा गया' },
  { value: 'Smartwatch / Wearable companion app', en: 'Smartwatch / Wearable app', hi: 'स्मार्टवॉच / बैंड ऐप' },
  { value: 'System / Google apps only', en: 'System / Google apps only', hi: 'केवल सिस्टम / Google ऐप' },
  { value: 'Multiple third-party apps', en: 'Multiple third-party apps', hi: 'कई थर्ड-पार्टी ऐप्स' },
]

export const SKIP_REASON_OPTIONS: readonly BilingualOption[] = [
  { value: 'Phone will not power on', en: 'Phone will not power on', hi: 'फोन ऑन नहीं हो रहा है' },
  { value: 'Screen damaged — cannot navigate', en: 'Screen damaged — cannot navigate', hi: 'स्क्रीन खराब है — जांच संभव नहीं' },
  { value: 'Charger not available', en: 'Charger not available', hi: 'चार्जर उपलब्ध नहीं है' },
  { value: 'SIM / network unavailable', en: 'SIM / network unavailable', hi: 'सिम / नेटवर्क उपलब्ध नहीं' },
  { value: 'Customer in a hurry', en: 'Customer in a hurry', hi: 'ग्राहक को जल्दी थी' },
  { value: 'Not applicable on this model', en: 'Not applicable on this model', hi: 'इस मॉडल में उपलब्ध नहीं' },
]

export const BATTERY_LEVEL_OPTIONS: readonly BilingualOption[] = [
  { value: '90–100%', en: '90–100% (Full / Near full)', hi: '90–100% (फुल / लगभग फुल)' },
  { value: '75–89%', en: '75–89% (High)', hi: '75–89% (उच्च)' },
  { value: '50–74%', en: '50–74% (Medium)', hi: '50–74% (मध्यम)' },
  { value: '25–49%', en: '25–49% (Moderate-low)', hi: '25–49% (सामान्य-कम)' },
  { value: '10–24%', en: '10–24% (Low)', hi: '10–24% (कम)' },
  { value: 'Below 10%', en: 'Below 10% (Very low)', hi: '10% से कम' },
  { value: 'Not visible (phone off)', en: 'Not visible (phone off)', hi: 'दिख नहीं रहा (फोन बंद)' },
]

export const BATTERY_TEMP_OPTIONS: readonly BilingualOption[] = [
  { value: 'Normal', en: 'Normal (cool / room temp)', hi: 'सामान्य (ठंडा / सामान्य तापमान)' },
  { value: 'Slightly warm', en: 'Slightly warm', hi: 'हल्का गर्म' },
  { value: 'Noticeably warm', en: 'Noticeably warm', hi: 'काफ़ी गर्म' },
  { value: 'Very hot', en: 'Very hot', hi: 'बहुत ज़्यादा गर्म' },
  { value: 'Unable to assess', en: 'Unable to assess', hi: 'अनुमान लगाना संभव नहीं' },
]

export const DAMAGE_LOCATION_OPTIONS: readonly BilingualOption[] = [
  { value: 'Top-left corner', en: 'Top-left corner', hi: 'ऊपर बायां कोना' },
  { value: 'Top-right corner', en: 'Top-right corner', hi: 'ऊपर दायां कोना' },
  { value: 'Bottom-left corner', en: 'Bottom-left corner', hi: 'नीचे बायां कोना' },
  { value: 'Bottom-right corner', en: 'Bottom-right corner', hi: 'नीचे दायां कोना' },
  { value: 'Center area', en: 'Center area', hi: 'बीच का हिस्सा' },
  { value: 'Side frame / edges', en: 'Side frame / edges', hi: 'साइड फ्रेम / किनारे' },
  { value: 'Near charging port', en: 'Near charging port', hi: 'चार्जिंग पोर्ट के पास' },
  { value: 'Around camera ring', en: 'Around camera ring', hi: 'कैमरा रिंग के आसपास' },
]

export const REPORTED_ISSUE_OPTIONS: readonly BilingualOption[] = [
  { value: 'Screen cracked / broken glass', en: 'Screen cracked / broken glass', hi: 'स्क्रीन में दरार / टूटा ग्लास' },
  { value: 'Display black / green line / flicker', en: 'Display black / green line / flicker', hi: 'डिस्प्ले काली / हरी लाइन / झिलमिलाहट' },
  { value: 'Touch not responding properly', en: 'Touch not responding properly', hi: 'टच सही काम नहीं कर रहा' },
  { value: 'Charging port loose / not charging', en: 'Charging port loose / not charging', hi: 'चार्जिंग पिन ढीली / चार्ज नहीं हो रहा' },
  { value: 'Battery draining fast / swollen', en: 'Battery draining fast / swollen', hi: 'बैटरी जल्दी खत्म / फूल गई है' },
  { value: 'Speaker sound low or distorted', en: 'Speaker sound low or distorted', hi: 'स्पीकर की आवाज़ धीमी या फटी है' },
  { value: 'Microphone / call voice issue', en: 'Microphone / call voice issue', hi: 'माइक / कॉल पर आवाज़ की दिक्कत' },
  { value: 'Camera blurry or glass broken', en: 'Camera blurry or glass broken', hi: 'कैमरा धुंधला या ग्लास टूटा' },
  { value: 'Power / volume button stuck or loose', en: 'Power / volume button stuck or loose', hi: 'पावर / वॉल्यूम बटन खराब' },
  { value: 'Back panel / frame damaged', en: 'Back panel / frame damaged', hi: 'बैक पैनल / फ्रेम टूटा' },
  { value: 'Water / liquid exposure', en: 'Water / liquid exposure', hi: 'पानी / नमी लगना' },
  { value: 'Software / bootloop / hanging issue', en: 'Software / bootloop / hanging issue', hi: 'सॉफ़्टवेयर / फोन हैंग / ऑन नहीं हो रहा' },
]

export const PROPOSED_REPAIR_OPTIONS: readonly BilingualOption[] = [
  { value: 'Display assembly replacement', en: 'Display assembly replacement', hi: 'डिस्प्ले असेंबली बदलना' },
  { value: 'Touch glass / screen repair', en: 'Touch glass / screen repair', hi: 'टच ग्लास / स्क्रीन रिपेयर' },
  { value: 'Inspect and replace USB-C charging sub-board', en: 'Charging port / sub-board replacement', hi: 'चार्जिंग पोर्ट / सब-बोर्ड बदलना' },
  { value: 'Battery replacement', en: 'Battery replacement', hi: 'बैटरी बदलना' },
  { value: 'Clean or replace speaker mesh', en: 'Speaker cleaning or replacement', hi: 'स्पीकर सफाई या बदलाव' },
  { value: 'Microphone replacement', en: 'Microphone replacement', hi: 'माइक्रोफ़ोन बदलना' },
  { value: 'Camera module / lens glass replacement', en: 'Camera module / lens glass replacement', hi: 'कैमरा मॉड्यूल / लेंस ग्लास बदलना' },
  { value: 'Power / volume flex button replacement', en: 'Power / volume button flex replacement', hi: 'पावर / वॉल्यूम बटन फ्लेक्स बदलना' },
  { value: 'Back panel / housing replacement', en: 'Back panel / housing replacement', hi: 'बैक पैनल / बॉडी बदलना' },
  { value: 'Liquid-damage cleaning & diagnostics', en: 'Liquid-damage cleaning & diagnostics', hi: 'पानी नुकसान की सफाई व जांच' },
  { value: 'Software update / reset & diagnostics', en: 'Software update / diagnostics only', hi: 'सॉफ़्टवेयर अपडेट / जांच' },
  { value: 'General inspection & quote before repair', en: 'General inspection & quote first', hi: 'पहले जांच और अनुमान देना' },
]

export const APPROVED_WORK_OPTIONS: readonly BilingualOption[] = [
  { value: 'Approved proposed repair only', en: 'Approved proposed repair only', hi: 'केवल प्रस्तावित रिपेयर मंज़ूर' },
  { value: 'Inspection & quote first — call before extra work', en: 'Inspection & quote first (call before repair)', hi: 'पहले जांच और कॉल करके पूछें' },
  { value: 'Parts replacement with prior price confirmation', en: 'Parts replacement after price confirmation', hi: 'कीमत पक्की होने पर ही पार्ट बदलें' },
  { value: 'No extra work without customer approval', en: 'No extra work without customer approval', hi: 'बिना ग्राहक अनुमति कोई अतिरिक्त काम नहीं' },
]

export const REVISION_REASON_OPTIONS: readonly BilingualOption[] = [
  { value: 'Updated repair estimate after internal check', en: 'Updated repair estimate after inspection', hi: 'जांच के बाद अनुमानित खर्च अपडेट' },
  { value: 'Added newly noticed existing damage', en: 'Added newly noticed existing damage', hi: 'पहले से मौजूद अन्य नुकसान जोड़ा गया' },
  { value: 'Corrected device brand, model, or details', en: 'Corrected device model or details', hi: 'डिवाइस विवरण सुधारा गया' },
  { value: 'Updated customer-approved repair scope', en: 'Updated approved repair scope', hi: 'मंज़ूर काम का विवरण बदला गया' },
  { value: 'Added follow-up evidence photos', en: 'Added follow-up evidence photos', hi: 'अतिरिक्त साक्ष्य फोटो जोड़ी गईं' },
  { value: 'Customer and shop mutually requested revision', en: 'Mutual revision requested by both parties', hi: 'दोनों पक्षों की सहमति से संशोधन' },
]
