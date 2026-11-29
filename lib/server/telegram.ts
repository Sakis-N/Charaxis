// Αποστολή μηνύματος σε Telegram μέσω Bot API (χωρίς npm πακέτο).
// Αν λείπει το TELEGRAM_BOT_TOKEN ή το TELEGRAM_CHAT_ID, η αποστολή παραλείπεται σιωπηλά.
// Το TELEGRAM_CHAT_ID μπορεί να έχει πολλά ids χωρισμένα με κόμμα.
// Επιστρέφει "ok" ή περιγραφή του σφάλματος (χωρίς ποτέ το token) για διάγνωση.
export async function sendTelegram(html: string) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim().replace(/^bot/i, "");
  const chats = (process.env.TELEGRAM_CHAT_ID || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!token || chats.length === 0)
    return `not configured (token: ${token ? "yes" : "no"}, chat: ${chats.length ? "yes" : "no"})`;
  const thread = process.env.TELEGRAM_THREAD_ID ? Number(process.env.TELEGRAM_THREAD_ID) : undefined;
  const results = await Promise.all(
    chats.map(async (chat_id) => {
      try {
        const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id,
            text: html.slice(0, 4000),
            parse_mode: "HTML",
            disable_web_page_preview: true,
            ...(thread ? { message_thread_id: thread } : {}),
          }),
        });
        if (r.ok) return "ok";
        const j = await r.json().catch(() => ({}));
        return `error ${r.status}: ${String(j?.description || "")}`;
      } catch (e) {
        return `fetch failed: ${String((e as Error)?.message || e)}`;
      }
    })
  );
  return results.join(" | ");
}

// Το Telegram HTML δέχεται μόνο &, <, > ως escape.
export const tgEsc = (s: unknown) =>
  String(s ?? "").replace(/[&<>]/g, (c) => (c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;"));
