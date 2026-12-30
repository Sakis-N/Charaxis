// Μέτρηση διαφημίσεων Google Ads. Φορτώνει ΜΟΝΟ αν ο επισκέπτης πατήσει «Αποδοχή».
// Με κενό ADS_ID δεν φορτώνει τίποτα και δεν εμφανίζεται μήνυμα για cookies.
export const ADS_ID: string = "AW-18666609488";
const LABELS: Record<"purchase" | "add_to_cart", string> = {
  purchase: "S2MMCJfQ3NgdENC298RF",
  add_to_cart: "J29pCJrQ3NgdENC298RF",
};

const CONSENT_KEY = "charaxis_cookies_v1";
const PENDING_KEY = "charaxis_ads_order_v1";
const SIX_MONTHS = 183 * 24 * 3600 * 1000;
export const COOKIE_SETTINGS_EVENT = "charaxis:cookies";

type AdsWindow = Window & { dataLayer?: unknown[] };
export type Consent = "yes" | "no" | null;

let loaded = false;
let scriptReady = false;
let landingClick = "";

export function getConsent(): Consent {
  try {
    const c = JSON.parse(localStorage.getItem(CONSENT_KEY) || "null") as { v: "yes" | "no"; at: number } | null;
    return c && Date.now() - c.at < SIX_MONTHS ? c.v : null;
  } catch {
    return null;
  }
}

export function setConsent(v: "yes" | "no") {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ v, at: Date.now() }));
  } catch {}
  if (v === "yes") {
    loadAds();
    return;
  }
  // Ανάκληση: σβήνουμε τα cookies διαφήμισης και, αν είχε ήδη φορτώσει, ξαναφορτώνει καθαρή η σελίδα.
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {}
  const root = location.hostname.replace(/^www\./, "");
  document.cookie.split(";").forEach((c) => {
    const name = c.split("=")[0].trim();
    if (!name.startsWith("_gcl")) return;
    document.cookie = `${name}=; Max-Age=0; path=/`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${root}`;
  });
  if (loaded) location.reload();
}

// Το αναγνωριστικό του κλικ υπάρχει μόνο στην πρώτη σελίδα. Μένει στη μνήμη, δεν αποθηκεύεται πουθενά.
export function captureClick() {
  const q = new URLSearchParams(location.search);
  for (const k of ["gclid", "gbraid", "wbraid"]) {
    const v = q.get(k);
    if (v) landingClick = `${k}=${encodeURIComponent(v)}`;
  }
}

// Το gtag απαιτεί το αντικείμενο `arguments`, όχι απλό πίνακα.
function gtag(..._args: unknown[]) {
  const w = window as AdsWindow;
  w.dataLayer = w.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  w.dataLayer.push(arguments);
}

// Ο σύνδεσμος της παραγγελίας δείχνει στοιχεία του πελάτη: δεν τον στέλνουμε ποτέ στο Google.
const isOrderUrl = (u: string) => u.includes("/paraggelia/");
function setPage() {
  gtag("set", {
    page_location: isOrderUrl(location.href) ? `${location.origin}/paraggelia` : location.href,
    page_referrer: isOrderUrl(document.referrer) ? `${location.origin}/` : document.referrer,
    page_title: "Charaxis",
  });
}

export function loadAds() {
  // Στη σελίδα παραγγελίας δεν φορτώνει ποτέ όσο φαίνεται ο προσωπικός σύνδεσμος (βλ. withHiddenOrderUrl).
  if (loaded || !ADS_ID || getConsent() !== "yes" || isOrderUrl(location.href)) return;
  loaded = true;
  if (landingClick && !location.search.includes(landingClick)) {
    const u = new URL(location.href);
    const [k, v] = landingClick.split("=");
    u.searchParams.set(k, decodeURIComponent(v));
    window.history.replaceState(window.history.state, "", u);
  }
  gtag("consent", "default", {
    ad_storage: "granted",
    ad_user_data: "granted",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  gtag("js", new Date());
  setPage();
  gtag("config", ADS_ID, { allow_ad_personalization_signals: false });
  const s = document.createElement("script");
  s.async = true;
  s.onload = () => {
    scriptReady = true;
  };
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ADS_ID}`;
  document.head.appendChild(s);
}

// Το gtag διαβάζει μόνο του τη διεύθυνση της σελίδας, ό,τι κι αν του δηλώσουμε. Για όσο στέλνει
// τη μέτρηση, η γραμμή διεύθυνσης δείχνει σκέτο /paraggelia και μετά επανέρχεται.
// Καλούμε το εγγενές replaceState, ώστε να μην το εκλάβει το Next ως αλλαγή σελίδας.
function withHiddenOrderUrl(send: (done: () => void) => void) {
  const real = location.href;
  const swap = (u: string) => History.prototype.replaceState.call(window.history, window.history.state, "", u);
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    // Αν δεν φόρτωσε το Google, πετάμε ό,τι περιμένει, ώστε να μη σταλεί αργότερα με τον κανονικό σύνδεσμο.
    const w = window as AdsWindow;
    if (!scriptReady && w.dataLayer) w.dataLayer.length = 0;
    if (location.pathname === "/paraggelia") swap(real);
  };
  swap("/paraggelia");
  setTimeout(done, 6000);
  send(done);
}

function trackAds(kind: keyof typeof LABELS, params: Record<string, unknown>) {
  if (!ADS_ID || !LABELS[kind] || getConsent() !== "yes") return;
  loadAds();
  setPage();
  gtag("event", "conversion", { send_to: `${ADS_ID}/${LABELS[kind]}`, currency: "EUR", ...params });
}

export const trackAddToCart = (value: number) => trackAds("add_to_cart", { value: Math.round(value * 100) / 100 });

// Στο checkout σημειώνουμε ποια παραγγελία μόλις έγινε, ώστε η σελίδα της να μετρήσει μία φορά
// και όχι κάθε φορά που ο πελάτης ανοίγει τον σύνδεσμο.
export function rememberOrder(id: string) {
  if (!ADS_ID || getConsent() !== "yes") return;
  try {
    sessionStorage.setItem(PENDING_KEY, id);
  } catch {}
}

// Κάρτα: μετράει μόνο όταν πληρωθεί. Κατάθεση/IRIS: μετράει με την καταχώριση.
export function trackPurchase(o: { id: string; total: number; payment_provider: string; payment_status: string }) {
  try {
    if (sessionStorage.getItem(PENDING_KEY) !== o.id) return;
    if (o.payment_provider === "stripe" && o.payment_status !== "paid") return;
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    return;
  }
  if (!ADS_ID || !LABELS.purchase || getConsent() !== "yes") return;
  withHiddenOrderUrl((done) =>
    trackAds("purchase", {
      value: Number(o.total),
      transaction_id: o.id.slice(0, 8).toUpperCase(),
      event_callback: () => setTimeout(done, 300),
    })
  );
}
