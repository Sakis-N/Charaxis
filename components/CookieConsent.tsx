"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADS_ID, COOKIE_SETTINGS_EVENT, captureClick, getConsent, loadAds, setConsent } from "@/lib/ads";

const btn = "flex-1 rounded-full border border-ink px-5 py-2.5 text-[14px] font-semibold transition-colors duration-200 hover:bg-ink hover:text-paper md:flex-none";

export default function CookieConsent() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const admin = pathname.startsWith("/admin");

  useEffect(() => {
    if (!ADS_ID || admin) return;
    captureClick();
    if (getConsent() === null) setOpen(true);
    else loadAds();
    const reopen = () => setOpen(true);
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
  }, [admin]);

  if (!open || admin) return null;
  const choose = (v: "yes" | "no") => {
    setOpen(false);
    setConsent(v);
  };
  return (
    <div role="region" aria-label="Επιλογή cookies" className="fixed inset-x-0 bottom-0 z-[80] border-t border-line bg-paper px-5 py-4 shadow-[0_-8px_24px_rgba(27,23,20,0.12)] md:inset-x-auto md:bottom-5 md:right-5 md:max-w-[400px] md:rounded-2xl md:border">
      {/* Όσο είναι ανοιχτό, κρύβεται το κουμπί 🔔 για να μην πέφτει πάνω στο κείμενο. */}
      <style>{".xm-btn{display:none !important}"}</style>
      <p className="font-serif text-[14.5px] leading-snug text-ink">
        Με τη συγκατάθεσή σου χρησιμοποιούμε cookies της Google, για να βλέπουμε ποια διαφήμιση φέρνει παραγγελίες.{" "}
        <Link href="/aporrito" className="underline underline-offset-2 hover:text-ember">Μάθε περισσότερα</Link>
      </p>
      <div className="mt-3 flex gap-2.5">
        <button type="button" className={btn} onClick={() => choose("no")}>Απόρριψη</button>
        <button type="button" className={btn} onClick={() => choose("yes")}>Αποδοχή</button>
      </div>
    </div>
  );
}
