import { CARD_SIZE, card } from "@/lib/card";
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
  const faults = law.faultsInternal + law.faultsExternal + law.faultsCross + law.faultsBorrowed;
  return card("ספר החוקים הפתוח", law.displayTitle, [
    { value: law.cites, label: "חוקים שהוא מפנה אליהם" },
    { value: law.citedBy, label: "חוקים מפנים אליו" },
    // shown only when above zero: a card never implies a law is free of errors
    ...(faults > 0 ? [{ value: faults, label: "הפניות שבורות", accent: true }] : []),
  ]);
}
