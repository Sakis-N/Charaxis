import type { Metadata } from "next";
import Script from "next/script";
import { Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import CartDrawer from "@/components/CartDrawer";
import SearchOverlay from "@/components/SearchOverlay";
import Christmas from "@/components/Christmas";
import CookieConsent from "@/components/CookieConsent";
import { SITE_URL } from "@/lib/site";

// Manrope — τίτλοι, navigation, τιμές, κουμπιά: καθαρή, "μηχανική"
// ακρίβεια, με πλήρη ελληνικά. Variable font — δεν ορίζουμε discrete
// weights, ώστε να φορτώνει κανονικά ως variable instance.
const display = Manrope({
  subsets: ["latin", "latin-ext", "greek"],
  variable: "--font-display",
  display: "swap",
});

// Source Serif 4 — μόνο για κυρίως κείμενο/περιγραφές: η ζεστασιά του
// χειροποίητου. Variable font, ίδιος λόγος.
const serif = Source_Serif_4({
  subsets: ["latin", "latin-ext", "greek"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: {
    type: "website",
    locale: "el_GR",
    siteName: "Charaxis",
    images: ["/brand/charaxis-logo.jpg"],
    title: "Charaxis — Χειροποίητες Laser Χαράξεις",
    description:
      "Προσωποποιημένα ξύλινα μπρελόκ, χαραγμένες φωτογραφίες και χριστουγεννιάτικα στολίδια, χαραγμένα σε ξύλο.",
  },
  title: "Charaxis — Χειροποίητες Laser Χαράξεις",
  description:
    "Προσωποποιημένα ξύλινα μπρελόκ, χαραγμένες φωτογραφίες και χριστουγεννιάτικα στολίδια, χαραγμένα σε ξύλο.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="el" className={`${display.variable} ${serif.variable}`}>
      <body className="bg-paper font-display text-ink antialiased">
        <CartProvider>
          {children}
          <CartDrawer />
          <SearchOverlay />
        </CartProvider>
        <Christmas />
        <CookieConsent />
        {/* Cloudflare Web Analytics — στατιστικά επισκεπτών χωρίς cookies */}
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          strategy="afterInteractive"
          data-cf-beacon='{"token": "34c31446cb9c4cb587f356e1c11d4412"}'
        />
      </body>
    </html>
  );
}
