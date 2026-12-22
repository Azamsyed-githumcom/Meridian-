import { COUNTRIES, findCountry } from "./countries.js";

export type SpecItem = { label: string; value: string };

export function formatPrice(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: value < 10 ? 2 : 0,
  }).format(value);
}

export function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function timeAgo(value: Date | string) {
  const seconds = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  PENDING: "In review",
  APPROVED: "Published",
  REJECTED: "Changes requested",
};

export const inquiryStatusLabel: Record<string, string> = {
  NEW: "Pending",
  REPLIED: "Responded",
  CLOSED: "Rejected",
};

export const orderStatusLabel: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const paymentStatusLabel: Record<string, string> = {
  UNPAID: "Unpaid",
  PAID: "Paid",
  REFUNDED: "Refunded",
};

export const quotationStatusLabel: Record<string, string> = {
  NEW: "Needs response",
  RESPONDED: "Responded",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  EXPIRED: "Expired",
};

export const quotationLeadStatusLabel: Record<string, string> = {
  NEW_REQUEST: "New request",
  UNDER_REVIEW: "Under review",
  PRICING_PREPARED: "Pricing prepared",
  SENT_TO_CUSTOMER: "Sent to customer",
  FOLLOW_UP_REQUIRED: "Follow-up required",
  CLOSED: "Closed",
};

export const QUOTATION_LEAD_STATUSES = [
  "NEW_REQUEST",
  "UNDER_REVIEW",
  "PRICING_PREPARED",
  "SENT_TO_CUSTOMER",
  "FOLLOW_UP_REQUIRED",
  "CLOSED",
] as const;

const COUNTRY_DIAL_CODES: Record<string, string> = {
  afghanistan: "93", af: "93",
  albania: "355", al: "355",
  algeria: "213", dz: "213",
  argentina: "54", ar: "54",
  australia: "61", au: "61",
  austria: "43", at: "43",
  bahrain: "973", bh: "973",
  bangladesh: "880", bd: "880",
  belarus: "375", by: "375",
  belgium: "32", be: "32",
  bolivia: "591", bo: "591",
  bosnia: "387", ba: "387",
  brazil: "55", br: "55",
  bulgaria: "359", bg: "359",
  cambodia: "855", kh: "855",
  cameroon: "237", cm: "237",
  canada: "1", ca: "1",
  chile: "56", cl: "56",
  china: "86", cn: "86",
  colombia: "57", co: "57",
  "costa rica": "506", cr: "506",
  croatia: "385", hr: "385",
  cuba: "53", cu: "53",
  cyprus: "357", cy: "357",
  czech: "420", czechia: "420", "czech republic": "420", cz: "420",
  denmark: "45", dk: "45",
  "dominican republic": "1", do: "1",
  ecuador: "593", ec: "593",
  egypt: "20", eg: "20",
  estonia: "372", ee: "372",
  ethiopia: "251", et: "251",
  finland: "358", fi: "358",
  france: "33", fr: "33",
  georgia: "995", ge: "995",
  germany: "49", de: "49",
  ghana: "233", gh: "233",
  greece: "30", gr: "30",
  guatemala: "502", gt: "502",
  "hong kong": "852", hk: "852",
  hungary: "36", hu: "36",
  iceland: "354", is: "354",
  india: "91", in: "91",
  indonesia: "62", id: "62",
  iran: "98", ir: "98",
  iraq: "964", iq: "964",
  ireland: "353", ie: "353",
  israel: "972", il: "972",
  italy: "39", it: "39",
  jamaica: "1", jm: "1",
  japan: "81", jp: "81",
  jordan: "962", jo: "962",
  kazakhstan: "7", kz: "7",
  kenya: "254", ke: "254",
  kuwait: "965", kw: "965",
  kyrgyzstan: "996", kg: "996",
  laos: "856", la: "856",
  latvia: "371", lv: "371",
  lebanon: "961", lb: "961",
  libya: "218", ly: "218",
  lithuania: "370", lt: "370",
  luxembourg: "352", lu: "352",
  malaysia: "60", my: "60",
  maldives: "960", mv: "960",
  malta: "356", mt: "356",
  mexico: "52", mx: "52",
  moldova: "373", md: "373",
  mongolia: "976", mn: "976",
  montenegro: "382", me: "382",
  morocco: "212", ma: "212",
  myanmar: "95", mm: "95",
  nepal: "977", np: "977",
  netherlands: "31", holland: "31", nl: "31",
  "new zealand": "64", nz: "64",
  nicaragua: "505", ni: "505",
  nigeria: "234", ng: "234",
  "north macedonia": "389", mk: "389",
  norway: "47", no: "47",
  oman: "968", om: "968",
  pakistan: "92", pk: "92",
  panama: "507", pa: "507",
  paraguay: "595", py: "595",
  peru: "51", pe: "51",
  philippines: "63", ph: "63",
  poland: "48", pl: "48",
  portugal: "351", pt: "351",
  qatar: "974", qa: "974",
  romania: "40", ro: "40",
  russia: "7", ru: "7",
  rwanda: "250", rw: "250",
  "saudi arabia": "966", ksa: "966", sa: "966",
  senegal: "221", sn: "221",
  serbia: "381", rs: "381",
  singapore: "65", sg: "65",
  slovakia: "421", sk: "421",
  slovenia: "386", si: "386",
  "south africa": "27", za: "27",
  "south korea": "82", korea: "82", kr: "82",
  spain: "34", es: "34",
  "sri lanka": "94", lk: "94",
  sudan: "249", sd: "249",
  sweden: "46", se: "46",
  switzerland: "41", ch: "41",
  syria: "963", sy: "963",
  taiwan: "886", tw: "886",
  tajikistan: "992", tj: "992",
  tanzania: "255", tz: "255",
  thailand: "66", th: "66",
  tunisia: "216", tn: "216",
  turkey: "90", turkiye: "90", tr: "90",
  turkmenistan: "993", tm: "993",
  uganda: "256", ug: "256",
  ukraine: "380", ua: "380",
  "united arab emirates": "971", uae: "971", ae: "971",
  "united kingdom": "44", uk: "44", "great britain": "44", england: "44", gb: "44",
  "united states": "1", "united states of america": "1", usa: "1", us: "1",
  uruguay: "598", uy: "598",
  uzbekistan: "998", uz: "998",
  venezuela: "58", ve: "58",
  vietnam: "84", vn: "84",
  yemen: "967", ye: "967",
  zambia: "260", zm: "260",
  zimbabwe: "263", zw: "263",
};

const SAFE_SHORT_COUNTRY_ALIASES = new Set(["usa", "uae", "ksa", "uk", "gb"]);
const KNOWN_DIAL_CODES = Array.from(new Set([
  ...Object.values(COUNTRY_DIAL_CODES),
  ...COUNTRIES.map((country) => country.dialCode),
])).sort((a, b) => b.length - a.length);

function normalizeCountryKey(country?: string | null) {
  return (country || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function countryDialCode(country?: string | null) {
  const key = normalizeCountryKey(country);
  if (!key) return "";
  if (COUNTRY_DIAL_CODES[key]) return COUNTRY_DIAL_CODES[key];
  const words = key.split(" ").filter(Boolean);
  for (let start = 0; start < words.length; start += 1) {
    for (let length = Math.min(4, words.length - start); length >= 1; length -= 1) {
      const phrase = words.slice(start, start + length).join(" ");
      const isReliableToken = phrase.length >= 4 || SAFE_SHORT_COUNTRY_ALIASES.has(phrase);
      if (isReliableToken && COUNTRY_DIAL_CODES[phrase]) return COUNTRY_DIAL_CODES[phrase];
    }
  }
  return findCountry(country)?.dialCode ?? "";
}

function isPlausibleInternationalDigits(digits: string) {
  if (digits.length < 7 || digits.length > 15) return false;
  return KNOWN_DIAL_CODES.some((code) => digits.startsWith(code) && digits.length - code.length >= 5);
}

export function normalizeWhatsAppNumber(value: string, country?: string | null) {
  const raw = (value || "").trim();
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  if (raw.startsWith("+")) {
    return digits.length >= 7 && digits.length <= 15 ? digits : "";
  }
  if (digits.startsWith("00")) {
    const international = digits.slice(2);
    return international.length >= 7 && international.length <= 15 ? international : "";
  }
  const dialCode = countryDialCode(country);
  if (!dialCode) {
    if (digits.startsWith("0")) return "";
    return isPlausibleInternationalDigits(digits) ? digits : "";
  }
  const national = digits.replace(/^0+/, "");
  if (!national) return "";
  if (!digits.startsWith("0") && digits.startsWith(dialCode) && digits.length - dialCode.length >= 5) {
    return digits.length <= 15 ? digits : "";
  }
  const normalized = `${dialCode}${national}`;
  return normalized.length >= 7 && normalized.length <= 15 ? normalized : "";
}

export function whatsAppHref(phone: string, message: string, country?: string | null) {
  const number = normalizeWhatsAppNumber(phone, country);
  if (!number) return "";
  return `https://api.whatsapp.com/send?phone=${number}${message ? `&text=${encodeURIComponent(message)}` : ""}`;
}

export function mailtoHref(email: string, subject: string, body: string) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function absoluteAssetUrl(value?: string | null) {
  if (!value) return null;
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  if (typeof window === "undefined") return value;
  try {
    return new URL(value, window.location.origin).href;
  } catch {
    return value;
  }
}

export const payoutStatusLabel: Record<string, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  PAID: "Paid",
  FAILED: "Failed",
};

export function roleLabel(role: string) {
  return { ADMIN: "Administrator", SUPPLIER: "Supplier", BUYER: "Buyer" }[role] ?? role;
}
