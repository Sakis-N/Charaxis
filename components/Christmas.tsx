"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

// Χριστουγεννιάτικο εφέ (public/christmas.js). Ανάβει και σβήνει μόνο του: 15/11 – 6/1.
export default function Christmas() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const now = new Date();
    const md = (now.getMonth() + 1) * 100 + now.getDate();
    setOn(md >= 1115 || md <= 106);
  }, []);

  if (!on) return null;
  return (
    <>
      {/* Στο κινητό το κουμπί 🔔 μπαίνει πάνω από τη μπάρα τιμής/αγοράς, για να μην την καλύπτει. */}
      <style>{`@media (max-width: 767px) { .xm-btn { bottom: 92px !important; } }`}</style>
      <Script src="/christmas.js" strategy="afterInteractive" />
    </>
  );
}
