import { supabase } from "@/lib/supabase/client";
import { freeShippingFrom } from "@/lib/freeShipping";
import { absoluteUrl, singlePrice } from "@/lib/google";
import { COUPLE_SLUGS, GOOGLE_TITLES } from "@/lib/googleTitles";
import type { Pricing } from "@/lib/pricing";
import { salePercent, salePrice } from "@/lib/sale";
import { SITE_URL } from "@/lib/site";

// Λίστα προϊόντων για το Google Merchant Center: https://e-charaxis.gr/google-feed.xml
// Ενημερώνεται μόνη της από τη βάση, το πολύ με μία ώρα καθυστέρηση.
export const revalidate = 3600;

type Row = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  material: string | null;
  base_price: string | null;
  images: string[] | null;
  pricing: Pricing | null;
  category_id: string | null;
};

const esc = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const eur = (n: number) => `${n.toFixed(2)} EUR`;

export async function GET() {
  const [{ data, error }, { data: cats }, freeFrom, { data: ship }] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, slug, description, material, base_price, images, pricing, category_id")
      .eq("active", true)
      .order("sort_order", { ascending: true }),
    supabase.from("categories").select("id, name").eq("active", true),
    freeShippingFrom(),
    supabase.rpc("quote_shipping", { p_method: "acs", p_postcode: "10431" }),
  ]);

  // Αν η βάση δεν απαντήσει, δίνουμε σφάλμα αντί για άδεια λίστα,
  // αλλιώς το Google θα έσβηνε όλα τα προϊόντα.
  if (error || !data) return new Response("Feed unavailable", { status: 503 });

  const catName = new Map(((cats ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name] as const));
  const pct = salePercent();

  const items = (data as unknown as Row[]).flatMap((p) => {
    const price = p.pricing ? singlePrice(p.pricing) : Number(p.base_price);
    const images = p.images ?? [];
    if (!price || !images.length) return [];
    const final = salePrice(price, pct);
    const category = p.category_id ? catName.get(p.category_id) : undefined;
    const description = (p.description || p.name).trim().slice(0, 4900);
    const lines = [
      `<g:id>${p.id}</g:id>`,
      `<g:title>${esc((GOOGLE_TITLES[p.slug] ?? p.name).slice(0, 150))}</g:title>`,
      `<g:description>${esc(description)}</g:description>`,
      `<g:link>${esc(`${SITE_URL}/proionta/${p.slug}`)}</g:link>`,
      `<g:image_link>${esc(absoluteUrl(images[0]))}</g:image_link>`,
      ...images.slice(1, 11).map((i) => `<g:additional_image_link>${esc(absoluteUrl(i))}</g:additional_image_link>`),
      `<g:price>${eur(price)}</g:price>`,
      ...(pct > 0 ? [`<g:sale_price>${eur(final)}</g:sale_price>`] : []),
      "<g:availability>in_stock</g:availability>",
      "<g:condition>new</g:condition>",
      "<g:brand>Charaxis</g:brand>",
      "<g:identifier_exists>no</g:identifier_exists>",
      ...(category ? [`<g:product_type>${esc(category)}</g:product_type>`] : []),
      ...(COUPLE_SLUGS.has(p.slug) ? ["<g:custom_label_0>zevgaria</g:custom_label_0>"] : []),
      ...(p.material ? [`<g:material>${esc(p.material)}</g:material>`] : []),
      ...(ship != null
        ? [
            `<g:shipping><g:country>GR</g:country><g:service>ACS</g:service><g:price>${eur(
              freeFrom && final >= freeFrom ? 0 : Number(ship)
            )}</g:price></g:shipping>`,
          ]
        : []),
    ];
    return [`<item>\n${lines.join("\n")}\n</item>`];
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>Charaxis</title>
<link>${esc(SITE_URL)}</link>
<description>Χειροποίητες laser χαράξεις</description>
${items.join("\n")}
</channel>
</rss>
`;

  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
