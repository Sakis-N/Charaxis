import type { Pricing } from "@/lib/pricing";
import { SITE_URL } from "@/lib/site";

// Βοηθητικά για όσα διαβάζει το Google (στοιχεία προϊόντος και /google-feed.xml).

// Πλήρης διεύθυνση για φωτογραφίες: άλλες είναι "/products/…", άλλες ήδη πλήρεις (Supabase).
export const absoluteUrl = (path: string) =>
  /^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;

// Η χαμηλότερη τιμή για ΕΝΑ τεμάχιο. Η τιμή που δηλώνουμε στο Google πρέπει
// να ισχύει για αγορά ενός κομματιού, όχι για χονδρική ποσότητα.
export function singlePrice(p: Pricing): number {
  const all = Object.values(p.variants).map((v) => Number(v.prices[0]));
  return all.length ? Math.min(...all) : 0;
}
