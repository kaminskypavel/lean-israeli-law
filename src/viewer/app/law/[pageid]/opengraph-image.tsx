import { CARD_SIZE, card } from "@/lib/card";
import { faultTotals } from "@/lib/faults";
import { getLawRow } from "./load";

export const size = CARD_SIZE;
export const contentType = "image/png";
export const alt = "כרטיס החוק";
export const revalidate = false;
export async function generateStaticParams() {
  return [];
}

export default async function Image({ params }: { params: Promise<{ pageid: string }> }) {
  const law = await getLawRow((await params).pageid);
  if (!law) return new Response("לא נמצא", { status: 404 });
  const faults = faultTotals(law).total;
  const cites = { value: law.cites, label: "חוקים שהוא מפנה אליהם" };
  const citedBy = { value: law.citedBy, label: "חוקים מפנים אליו" };
  // faults show only when above zero: a card never implies a law is free of errors
  return faults > 0
    ? card({ kicker: "ספר החוקים הפתוח", title: law.displayTitle, seal: { value: faults, label: "תקלות בטקסט", accent: true }, stats: [citedBy, cites] })
    : card({ kicker: "ספר החוקים הפתוח", title: law.displayTitle, seal: citedBy, stats: [cites] });
}
